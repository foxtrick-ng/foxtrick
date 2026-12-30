/**
 * context-menu-copy.js
 * Options at the context menu for copying ID and/or link and content in HT-ML
 * @author LA-MJ, convinced, ryanli
 */

'use strict';

(function() {
	if (Foxtrick.platform == 'Android')
		return;

	const MODULE_PREF = 'module.ContextMenuCopy.enabled';

	// only values that differ from the defaults are stored
	var isDisabled = function(prefs) {
		return prefs.disableTemporary === true || prefs[MODULE_PREF] === false;
	};

	var getDisabled = function(callback) {
		chrome.storage.local.get(['disableTemporary', MODULE_PREF], function(prefs) {
			var error = chrome.runtime.lastError;
			if (error) {
				Foxtrick.log('ContextMenuCopy: failed to read preferences:', error);
				callback(true);
				return;
			}

			callback(isDisabled(prefs));
		});
	};

	var removeAllMenus = function(entries, callback) {
		var finish = function(error) {
			if (error) {
				Foxtrick.log('ContextMenuCopy: failed to clear context menu:', error);
				if (callback)
					callback(false);
				return;
			}

			if (entries) {
				for (let type in entries)
					entries[type].item = null;
			}

			if (callback)
				callback(true);
		};

		if (typeof browser !== 'undefined') {
			browser.contextMenus.removeAll().then(
				() => finish(),
				error => finish(error)
			);
		} else {
			chrome.contextMenus.removeAll(() => finish(chrome.runtime.lastError));
		}
	};

	var watchDisablePreference = function(entries) {
		chrome.storage.onChanged.addListener((changes, areaName) => {
			if (areaName !== 'local')
				return;

			if (changes.disableTemporary?.newValue === true ||
			    changes[MODULE_PREF]?.newValue === false)
				removeAllMenus(entries);
		});

		getDisabled(disabled => {
			if (disabled)
				removeAllMenus(entries);
		});
	};

	var lastRequest = 0;

	// every step is asynchronous: only the latest request may populate the menu,
	// otherwise quick successive clicks mix or duplicate their entries
	var replaceMenus = function(entries, populate) {
		const request = ++lastRequest;
		const isStale = () => request !== lastRequest;

		getDisabled(disabled => {
			if (isStale())
				return;

			if (disabled) {
				removeAllMenus(entries);
				return;
			}

			removeAllMenus(entries, success => {
				if (!success || isStale())
					return;

				getDisabled(disabled => {
					if (isStale())
						return;

					if (disabled) {
						removeAllMenus(entries);
						return;
					}

					populate();
				});
			});
		});
	};

	// MV3 background: listeners must be registered synchronously when the script
	// loads, otherwise events that wake a suspended background are missed
	if (Foxtrick.Manifest.manifest_version == 3 && Foxtrick.context == 'background' &&
	    Foxtrick.platform == 'Chrome') {
		watchDisablePreference();

		// populate the menu with the entries sent by the content script on right mousedown
		Foxtrick.SB.ext.onRequest.addListener((request) => {
			if (request.req !== 'updateContextMenu')
				return;

			const documentUrlPatterns = [
				'*://*.hattrick.org/*',
			];

			const createMenus = function() {
				for (let type in request.entries) {
					let source = request.entries[type];

					chrome.contextMenus.create({
						id: type,
						title: source.title,
						contexts: ['all'],
						documentUrlPatterns,
					});
				}
			};

			replaceMenus(null, createMenus);
		});

		// tell the content script which menu entry was clicked
		chrome.contextMenus.onClicked.addListener((info, tab) => {
			getDisabled(disabled => {
				if (disabled) {
					removeAllMenus();
					return;
				}

				if (tab && tab.id != null)
					chrome.tabs.sendMessage(tab.id, { type: 'ft-context-menu-copy', menuId: info.menuItemId });
			});
		});
	}

	if (Foxtrick.Manifest.manifest_version == 2 ||
		(Foxtrick.Manifest.manifest_version == 3 && Foxtrick.context == 'content')) {

		// option: corresponding to OPTIONS
		// func: function to be called for getting text
		// item: menu item for Firefox and Chrome
		// copyText: text to be copied
		var contextEntries = {
			'foxtrick-popup-copy-id': {
				option: 'Id',
				func: Foxtrick.util.htMl.getId,
				item: null,
				copyText: null,
			},
			'foxtrick-popup-copy-link': {
				option: 'Link',
				func: Foxtrick.util.htMl.getLink,
				item: null,
				copyText: null,
			},
			'foxtrick-popup-copy-external-link': {
				option: 'external',
				func: function(node) {
					return Foxtrick.util.htMl.getLink(node, { external: true });
				},
				item: null,
				copyText: null,
			},
			'foxtrick-popup-copy-ht-ml': {
				option: 'HtMl',
				func: Foxtrick.util.htMl.getHtMl,
				item: null,
				copyText: null,
			},
			'foxtrick-popup-copy-table': {
				option: 'Table',
				func: Foxtrick.util.htMl.getTable,
				item: null,
				copyText: null,
			},
		};
	}

	Foxtrick.modules.ContextMenuCopy = {
		MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
		OUTSIDE_MAINBODY: true,
		PAGES: ['all'],
		OPTIONS: ['Id', 'Link', 'external', 'HtMl', 'Table'],

		onLoad: function(document) {
			var entries = contextEntries;

			// called from background script
			var chromeInit = function() {
				if (Foxtrick.Manifest.manifest_version == 2) {
					watchDisablePreference(entries);

					// returns copy function on click
					var copy = function(entry) {
						return function() {
							getDisabled(disabled => {
								if (disabled) {
									removeAllMenus(entries);
									return;
								}

								// menu entry left from a previous click
								if (entry.copyText == null)
									return;

								// FIXME copying from background
								// does not work in WebExt
								Foxtrick.copy(document, entry.copyText);
							});
						};
					};

					// update menu in background on mousedown
					Foxtrick.SB.ext.onRequest.addListener((request) => {
						if (request.req !== 'updateContextMenu')
							return;

						var documentUrlPatterns = [
							'*://*.hattrick.org/*',
						];

						replaceMenus(entries, () => {
							for (let type in request.entries) {
								let target = entries[type];
								let source = request.entries[type];

								target.copyText = source.copyText;
								target.item = chrome.contextMenus.create({
									title: source.title,
									contexts: ['all'],
									onclick: copy(target),
									documentUrlPatterns,
								});
							}
						});
					});
				}
				// MV3 listeners are registered when this script loads (see top of file)
			}

			// called from background script
			var safariInit = function() {
				safari.application.addEventListener('contextmenu', (event) => {
					var pasteNote = '. ' + Foxtrick.L10n.getString('specialPaste.hint');
					for (let type in event.userInfo) {
						let source = event.userInfo[type];
						let target = entries[type];
						target.copyText = source.copyText;
						event.contextMenu.appendContextMenuItem(type, source.title + pasteNote);
					}

					safari.application.addEventListener('command', function(commandEvent) {
						copy(entries[commandEvent.command])();
					}, false);
				}, true);
			};

			if (Foxtrick.platform == 'Chrome')
				chromeInit();
			else if (Foxtrick.platform == 'Safari')
				safariInit();
		},

		onTabChange: function(doc) {
			if (!Foxtrick.isHt(doc)) {
				var entries = contextEntries;
				var type;
				for (type in entries) {
					if (entries[type])
						entries[type].item.setAttribute('hidden', true);
				}
			}
		},

		run: function(doc) {
			var entries = contextEntries;
			var collectData = function(node) {
				for (let type in entries) {
					let entry = entries[type];
					entry.copyText = null;

					if (!Foxtrick.Prefs.isModuleOptionEnabled('ContextMenuCopy', entry.option))
						continue;

					try {
						let markupObj = entry.func(node);
						if (markupObj && markupObj.markup) {
							entry.title = markupObj.copyTitle;
							entry.copyText = markupObj.markup;
						}
					}
					catch (e) {
						Foxtrick.log(e);
					}
				}
			};

			// context menu listeners
			if (Foxtrick.arch == 'Sandboxed') {
				// data to be transfered to background
				var getEntries = function() {
					var activeEntries = {};
					var type;
					for (type in entries) {
						if (entries[type].copyText !== null) {
							activeEntries[type] = {};
							activeEntries[type].copyText = entries[type].copyText;
							activeEntries[type].title = entries[type].title;
						}
					}
					return activeEntries;
				};

				if (Foxtrick.platform == 'Safari') {
					doc.addEventListener('contextmenu', function(ev) {
						collectData(ev.target);
						safari.self.tab.setContextMenuEventUserInfo(ev, getEntries());
					}, false);
				}
				else if (Foxtrick.platform == 'Chrome') {
					doc.addEventListener('mousedown', function(ev) {
						if (ev.button == 2) { // right mouse down
							collectData(ev.target);
							var msg = { req: 'updateContextMenu', entries: getEntries() };
							Foxtrick.SB.ext.sendRequest(msg);
						}
					}, false);

					if (Foxtrick.Manifest.manifest_version == 3) {
						chrome.runtime.onMessage.addListener((msg) => {
							if (msg?.type === 'ft-context-menu-copy') {
								// the menu may still show entries from a previous click
								let copyText = contextEntries[msg.menuId]?.copyText;
								if (copyText != null)
									Foxtrick.copy(doc, copyText);

								return false;
							}
						});
					}
				}
			}
		},
	};
})();
