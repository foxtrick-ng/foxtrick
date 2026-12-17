/**
 * permissions.js
 * chrome permissions management
 * http://developer.chrome.com/extensions/permissions.html
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

/**
 * Query the browser for permissions without logging. Background only.
 *
 * Errors are returned rather than logged so that requests from content
 * scripts can be logged in the foreground, where page context is available.
 *
 * @param {{permissions?: string[], origins?: string[]}} types
 * @param {function({granted?: boolean, error?: string}):void} callback
 */
Foxtrick.queryPermission = function(types, callback) {
	const fail = function(err) {
		callback({ error: String(err) });
	};

	try {
		if (Foxtrick.Manifest.manifest_version == 3) {
			chrome.permissions.contains(types)
				.then(function(granted) {
					callback({ granted });
				}, fail);
		}
		else {
			chrome.permissions.contains(types, function(granted) {
				if (chrome.runtime.lastError)
					fail(chrome.runtime.lastError.message);
				else
					callback({ granted });
			});
		}
	}
	catch (e) {
		fail(e);
	}
};

/**
 * Check whether the browser has granted the given permissions.
 *
 * The callback receives true or false when the browser gives a definite
 * answer, or undefined when the state cannot be determined. Errors are logged.
 * Feature gates must only proceed on true.
 *
 * @param {{permissions?: string[], origins?: string[]}} types
 * @param {function(boolean|undefined):void} callback
 */
Foxtrick.containsPermission = function(types, callback) {
	const handle = function(response) {
		if (response && typeof response.__permError === 'string') {
			const origins = types && Array.isArray(types.origins) ? types.origins.join(', ') : '';
			Foxtrick.log(new Error(`containsPermission: ${response.__permError} [${origins}]`));
		}

		const granted = response && response.granted;
		callback(typeof granted === 'boolean' ? granted : undefined);
	};

	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			Foxtrick.SB.ext.sendRequest({ req: 'containsPermission', types: types }, function(response) {
				// channel loss (e.g. extension reloaded) is not worth reporting;
				// handler exceptions ({ error }) are already logged by the background
				void chrome.runtime.lastError;
				handle(response);
			});
		}
		else {
			Foxtrick.queryPermission(types, function({ granted, error }) {
				handle(error ? { __permError: error } : { granted });
			});
		}
		return;
	}
	callback(true);
};

/**
 * List requested permissions that the extension manifest does not declare,
 * as either required or optional. Undeclared permissions can never be
 * granted, so prompting the user for them is pointless.
 *
 * Returns an empty list if the manifest's permissions are unavailable.
 *
 * @param {{permissions?: string[], origins?: string[]}} types
 * @returns {string[]} undeclared permissions and origins
 */
Foxtrick.getUndeclaredPermissions = function(types) {
	const manifest = Foxtrick.Manifest;
	if (!manifest || !Array.isArray(manifest.permissions))
		return [];

	const declared = [
		...manifest.permissions,
		...manifest.optional_permissions || [],
		...manifest.host_permissions || [],
		...manifest.optional_host_permissions || [],
	];
	const isHost = p => p === '<all_urls>' || p.includes('://');
	const hosts = declared.filter(isHost);
	const apis = declared.filter(p => !isHost(p));

	const parse = function(pattern) {
		const match = /^(\*|[a-z-]+):\/\/([^/]*)(\/.*)$/.exec(pattern);
		return match ? { scheme: match[1], host: match[2], path: match[3] } : null;
	};

	// whether declared match pattern d covers every URL matched by requested pattern r
	const covers = function(d, r) {
		if (d === '<all_urls>')
			return true;

		const dp = parse(d), rp = parse(r);
		if (!dp || !rp)
			return false;

		const schemeOk = dp.scheme === rp.scheme ||
			dp.scheme === '*' && (rp.scheme === 'http' || rp.scheme === 'https');

		let hostOk;
		if (dp.host === '*') {
			hostOk = true;
		}
		else if (dp.host.startsWith('*.')) {
			const base = dp.host.slice(2);
			const rBase = rp.host.startsWith('*.') ? rp.host.slice(2) : rp.host;
			hostOk = rBase === base || rBase.endsWith('.' + base);
		}
		else {
			hostOk = dp.host === rp.host;
		}

		const escaped = dp.path.split('*').map(s => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
		const pathOk = new RegExp('^' + escaped.join('.*') + '$').test(rp.path);

		return schemeOk && hostOk && pathOk;
	};

	const undeclared = [];
	for (const origin of types && types.origins || []) {
		if (!hosts.some(d => covers(d, origin)))
			undeclared.push(origin);
	}
	for (const permission of types && types.permissions || []) {
		if (!apis.includes(permission))
			undeclared.push(permission);
	}
	return undeclared;
};

// Needs to be invoked by user gesture, such as an onclick handler
Foxtrick.requestPermission = function(types, callback) {
	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			// Foxtrick.SB.ext.sendRequest({ req: 'requestPermission', types: types },
			//   function(response) {
			// 	callback(response);
			// });
			throw Error("can't request permission from content scripts");
		}
		else if (Foxtrick.hasProp(chrome, 'permissions')) {
			chrome.permissions.request(types, callback);
		}
		else {
			browser.permissions.request(types).then(callback);
		}
		return;
	}
	callback(true);
};

// Needs to be invoked by user gesture, such as an onclick handler
Foxtrick.removePermission = function(types, callback) {
	if (Foxtrick.platform == 'Chrome') {
		if (Foxtrick.context == 'content') {
			// Foxtrick.SB.ext.sendRequest({ req: 'removePermission', types: types },
			//   function(response) {
			// 	callback(response);
			// });
			throw Error("can't remove permission from content scripts");
		}
		else {
			chrome.permissions.request(types, callback);
		}
		return;
	}
	callback(false);
};
