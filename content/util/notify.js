/**
 * notify.js
 * Utilities for creating a notification
 *
 * @author ryanli, convincedd, LA-MJ
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
if (!Foxtrick.util)
	Foxtrick.util = {};
/* eslint-enable */

Foxtrick.util.notify = {};

/**
 * In-memory cache for pending MV3 notification metadata.
 * @type {Map<string, {url: string, tab: chrome.tabs.Tab, tabOpts: object, tabOptsBtn: object}>}
 */
Foxtrick.util.notify._pending = new Map();
Foxtrick.util.notify._pendingPrefix = 'notify.';
Foxtrick.util.notify._isFirefox = function() {
	return typeof browser !== 'undefined' && browser.runtime &&
		typeof browser.runtime.getBrowserInfo === 'function';
};

Foxtrick.util.notify._savePending = async function(noteId, entry) {
	Foxtrick.util.notify._pending.set(noteId, entry);
	try {
		await Foxtrick.session.set(Foxtrick.util.notify._pendingPrefix + noteId, entry);
	}
	catch (e) {
		Foxtrick.log('notify metadata storage error:', e);
	}
};

Foxtrick.util.notify._getPendingEntry = async function(noteId) {
	var pending = Foxtrick.util.notify._pending;
	if (pending.has(noteId))
		return pending.get(noteId);

	// session.get never rejects
	var entry = await Foxtrick.session.get(Foxtrick.util.notify._pendingPrefix + noteId);
	if (entry)
		pending.set(noteId, entry);
	return entry;
};

Foxtrick.util.notify._deletePending = async function(noteId) {
	Foxtrick.util.notify._pending.delete(noteId);
	try {
		await Foxtrick.session.set(Foxtrick.util.notify._pendingPrefix + noteId, null);
	}
	catch (e) {
		Foxtrick.log('notify metadata removal error:', e);
	}
};

Foxtrick.util.notify._prunePending = async function(notes) {
	if (!notes)
		return;

	var prefix = Foxtrick.util.notify._pendingPrefix;
	for (let noteId of Foxtrick.util.notify._pending.keys()) {
		if (!(noteId in notes))
			Foxtrick.util.notify._pending.delete(noteId);
	}

	try {
		var stored = await Foxtrick.session.get(null) || {};
		var stale = Object.keys(stored).filter(key =>
			key.startsWith(prefix) && stored[key] != null && !(key.slice(prefix.length) in notes));
		await Promise.all(stale.map(key => Foxtrick.session.set(key, null)));
	}
	catch (e) {
		Foxtrick.log('notify metadata cleanup error:', e);
	}
};

/**
 * Focus or navigate the origin tab when a notification is acted upon.
 *
 * If tabOpts.url is set, opens a new tab next to the origin.
 * Otherwise focuses the origin tab, falling back to creating a new tab
 * with fallbackUrl if the origin tab was closed.
 *
 * @param  {chrome.tabs.Tab} originTab
 * @param  {object}          tabOpts
 * @param  {string}          fallbackUrl  URL to use if the origin tab is gone
 * @return {Promise<chrome.tabs.Tab>}
 */
Foxtrick.util.notify._updateOriginTab = function(originTab, tabOpts, fallbackUrl) {
	var focusWindow = function(winId) {
		return new Promise(function(resolve) {
			chrome.windows.update(winId, { focused: true }, resolve);
		});
	};

	return new Promise(function(resolve) {
		if (!tabOpts)
			Foxtrick.log(new Error(`tabOpts is ${tabOpts}`));

		if (tabOpts.url) {
			// open URLs in a new tab next to original
			// set correct position
			// not setting opener since originTab may already be closed
			let newOpts = Object.assign({
				windowId: originTab.windowId,
				index: originTab.index + 1,
			}, tabOpts);

			chrome.tabs.create(newOpts, resolve);
			return;
		}

		chrome.tabs.update(originTab.id, tabOpts, (tab) => {
			if (chrome.runtime.lastError) {
				// tab closed, restore
				let restoreOpts = Object.assign({
					url: fallbackUrl,
					windowId: originTab.windowId,
					index: originTab.index,
				}, tabOpts);

				chrome.tabs.create(restoreOpts, resolve);
			}
			else {
				resolve(tab);
			}
		});
	}).then(function(tab) {
		return focusWindow(tab.windowId).then(function() {
			return tab;
		});
	});
};

/**
 * Register persistent notification event listeners for MV3.
 *
 * Must be called synchronously during service worker startup
 * (i.e. during importScripts) so Chrome persists the listeners
 * across service worker restarts.
 *
 * Click/button-click handlers look up pending notification metadata in
 * storage.session so it survives service worker restarts.
 */
