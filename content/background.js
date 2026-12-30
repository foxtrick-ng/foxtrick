/**
 * background.js
 *
 * Foxtrick background loader for Sandboxed arch and Fennec
 * executed on extension load (on activate, reload and browser start)
 *
 * @author ryanli, convincedd, LA-MJ
 */

'use strict';

//@ts-expect-error
if (!this.Foxtrick)
	var Foxtrick = {};

if (!Foxtrick.loader)
	Foxtrick.loader = {};

Foxtrick.loader.background = {};

/** @type {Record<string, OnMessageListener>} */
Foxtrick.loader.background.requests = {};

/**
 * listener for request from content script
 *
 * @param  {*} request
 * @param  {chrome.runtime.MessageSender} sender
 * @param  {ResponseCb} sendResponse
 * @return {boolean}
 */
Foxtrick.loader.background.contentRequestsListener = function(request, sender, sendResponse) {
	/**
	 * Run the request handler. If the handler returns a Promise treat that as
	 * an async response (return true) so the message channel stays open.
	 * @returns {boolean}
	 */
	function runHandler() {
		try {
			let reqHandlers = Foxtrick.loader.background.requests;
			let handler = reqHandlers[request.req];

			if (handler) {
				const res = handler.call(reqHandlers, request, sender, sendResponse);
				// If handler returned a Promise it's async: return true to keep channel open.
				if (res && typeof res === 'object' && typeof res.then === 'function')
					return true;
				return !!res;
			}
		}
		catch (e) {
			Foxtrick.log('Foxtrick - background onRequest error:', request.req, e);

			/** @type {FT.BGError} */
			let response = { error: 'Foxtrick - background onRequest: ' + e };
			sendResponse(response);
		}
		return false;
	}

	// If resources already loaded, run handler synchronously and return its result.
	if (Foxtrick.loader.background._resourcesLoaded)
		return runHandler();

	// Resources not ready: wait for them and then dispatch. Return true now
	// so the message channel stays open for an async response.
	Foxtrick.loader.background.waitForResources()
		.then(() => {
			// After resources are ready, run the handler. If handler wasn't found
			// we still call sendResponse() to close the channel.
			const result = runHandler();
			if (!result) {
				try { sendResponse(); } catch (e) { void e; }
			}
		})
		.catch(err => {
			Foxtrick.log('waitForResources error', err);
			try { sendResponse({ error: 'waitForResources: ' + err }); } catch (e) { void e; }
		});

	return true;
};

Foxtrick.loader.background.waitForResources = async function(timeout=5000) {
	/**
	 * Wait until background resources are loaded.
	 * @param {number} timeoutMs maximum time to wait in ms (required, > 0)
	 * @returns {Promise<void>}
	 */
	return new Promise((resolve, reject) => {
		if (typeof timeout !== 'number' || timeout <= 0)
			return reject(new Error('timeoutMs argument required and must be a positive number'));

		if (Foxtrick.loader.background._resourcesLoaded)
			return resolve();

		const intervalMs = 50;
		let waited = 0;

		const timer = setInterval(() => {
			if (Foxtrick.loader.background._resourcesLoaded) {
				clearInterval(timer);
				return resolve();
			}

			waited += intervalMs;
			if (waited >= timeout) {
				clearInterval(timer);
				return reject(new Error('timeout waiting for background resources'));
			}
		}, intervalMs);
	});
};

// background script unload function
Foxtrick.loader.background.browserUnload = function() {
	// remove contentRequestsListener on unload
	Foxtrick.SB.ext.onRequest.removeListener(this.contentRequestsListener);
};


