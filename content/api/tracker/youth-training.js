/**
 * youth-training.js
 * Sends youth training settings and the coach's training report
 * to AKJ (Akademia Kadry Juniorskiej).
 *
 * Nothing to configure: the tracker issues a key for this browser
 * after Foxtrick proves who the manager is with a CHPP request
 * (managercompendium) signed by Foxtrick's own access token.
 * The token secret never leaves the browser; the tracker only
 * executes the signed URL once and compares the manager with the team.
 *
 * POST {BASE}/api/foxtrick/v1/connect
 * app, version, teamId -> { known: boolean }
 *   (teamId of a tracker user? nothing else is sent before that)
 * app, version, teamId, chpp (signed CHPP url) -> { known: true, key }
 *
 * POST {BASE}/api/foxtrick/v1/youth-training
 * key: key issued by connect
 * app: 'foxtrick'
 * version: Foxtrick version
 * teamId: senior team id
 * youthTeamId: youth team id
 * lang: language from the Hattrick meta tag
 * primaryTraining, secondaryTraining: values of the training selects
 * changed: 1 after the user pressed "Change training", otherwise 0
 * matchId, report, trainer: only when the page shows a training report
 *
 * STATUS CODES
 * HTTP 200: { ok: true, training: 'stored', report: 'saved'|'duplicate'|... }
 * HTTP 400: invalid data
 * HTTP 401: unknown or revoked key / CHPP proof rejected
 * HTTP 403: youth team does not belong to the key owner
 * HTTP 413: request too large
 * HTTP 429: too many requests
 * HTTP 503: service not available
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

if (!Foxtrick.api)
	Foxtrick.api = {};
if (!Foxtrick.api.tracker)
	Foxtrick.api.tracker = {};

Foxtrick.api.tracker.BASE_URL = 'https://akjht.pl';
Foxtrick.api.tracker.PATH = '/api/foxtrick/v1/youth-training';
Foxtrick.api.tracker.CONNECT_PATH = '/api/foxtrick/v1/connect';

/**
 * wait before asking again when the team is not in the tracker,
 * unless AKJ signals a newer login (cookie from_akj), like HY's from_hty
 */
Foxtrick.api.tracker.UNKNOWN_WAIT = 14 * 24 * 60 * 60 * 1000; // eslint-disable-line no-magic-numbers
/** wait before asking again after a failed connect */
Foxtrick.api.tracker.ERROR_WAIT = 24 * 60 * 60 * 1000; // eslint-disable-line no-magic-numbers

/**
 * @param  {string} path
 * @return {string}
 */
Foxtrick.api.tracker.getUrl = function(path) {
	// hidden pref, used for testing against a local tracker
	const custom = Foxtrick.Prefs.getString('Tracker.baseUrl');
	const base = custom ? custom.replace(/\/+$/, '') : Foxtrick.api.tracker.BASE_URL;
	return base + (path || Foxtrick.api.tracker.PATH);
};

/**
 * Storage key per tracker host, so a test tracker does not share keys
 * or acknowledged reports with the real one.
 *
 * @param  {string} name
 * @param  {number} id
 * @return {string}
 */
Foxtrick.api.tracker.storageKey = function(name, id) {
	const host = new URL(Foxtrick.api.tracker.getUrl()).host;
	return `Tracker.${name}.${host}.${id}`;
};

/**
 * Post form data to the tracker.
 *
 * Resolves with the parsed JSON response,
 * rejects with { status, text } (FetchError).
 *
 * @param  {string}                        path
 * @param  {Object<string, string|number>} data
 * @return {Promise<Object>}
 */
Foxtrick.api.tracker.post = async function(path, data) {
	const params = Object.entries(data)
		.filter(([_, value]) => value !== null && value !== undefined)
		.map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
		.join('&');

	const url = Foxtrick.api.tracker.getUrl(path);
	const text = await Foxtrick.fetch(url, params);
	try {
		return JSON.parse(/** @type {string} */ (text));
	}
	catch (e) {
		/** @type {FetchError} */
		const err = { url, status: 200, text: 'invalid response' };
		return Promise.reject(err);
	}
};

/**
 * @param  {Object<string, string|number>} data
 * @return {Promise<Object>}
 */
Foxtrick.api.tracker.postYouthTraining = function(data) {
	return Foxtrick.api.tracker.post(Foxtrick.api.tracker.PATH, data);
};