Foxtrick.util.notify.init = function() {
	var updateTab = Foxtrick.util.notify._updateOriginTab;
	var processing = new Set();

	var clearNote = function(noteId) {
		return new Promise(function(resolve) {
			chrome.notifications.clear(noteId, resolve);
		});
	};

	var handleAction = async function(noteId, tabOpts) {
		if (processing.has(noteId))
			return;
		processing.add(noteId);
		try {
			var entry = await Foxtrick.util.notify._getPendingEntry(noteId);
			if (!entry)
				return;

			await Foxtrick.util.notify._deletePending(noteId);
			await clearNote(noteId);
			await updateTab(entry.tab, tabOpts(entry), entry.url);
		}
		catch (e) {
			Foxtrick.log('notify action error:', e);
		}
		finally {
			processing.delete(noteId);
		}
	};

	chrome.notifications.onClicked.addListener(async function(noteId) {
		await handleAction(noteId, entry => entry.tabOpts);
	});

	if (!Foxtrick.util.notify._isFirefox()) {
		chrome.notifications.onButtonClicked.addListener(async function(noteId) {
			await handleAction(noteId, entry => entry.tabOptsBtn);
		});
	}

	chrome.notifications.onClosed.addListener(function(noteId, byUser) {
		// Firefox reports every close as user-initiated. Leave cleanup to
		// _prunePending so a delayed close for a replaced notification cannot
		// delete the replacement's metadata.
		if (byUser && !(Foxtrick.util.notify._isFirefox()
			&& Foxtrick.Manifest.manifest_version == 3)) {
			Foxtrick.util.notify._deletePending(noteId)
				.catch(e => Foxtrick.log('notify metadata removal error:', e));
		}
	});
};

/**
 * Create a desktop notification with a given message and link to source
 * Returns a promise that fulfills with the url once user acts on the notification
 * OR rejects with Foxtrick.TIMEOUT_ERROR if the notification is closed
 *
 * source is normally an URL or sender object in the background (non-Gecko).
 * opts is chrome NotificationOptions or
 * {msg, url, id: string, opts: NotificationOptions} in the background (non-Gecko).
 *
 * @param  {string}          msg
 * @param  {string|object}   source
 * @param  {object}          opts
 * @param  {function}        callback {function(string)}
 *
 * @return {Promise<string>}
 */