// background script starter load function
Foxtrick.loader.background.browserLoad = async function() {
	try {

		Foxtrick.log('Foxtrick.loader.background.browserLoad');

		var [currencyJSON, aboutJSON, worldDetailsJSON, nationalTeamsJSON, cssTextCollection] =
			/** @type {string[]} */ ([]);

		/** @type {Record<string, string>} */
		var htLanguagesJSONText;

		/** @type {Record<string, Record<string, string>>} */
		var propertiesByLocale = {};

		/** @type {Record<string, number>} */
		var plFormByLocale = {};

		let prefsUpdateQueue = Promise.resolve();
		let queuePrefsUpdate = function(update) {
			let pending = prefsUpdateQueue.then(update);
			prefsUpdateQueue = pending.catch(() => {});
			return pending;
		};

		let updateResources = async function(reInit) {
			// init resources
			await Foxtrick.entry.init(reInit);

			// prepare resources for later transmission to content script
			currencyJSON = JSON.stringify(Foxtrick.XMLData.htCurrencyJSON);
			aboutJSON = JSON.stringify(Foxtrick.XMLData.aboutJSON);
			worldDetailsJSON = JSON.stringify(Foxtrick.XMLData.worldDetailsJSON);
			nationalTeamsJSON = JSON.stringify(Foxtrick.XMLData.nationalTeamsJSON);

			htLanguagesJSONText = {};
			for (let [lang, obj] of Object.entries(Foxtrick.L10n.htLanguagesJSON))
				htLanguagesJSONText[lang] = JSON.stringify(obj);

			if (Foxtrick.Manifest.manifest_version == 2)
				cssTextCollection = await Foxtrick.util.css.getCssTextCollection();

			let localeCode = Foxtrick.Prefs.getString('htLanguage');
			if (localeCode) {
				propertiesByLocale[localeCode] = Foxtrick.L10n.properties;
				plFormByLocale[localeCode] = Foxtrick.L10n.plForm;
			}

			if (Foxtrick.Manifest.manifest_version == 3) {
				const [, user] = Foxtrick.Prefs.clone();
				delete user['preferences.updated'];
				await new Promise((resolve, reject) => {
					chrome.storage.local.remove('preferences.updated', () => {
						let error = chrome.runtime.lastError;
						if (error)
							reject(new Error(error.message));
						else
							resolve();
					});
				});
			} else
				Foxtrick.Prefs.deleteValue('preferences.updated');
		};

		await updateResources();
		if (Foxtrick.Manifest.manifest_version == 2) {
			Foxtrick.Prefs.setBool('featureHighlight', false);
			Foxtrick.Prefs.setBool('translationKeys', false);
		}

		// calls module.onLoad() after the extension is loaded
		for (let module of Object.values(Foxtrick.modules)) {
			let m = /** @type {FTBackgroundModuleMixin} */ (module);
			if (typeof m.onLoad === 'function') {
				try {
					Foxtrick.Manifest.manifest_version == 2 ? m.onLoad(document) : m.onLoad();
				}
				catch (e) {
					Foxtrick.log('Error caught in module', m.MODULE_NAME, ':', e);
				}
			}
		}

		// -- requests functions --
		// here goes the handlers to content requests of requestName
		// format: this.requests.requestName
		// callback will be called with a sole JSON as argument
		// sender not defined well for all browsers

		// called to parse a copy of the settings and data to the content script
		// pageLoad: on HT pages for chrome/safari
		// scriptLoad: once per tab for Fennec
		this.requests.pageLoad = function(request, sender, sendResponse) {
			if (Foxtrick.Manifest.manifest_version == 3) {
				queuePrefsUpdate(async () => {
					if (Foxtrick.Prefs.getBool('preferences.updated')) {
						Foxtrick.log('Preference update detected - updating resource dictionary.');
						await updateResources(true);
					}
					sendResponse(buildResource());
				}).catch(error => {
					Foxtrick.log('Preference update failed', error);
					sendResponse(Foxtrick.jsonError(error));
				});
				return true;
			}

			// access user setting directly here, since getBool uses a copy
			// which needs updating just here
			const arch = Foxtrick.arch;
			const manifest = Foxtrick.Manifest.manifest_version;
			if (arch == 'Sandboxed' && manifest == 2 && localStorage.getItem('preferences.updated')	||
				arch == 'Sandboxed' && manifest == 3 && Foxtrick.Prefs.getBool('preferences.updated')	||
				Foxtrick.platform == 'Android' && Foxtrick.Prefs._prefs_gecko.getBoolPref('preferences.updated')) {

				Foxtrick.log('Preference update detected - updating resource dictionary.');
				// reInit
				updateResources(true).then(() => {
					sendResponse(buildResource());
				});
				return true;
			} else {
				sendResponse(buildResource());
				return false;
			}

			/**
			 * Build the resource object to send to the content script.
			 *
			 * @return {FT.ResourceDict} Resource dictionary for content script
			 */
			function buildResource() {
				let [prefsChromeDefault, prefsChromeUser] = Foxtrick.Prefs.clone();

				/** @type {FT.ResourceDict} */
				let resource = {
					prefsChromeUser,
					prefsChromeDefault,

					htLangJSON: htLanguagesJSONText,

					propertiesDefault: Foxtrick.L10n.propertiesDefault,
					properties: Foxtrick.L10n.properties,
					propertiesLocale: Foxtrick.L10n.propertiesLocale,
					screenshotsDefault: Foxtrick.L10n.screenshotsDefault,
					screenshots: Foxtrick.L10n.screenshots,

					plForm: Foxtrick.L10n.plForm,
					plFormDefault: Foxtrick.L10n.plFormDefault,

					currencyJSON,
					aboutJSON,
					worldDetailsJSON,
					nationalTeamsJSON,

					league: Foxtrick.XMLData.League,
					countryToLeague: Foxtrick.XMLData.countryToLeague,
				};

				if (request.req == 'pageLoad') {
					Foxtrick.modules.UI.update(sender.tab);
					if (Foxtrick.Manifest.manifest_version == 2)
						resource.cssText = cssTextCollection;
				}

				return resource;
			}
		};

		// Fennec tab child processes
		this.requests.tabLoad = this.requests.pageLoad;

		// safari options page
		this.requests.optionsPageLoad = this.requests.pageLoad;

		// Load locale properties on-demand for content scripts
		this.requests.getLocaleProperties = function({ locale }, sender, sendResponse) {
			try {
				let localeCode = String(locale || '').trim();
				if (!localeCode) {
					sendResponse(Foxtrick.jsonError(new Error('Missing locale')));
					return false;
				}

				if (localeCode in propertiesByLocale && propertiesByLocale[localeCode] === null) {
					sendResponse(Foxtrick.jsonError(new Error(`Missing locale properties for ${localeCode}`)));
					return false;
				}

				if (propertiesByLocale[localeCode]) {
					sendResponse({
						locale: localeCode,
						properties: propertiesByLocale[localeCode],
						plForm: plFormByLocale[localeCode],
					});
					return false;
				}

				var l10nBundlePath = Foxtrick.L10n.L10N_PATH + localeCode + '/foxtrick.properties';

				Foxtrick.util.load.internal(l10nBundlePath)
					.then(props => {
						let properties = Foxtrick.L10n.propertiesDefault;
						let plForm = Foxtrick.L10n.plFormDefault;

						if (props === null) {
							propertiesByLocale[localeCode] = null;
							plFormByLocale[localeCode] = null;
							sendResponse(Foxtrick.jsonError(new Error(`Missing locale properties for ${localeCode}`)));
							return;
						} else {
							properties = Foxtrick.L10n.__parse(props);
							try {
								let localRule = Foxtrick.L10n._getString(properties, 'pluralFormRuleID');
								if (localRule)
									plForm = parseInt(localRule.match(/\d+/), 10);
							} catch { /* ignore */ }
						}

						propertiesByLocale[localeCode] = properties;
						plFormByLocale[localeCode] = plForm;
						sendResponse({ locale: localeCode, properties, plForm });
					})
					.catch(err => sendResponse(Foxtrick.jsonError(err)));

				return true;
			} catch (e) {
				sendResponse(Foxtrick.jsonError(e));
				return false;
			}
		}

		// update page action
		this.requests.updateUI = function(request, sender) {
			Foxtrick.modules.UI.update(sender.tab);
		};

		// ----- end of init part. ------

		// from env.js. dummy for tab register
		this.requests.register = function() {};

		// from prefs-util.js
		this.requests.setValue = function({ key, value, type }) {
			if (Foxtrick.Prefs.getAny(key) === value)
				return;

			Foxtrick.Prefs.setWithType(key, value, type);

			if (key == 'htLanguage')
				Foxtrick.L10n.init();
		};
		const applyPrefsChanges = async ({ set = {}, remove = [] }) => {
			if (!set || typeof set !== 'object' || Array.isArray(set))
				throw new TypeError('Preference changes must be an object');
			if (!Array.isArray(remove) || remove.some(key => typeof key !== 'string' || !key))
				throw new TypeError('Preference removals must be an array of keys');

			const imported = new Map();
			for (const [key, value] of Object.entries(set)) {
				if (!key || !['string', 'number', 'boolean'].includes(typeof value))
					throw new TypeError(`Invalid preference change: ${key}`);
				switch (typeof value) {
					case 'string':
						imported.set(key, Foxtrick.Prefs.__cleanString(value));
						break;
					case 'number':
						imported.set(key, Foxtrick.Prefs.__cleanInt(value));
						break;
					case 'boolean':
						imported.set(key, Foxtrick.Prefs.__cleanBool(value));
						break;
				}
			}
			imported.set('preferences.updated', true);

			const [defaults] = Foxtrick.Prefs.clone();
			const values = new Map();
			const keysToRemove = new Set(remove);
			for (const [key, value] of imported) {
				keysToRemove.delete(key);
				if (defaults[key] === value)
					keysToRemove.add(key);
				else
					values.set(key, value);
			}

			const storageCall = (method, argument) => new Promise((resolve, reject) => {
				chrome.storage.local[method](argument, () => {
					const error = chrome.runtime.lastError;
					if (error)
						reject(new Error(error.message));
					else
						resolve();
				});
			});
			if (values.size)
				await storageCall('set', Object.fromEntries(values));
			if (keysToRemove.size)
				await storageCall('remove', [...keysToRemove]);

			const [currentDefaults, user] = Foxtrick.Prefs.clone();
			for (const key of keysToRemove)
				delete user[key];
			for (const [key, value] of imported) {
				if (currentDefaults[key] === value)
					delete user[key];
				else
					user[key] = value;
			}
			if (imported.has('htLanguage'))
				Foxtrick.L10n.init();
		};

		this.requests.updatePrefs = function(request, sender, sendResponse) {
			queuePrefsUpdate(() => applyPrefsChanges(request))
				.then(() => sendResponse({ ok: true }))
				.catch(error => {
					Foxtrick.log('preferences: update failed', error);
					sendResponse({ error: String(error.message || error) });
				});
			return true;
		};

		this.requests.deleteValue = function({ key }) {
			Foxtrick.Prefs.deleteValue(key);

			if (key == 'htLanguage')
				Foxtrick.L10n.init();
		};
		this.requests.clearPrefs = function(request, sender, sendResponse) {
			if (Foxtrick.Manifest.manifest_version == 3) {
				queuePrefsUpdate(async () => {
					await new Promise((resolve, reject) => {
						chrome.storage.local.clear(() => {
							let error = chrome.runtime.lastError;
							if (error)
								reject(new Error(error.message));
							else
								resolve();
						});
					});
					await updateResources();
				})
					.then(() => sendResponse({ ok: true }))
					.catch(error => {
						Foxtrick.log('preferences: restore failed', error);
						sendResponse({ error: String(error.message || error) });
					});
				return true;
			}

			try {
				Foxtrick.Prefs.restore();

				if (Foxtrick.platform !== 'Android')
					updateResources();

				sendResponse();
			}
			catch (e) {
				Foxtrick.log(e);
			}
		};

		if (Foxtrick.Manifest.manifest_version == 2) {
			// from misc.js. getting files, convert text
			this.requests.getCss = function({ files }, sender, sendResponse) {
				// @param files - an array of files to be loaded into string
				Foxtrick.util.css.getCssFileArrayToString(files).then(cssText => {
					sendResponse({ cssText })});
				return true; //async
			};
		}

		// TODO
		// this.requests.convertImages = function(request, sender, sendResponse) {
		// 	// @param files - a string for which image urls are converted to data urls
		// 	// updates cssTextCollection if 'ft-module-css' conversion was done
		// 	Foxtrick.util.css.convertImageUrlToData(request.cssText, function(cssText) {
		// 		if (request.type === 'ft-module-css')
		// 			cssTextCollection = cssText;
		//
		// 		sendResponse({ cssText: cssText });
		// 	});
		// 	return true; // async
		// };

		this.requests.getDataUrl = function({ url }, sender, sendResponse) {
			let replaceImage = function(url) {
				let image = new Image();
				image.onload = function() {
					let canvas = document.createElement('canvas');
					canvas.width = image.width;
					canvas.height = image.height;
					let context = canvas.getContext('2d');
					context.drawImage(image, 0, 0);
					let dataUrl = canvas.toDataURL();
					Foxtrick.dataUrlStorage[url] = dataUrl;
					return sendResponse({ url: dataUrl });
				};
				image.onerror = function() {
					return sendResponse({ url: '' });
				};
				image.src = url;
			};

			let dataUrl = Foxtrick.dataUrlStorage[url];
			if (dataUrl)
				sendResponse({ url: dataUrl });
			else
				replaceImage(url);

			return true; // async
		};

		// from misc.js: tabs
		this.requests.newTab = function({ url }) {
			// @param url - the URL of new tab to create
			Foxtrick.SB.tabs.create({ url });
		};
		this.requests.reuseTab = function({ url }) { // eslint-disable-line
			// @param url - the URL of new tab to create
			// if (Foxtrick.platform == 'Android') {
			// 	// TODO
			// 	// XUL Code:
			// 	for (let [idx, browser] of Browser.browsers.entries()) {
			// 		if (sender.tab.id == browser.tid) {
			// 			Browser.selectedTab = Browser.getTabAtIndex(idx);
			// 			browser.loadURI(url);
			// 		}
			// 	}
			// }
		};

		// from notify.js
		this.requests.notify = function(request, sender, sendResponse) {
			Foxtrick.util.notify.create(request.msg, sender, request)
				.then(sendResponse, err => sendResponse(Foxtrick.jsonError(err)))
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		// see context-menu-copy.js: request handled by its onRequest listener
		this.requests.updateContextMenu = function() {};

		// from load.js
		this.requests.fetch = function({ url, params }, sender, sendResponse) {
			// @param url - the URL of resource to fetch
			// @param params - params != null makes it and used for a POST request
			// @callback_param data - response text
			// @callback_param status - HTTP status of request

			Foxtrick.fetch(url, params)
				.then(sendResponse, sendResponse) // use the same callback for both
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		this.requests.load = function(request, sender, sendResponse) {
			// @param url - the URL of resource to load with caching
			// @param params - params != null makes it and used for a POST request
			// @callback_param data - response text
			// @callback_param status - HTTP status of request
			let { url, params, lifeTime, now } = request;
			Foxtrick.load(url, params, lifeTime, now)
				.then(sendResponse, sendResponse) // use the same callback for both
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		// from localStore.js
		this.requests.storageGet = function({ key }, sender, sendResponse) {
			Foxtrick.storage.get(key) // never rejects
				.then(sendResponse)
				.catch(Foxtrick.catch(sender));

			return true; // async
		};
		this.requests.storageSet = function({ key, value }, sender, sendResponse) {
			Foxtrick.storage.set(key, value)
				.then(sendResponse, err => sendResponse(Foxtrick.jsonError(err)))
				.catch(Foxtrick.catch(sender));

			return true; // async
		};
		this.requests.storageDeleteBranch = function({ branch }, sender, sendResponse) {
			Foxtrick.storage.deleteBranch(branch)
				.then(sendResponse, err => sendResponse(Foxtrick.jsonError(err)))
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		// from session-store.js
		this.requests.sessionGet = function({ key }, sender, sendResponse) {
			Foxtrick.session.get(key) // never rejects
				.then(sendResponse)
				.catch(Foxtrick.catch(sender));

			return true; // async
		};
		this.requests.sessionSet = function({ key, value }, sender, sendResponse) {
			Foxtrick.session.set(key, value)
				.then(sendResponse, err => sendResponse(Foxtrick.jsonError(err)))
				.catch(Foxtrick.catch(sender));

			return true; // async
		};
		this.requests.sessionDeleteBranch = function({ branch }, sender, sendResponse) {
			Foxtrick.session.deleteBranch(branch)
				.then(sendResponse, err => sendResponse(Foxtrick.jsonError(err)))
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		// from load.js
		this.requests.cacheClear = function(request, sender, sendResponse) {
			const pending = Foxtrick.cache.clear();
			if (pending && typeof pending.then === 'function') {
				void pending.then(
					() => sendResponse({ ok: true }),
					error => sendResponse({ error: String(error.message || error) }),
				);
				return true;
			}
		};

		// from misc.js
		this.requests.cookiesGet = function({ key, name }, sender, sendResponse) {
			Foxtrick.cookies.get(key, name) // never rejects
				.then(sendResponse)
				.catch(Foxtrick.catch(sender));

			return true; // async
		};
		this.requests.cookiesSet = function({ key, value, name }, sender, sendResponse) {
			Foxtrick.cookies.set(key, value, name) // never rejects
				.then(sendResponse)
				.catch(Foxtrick.catch(sender));

			return true; // async
		};

		// from permissions.js
		this.requests.containsPermission = ({ types }, sender, sendResponse) => {
			// @param origin - permission origin to check
			// @callback boolean wether permission is set or not
				Foxtrick.containsPermission(types, sendResponse);
				return true; // async
		};

		// TODO
		// Those 2 don't work when invoked from content scripts
		// this.requests.removePermission = function(request, sender, sendResponse) {
		// 	// @param origin - permission origin to check
		// 	// @callback ???
		// 	Foxtrick.removePermission(request.types, function(response) {
		// 		sendResponse(response);
		// 	});
		// return true; // async
		// };
		// this.requests.requestPermission = function(request, sender, sendResponse) {
		// 	// @param origin - permission origin to check
		// 	// @callback boolean wether permission was granted
		// 	Foxtrick.requestPermission(request.types, function(response) {
		// 		sendResponse(response);
		// 	});
		// return true; // async
		// };

		// from log.js
		this.requests.addDebugLog = function({ log }) {
			// @param log - text to add to debug log storage
			Foxtrick.addToDebugLogStorage(log);
		};
		this.requests.getDebugLog = function(request, sender, sendResponse) {
			// @callback_param log - contains the debug log storage
			sendResponse({ log: Foxtrick.debugLogStorage });
		};

		// from mobile-enhancements.js
		// this.requests.updateViewportSize = function() {
		// 	Browser.updateViewportSize();
		// };
		Foxtrick.loader.background._resourcesLoaded = true;
	}
	catch (e) {
		Foxtrick.logFatalError('Background page init: ', e);
	}
};

// this is the background script entry point for sandboxed arch
if (Foxtrick.arch == 'Sandboxed') {
	Foxtrick.SB.ext.onRequest.addListener(Foxtrick.loader.background.contentRequestsListener);
	Foxtrick.loader.background.browserLoad();
}

/**
 * @typedef FT.ResourceDict
 * @prop {Record<string, *>} prefsChromeUser
 * @prop {Record<string, *>} prefsChromeDefault
 * @prop {Record<string, string>} propertiesDefault
 * @prop {Record<string, string>} properties
 * @prop {string} propertiesLocale locale properties are loaded in
 * @prop {string} screenshotsDefault
 * @prop {string} screenshots
 * @prop {number} plForm
 * @prop {number} plFormDefault
 * @prop {string} [cssText]
 * @prop {Record<string, string>} htLangJSON
 * @prop {string} currencyJSON
 * @prop {string} aboutJSON
 * @prop {string} worldDetailsJSON
 * @prop {string} nationalTeamsJSON
 * @prop {Record<number, LeagueDefinition>} league
 * @prop {Record<number, number>} countryToLeague
 */

/**
 * @typedef FT.BGError
 * @prop {string} error
 */