/**
 * CHPP url for managercompendium signed with Foxtrick's access token.
 * Null when Foxtrick is not authorized for CHPP.
 *
 * @return {string}
 */
Foxtrick.api.tracker.signedManagerUrl = function() {
	const api = Foxtrick.util.api;
	if (!api.authorized())
		return null;

	const accessor = {
		consumerSecret: api.consumerSecret,
		tokenSecret: api.getAccessTokenSecret(),
	};
	const msg = {
		action: api.resourceUrl,
		method: 'get',
		parameters: [['file', 'managercompendium'], ['version', '1.8']],
	};
	Foxtrick.OAuth.setParameters(msg, [
		['oauth_consumer_key', api.consumerKey],
		['oauth_token', api.getAccessToken()],
		['oauth_signature_method', api.signatureMethod],
		['oauth_signature', ''],
		['oauth_timestamp', ''],
		['oauth_nonce', ''],
	]);
	Foxtrick.OAuth.setTimestampAndNonce(msg);
	Foxtrick.OAuth.SignatureMethod.sign(msg, accessor);
	return Foxtrick.OAuth.addToURL(api.resourceUrl, msg.parameters);
};

/**
 * Time of the last AKJ login in this browser (cookie from_akj), 0 if none.
 * Only for the real tracker: a test tracker (Tracker.baseUrl) sets no such cookie.
 *
 * @return {Promise<number>}
 */
Foxtrick.api.tracker.lastLogin = async function() {
	if (Foxtrick.Prefs.getString('Tracker.baseUrl'))
		return 0;
	try {
		return Number(await Foxtrick.cookies.get('from_akj')) || 0;
	}
	catch (e) {
		return 0;
	}
};

/**
 * Key for this team, connecting to the tracker when there is none.
 * Resolves with null when the team is not in the tracker
 * or Foxtrick cannot prove the manager (no CHPP authorization).
 *
 * @param  {number} teamId
 * @return {Promise<string>}
 */
Foxtrick.api.tracker.getKey = async function(teamId) {
	const tracker = Foxtrick.api.tracker;
	const keyName = tracker.storageKey('key', teamId);
	const waitName = tracker.storageKey('wait', teamId);
	const askedName = tracker.storageKey('asked', teamId);

	const stored = await Foxtrick.storage.get(keyName);
	if (stored)
		return String(stored);

	const wait = Number(await Foxtrick.storage.get(waitName) || 0);
	if (wait > Date.now()) {
		// AKJ sets this cookie on every login: a login after our last question
		// (e.g. the manager just registered) means ask again now
		const login = Number(await tracker.lastLogin()) || 0;
		const asked = Number(await Foxtrick.storage.get(askedName) || 0);
		if (login <= asked)
			return null;
	}

	const later = (/** @type {number} */ ms) => {
		const now = Date.now();
		Foxtrick.storage.set(waitName, String(now + ms)).catch(Foxtrick.log);
		Foxtrick.storage.set(askedName, String(now)).catch(Foxtrick.log);
		return null;
	};

	const base = { app: 'foxtrick', version: Foxtrick.version, teamId };
	try {
		let res = await tracker.post(tracker.CONNECT_PATH, base);
		if (!res || !res.known)
			return later(tracker.UNKNOWN_WAIT);

		const chpp = tracker.signedManagerUrl();
		if (!chpp) {
			Foxtrick.log('[Tracker] Foxtrick is not authorized for CHPP, cannot connect');
			return null;
		}

		res = await tracker.post(tracker.CONNECT_PATH, Object.assign({ chpp }, base));
		if (!res || !res.key)
			return later(res && res.known === false ? tracker.UNKNOWN_WAIT : tracker.ERROR_WAIT);

		await Foxtrick.storage.set(keyName, res.key);
		await Foxtrick.storage.set(waitName, null);
		return res.key;
	}
	catch (rej) {
		Foxtrick.log('[Tracker] connect failed', rej && rej.status);
		return later(tracker.ERROR_WAIT);
	}
};

/**
 * Drop a key the tracker no longer accepts.
 *
 * @param {number} teamId
 */
Foxtrick.api.tracker.forgetKey = function(teamId) {
	return Foxtrick.storage.set(Foxtrick.api.tracker.storageKey('key', teamId), null);
};