Foxtrick.util.notify.create = function(msg, source, opts) {
	const TITLE = 'Hattrick';
	const IMG = Foxtrick.InternalPath + 'resources/img/icon-128.png';
	// eslint-disable-next-line no-unused-vars
	const NAME = 'Foxtrick'; // lgtm[js/unused-local-variable]
	const IS_CLICKABLE = true;

	var gId = '', gUrl = '', gTabOpts = {}, gTabOptsBtn = {};

	var updateOriginTab = (originTab, tabOpts) =>
		Foxtrick.util.notify._updateOriginTab(originTab, tabOpts, gUrl);

	var createChrome = async function() {
		var options = {
			type: 'basic',
			iconUrl: IMG,
			title: TITLE,
			message: msg,
			contextMessage: Foxtrick.L10n.getString('notify.focus'),
			isClickable: IS_CLICKABLE,

			// buttons: [
			// 	{ title: 'Button1', iconUrl: 'resources/img/hattrick-logo.png' },
			// 	{ title: 'Button2', iconUrl: 'resources/img/hattrick-logo.png' }
			// ],
			// items: [
			// 	{ title: 'Item1', message: 'resources/img/hattrick-logo.png' },
			// 	{ title: 'Item2', message: 'resources/img/hattrick-logo.png' }
			// ],
		};
		if (opts) {
			// overwrite defaults
			for (var opt in opts)
				options[opt] = opts[opt];
		}

		var clearNote = function(noteId) {
			return new Promise(function(resolve) {
				chrome.notifications.clear(noteId, resolve);
			});
		};

		var createNote = function(gId, options) {
			return new Promise((fulfill, reject) => {
				chrome.notifications.create(gId, options, (nId) => {
					var err = chrome.runtime.lastError;
					if (err)
						reject(err);
					else
						fulfill(nId);
				});
			});
		};

		var getNotes = function() {
			return new Promise((fulfill) => {
				chrome.notifications.getAll(function(notes) {
					// eslint-disable-next-line no-empty
					if (chrome.runtime.lastError) {}

					fulfill(notes);
				});
			});
		};

		let notes = await getNotes();
		if (Foxtrick.Manifest.manifest_version == 3)
			await Foxtrick.util.notify._prunePending(notes);

		if (Foxtrick.Manifest.manifest_version == 3 && !gId)
			gId = `foxtrick-${Date.now()}-${Math.random().toString(36).slice(2)}`;

		// clear dupes manually to trigger onClosed listener
		// prevents double execution when a note is duplicated before closing

		if (notes && gId in notes)
			await clearNote(gId);

		var pendingEntry = {
			url: gUrl,
			tab: source.tab,
			tabOpts: gTabOpts,
			tabOptsBtn: gTabOptsBtn,
		};
		if (Foxtrick.Manifest.manifest_version == 3)
			await Foxtrick.util.notify._savePending(gId, pendingEntry);

		try {
			await createNote(gId, options);
		}
		catch (err) {
			// opera and FF do not support buttons
			// retrying without them
			if (!/buttons/.test(err.message)) {
				if (Foxtrick.Manifest.manifest_version == 3)
					await Foxtrick.util.notify._deletePending(gId);
				throw err;
			}

			delete options.buttons;
			gTabOpts.url = gTabOptsBtn.url;
			if (Foxtrick.Manifest.manifest_version == 3)
				await Foxtrick.util.notify._savePending(gId, pendingEntry);

			try {
				await createNote(gId, options);
			}
			catch (retryErr) {
				if (Foxtrick.Manifest.manifest_version == 3)
					await Foxtrick.util.notify._deletePending(gId);
				throw retryErr;
			}
		}

		// MV3: resolve immediately, let top-level listeners handle interaction.
		// This prevents dangling message channels that can crash the browser
		// when the extension is reloaded from the service worker context.
		if (Foxtrick.Manifest.manifest_version == 3) {
			return gUrl;
		}

		// MV2: wait for user interaction via per-notification listeners
		return new Promise((fulfill, reject) => {
			var unregister = () => {};

			var onClicked = async function onClicked(noteId) {
				if (noteId !== gId)
					return;

				try {
					unregister();
					await clearNote(noteId);
					await updateOriginTab(source.tab, gTabOpts);
					fulfill(gUrl);
				}
				catch (e) {
					reject(e);
				}
			};

			// eslint-disable-next-line no-unused-vars
			var onButtonClicked = async function onButtonClicked(noteId, btnIdx) {
				if (noteId !== gId)
					return;

				try {
					unregister();
					await clearNote(noteId);
					await updateOriginTab(source.tab, gTabOptsBtn);
					fulfill(gUrl);
				}
				catch (e) {
					reject(e);
				}
			};

			var onClosed = function onClosed(noteId) {
				if (noteId !== gId)
					return;

				unregister();

				reject(new Error(Foxtrick.TIMEOUT_ERROR));
			};

			chrome.notifications.onClicked.addListener(onClicked);
			if (!Foxtrick.util.notify._isFirefox())
				chrome.notifications.onButtonClicked.addListener(onButtonClicked);
			chrome.notifications.onClosed.addListener(onClosed);
			unregister = () => {
				if (!Foxtrick.util.notify._isFirefox())
					chrome.notifications.onButtonClicked.removeListener(onButtonClicked);
				chrome.notifications.onClicked.removeListener(onClicked);
				chrome.notifications.onClosed.removeListener(onClosed);
			};
		});
	};

	var createWebkit = function() {
		const WEBKIT_TIMEOUT = 20000;
		return new Promise((fulfill, reject) => {
			var onClick = async function onClick() {
				try {
					if (Foxtrick.platform === 'Chrome')
						await updateOriginTab(source.tab, { url: gUrl, selected: true });
					else
						Foxtrick.SB.tabs.create({ url: gUrl });

					fulfill(gUrl);
				}
				catch (err) {
					reject(err);
				}

				// eslint-disable-next-line no-invalid-this
				this.cancel();
			};

			var notification = window.webkitNotifications.createNotification(IMG, TITLE, msg);

			if (gUrl)
				notification.onclick = onClick;

			// Then show the notification.
			notification.show();

			// close after 20 sec
			window.setTimeout(function() {
				reject(new Error(Foxtrick.TIMEOUT_ERROR));
				notification.cancel();
			}, WEBKIT_TIMEOUT);
		});
	};

	var createGrowl = function() {
		var bridge = window.GrowlSafariBridge;
		try {
			if (bridge && bridge.notifyWithOptions) {
				bridge.notifyWithOptions(TITLE, msg, {
					isSticky: false,
					priority: -1,
					imageUrl: IMG,
				});
			}
			return Promise.reject(new Error(Foxtrick.TIMEOUT_ERROR));
		}
		catch (e) {
			return Promise.reject(e);
		}
	};

	// standardize options
	if (opts && opts.opts) {
		// request to background
		gId = opts.id || '';
		gUrl = opts.url;

		opts = opts.opts; // FIXME
	}
	else {
		// gecko or content
		opts = opts || {}; // FIXME

		if (opts.id) {
			gId = opts.id;
			delete opts.id;
		}

		gUrl = source;
	}

	gTabOpts = { active: true }; // focus only
	gTabOptsBtn = { active: true, url: gUrl }; // focus and open

	// start logic
	if (Foxtrick.context === 'background') {
		if (Foxtrick.platform === 'Chrome' && chrome.notifications)
			return createChrome();
		else if (window.webkitNotifications)
			return createWebkit();
		else if (Foxtrick.platform === 'Safari')
			return createGrowl();

		return Promise.reject(Error('NotImplemented'));
	}

	return new Promise((fulfill, reject) => {
		// content needs to notify bg
		Foxtrick.SB.ext.sendRequest({
			req: 'notify',
			msg: msg,
			id: gId,
			url: gUrl,
			opts: opts,
		}, function onSendResponse(response) {
			let err = Foxtrick.jsonError(response);
			if (err instanceof Error)
				reject(err);
			else
				fulfill(response);
		});
	});
};

// MV3: register persistent notification listeners at service worker startup.
// This runs synchronously during importScripts, satisfying Chrome's requirement
// that event listeners are registered in the first turn of the event loop.
(() => {
	if (Foxtrick.context === 'background' && Foxtrick.Manifest.manifest_version == 3)
		Foxtrick.util.notify.init();
})();
