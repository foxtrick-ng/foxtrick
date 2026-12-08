/**
 * context-menu-copy.js
 * Options at the context menu for copying ID and/or link and content in HT-ML
 * @author LA-MJ, convinced, ryanli
 */

'use strict';

(function() {
	if (Foxtrick.platform == 'Android')
		return;

	// MV3 background: listeners must be registered synchronously when the script
	// loads, otherwise events that wake a suspended background are missed
	if (Foxtrick.Manifest.manifest_version == 3 && Foxtrick.context == 'background' &&
	    Foxtrick.platform == 'Chrome') {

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

			if (typeof browser === 'undefined') {
				// Chrome
				// removeAll is only Promisified in chrome 123+
				new Promise(resolve => chrome.contextMenus.removeAll(resolve)).then(createMenus);
			} else {
				// Firefox
				browser.contextMenus.removeAll().then(createMenus);
			}
		});

		// tell the content script which menu entry was clicked
		chrome.contextMenus.onClicked.addListener((info, tab) => {
			if (tab && tab.id != null)
				chrome.tabs.sendMessage(tab.id, { type: 'ft-context-menu-copy', menuId: info.menuItemId });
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
		OPTIONS: ['Id', 'Link', 'HtMl', 'Table'],

		onLoad: function(document) {
			var entries = contextEntries;

			// called from background script
			var chromeInit = function() {
				if (Foxtrick.Manifest.manifest_version == 2) {
					// returns copy function on click
					var copy = function(entry) {
						return function() {
							// FIXME copying from background
							// does not work in WebExt
							Foxtrick.copy(document, entry.copyText);
						};
					};

					// update menu in background on mousedown
					Foxtrick.SB.ext.onRequest.addListener((request) => {
						if (request.req !== 'updateContextMenu')
							return;

						var documentUrlPatterns = [
							'*://*.hattrick.org/*',
						];

						// remove old entries
						for (let type in entries) {
							let e = entries[type];
							if (e.item !== null) {
								chrome.contextMenus.remove(e.item);
								e.item = null;
							}
						}

						// add new entries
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
				try {
					var type;
					for (type in entries) {
						entries[type].copyText = null;
						if (Foxtrick.Prefs.isModuleOptionEnabled('ContextMenuCopy',
						    entries[type].option)) {

							var markupObj = entries[type].func(node);
							if (markupObj !== null) {
								entries[type].title = markupObj.copyTitle;
								entries[type].copyText = markupObj.markup;
							}
						}
					}
				}
				catch (e) {
					Foxtrick.log(e);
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
								Foxtrick.copy(doc, contextEntries[msg.menuId].copyText);
								return false;
							}
						});
					}
				}
			}
		},
	};
})();
