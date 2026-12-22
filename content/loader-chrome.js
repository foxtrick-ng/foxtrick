/**
 * loader_chrome.js
 * Foxtrick loader
 *
 * @author ryanli, convincedd, CatzHoek, LA-MJ
 */

'use strict';

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

if (!Foxtrick.loader)
	Foxtrick.loader = {};

Foxtrick.loader.chrome = {};

/**
 * Reload the page unless it has text that has not been sent yet,
 * e.g. an unfinished forum post.
 */
Foxtrick.loader.chrome.reloadPage = function() {
	let hasUnsentText = [...document.querySelectorAll('textarea')]
		.some(t => t.value !== t.defaultValue);
	if (!hasUnsentText)
		document.location.reload();
};

/**
 * Reload a page restored from the back/forward cache if any of the toolbar
 * popup options has changed since the page was loaded.
 */
Foxtrick.loader.chrome.reloadIfOutdated = function() {
	const OPTIONS = ['disableTemporary', 'featureHighlight', 'translationKeys'];

	chrome.storage.local.get(OPTIONS, (stored) => {
		if (chrome.runtime.lastError)
			return;

		// options are off by default and default values are not stored
		let isOutdated = OPTIONS.some(o => !!stored[o] !== !!Foxtrick.Prefs.getBool(o));
		if (isOutdated)
			Foxtrick.loader.chrome.reloadPage();
	});
};

// invoked when an allowed HTML document (as defined by eg manifest.json) is load started
// starts the content instances for chrome/safari (one per tab/peg. not persistant)
Foxtrick.loader.chrome.docLoadStart = function() {
	// eslint-disable-next-line consistent-this
	const LOADER = this;
	try {
		const updateUI = function() {
			if (document.readyState === 'complete') {
				Foxtrick.SB.ext.sendRequest({ req: 'updateUI'});
				document.removeEventListener('readystatechange', updateUI);
			}
		};
		document.addEventListener('readystatechange', updateUI);

		// The browser resets per-tab action state when a page is restored from the
		// back/forward cache, but this script does not run again, so update it here.
		window.addEventListener('pageshow', function(ev) {
			if (ev.persisted)
				Foxtrick.SB.ext.sendRequest({ req: 'updateUI' });
		});

		if (!Foxtrick.isHtUrl(document.location.href) || Foxtrick.isExcluded(document))
			return;

		window.addEventListener('pageshow', function(ev) {
			if (ev.persisted)
				LOADER.reloadIfOutdated();
		});

		// an option was changed or the cache was cleared in the toolbar popup
		Foxtrick.SB.ext.onRequest.addListener((request, _, sendResponse) => {
			if (request.req !== 'reloadPage')
				return;

			sendResponse();
			LOADER.reloadPage();
		});

		var DOMContentLoaded = false;
		var LocalResourcesLoaded = false;

		var beginRequest = new Date();

		// request resources from background script
		// calls/adds LOADER.docLoadEnd

		var req = { req: 'pageLoad' };

		Foxtrick.SB.ext.sendRequest(req, (/** @type {FT.ResourceDict|FT.BGError} */ data) => {
			if (!data)
				return;

			try {
				var beginInit = new Date();

				if ('error' in data)
					throw new Error(data.error);

				Foxtrick.entry.contentScriptInit(data);

				// README: cannot use Foxtrick.Prefs.isEnabled here because DOM is not ready
				if (Foxtrick.Prefs.getBool('disableOnStage') && Foxtrick.isStage(document) ||
				    Foxtrick.Prefs.getBool('disableTemporary')) {
					// not on Hattrick or disabled
					Foxtrick.log('Foxtrick disabled');
					return;
				}

				var moduleCss = document.getElementById('ft-module-css');

				// remove old CSS if exists
				if (moduleCss)
					moduleCss.parentNode.removeChild(moduleCss);

				// inject CSS
				if (Foxtrick.Manifest.manifest_version == 2) {
					Foxtrick.util.inject.css(document, data.cssText, 'ft-module-css');
					Foxtrick.entry.cssLoaded = true;
				} else {
					Foxtrick.util.css.getCssTextCollection().then(cssText => {
						Foxtrick.util.inject.css(document, cssText, 'ft-module-css');
						Foxtrick.entry.cssLoaded = true;
					});
				}

				if (Foxtrick.platform == 'Safari') {
					// safari context menu special paste listener
					window.addEventListener('mouseup', LOADER.clickListener);

					// growl notifications
					LOADER.initGrowl();
				}

				var nowTime = new Date();
				var requestTime = beginInit.getTime() - beginRequest.getTime();
				var initTime = nowTime.getTime() - beginInit.getTime();
				Foxtrick.log('request time:', requestTime, '- init time:', initTime, 'ms');

				if (DOMContentLoaded) {
					Foxtrick.log('LocalResourcesLoad took too long, running docLoad now.');
					docLoad();
				}
				LocalResourcesLoaded = true;
			}
			catch (e) {
				Foxtrick.logFatalError('Loader - init error:', e);
			}
		});

		const docLoad = function() {
			try {
				Foxtrick.entry.docLoad(document);
			} catch (e) {
				Foxtrick.logFatalError('Loader - docLoad error:', e);
			}
		};

		// that's our normal entry point unless init took too long.
		window.addEventListener('DOMContentLoaded', function() {
			DOMContentLoaded = true;
			if (LocalResourcesLoaded)
				docLoad();
		});

	}
	catch (e) {
		Foxtrick.logFatalError('Loader - top level error:', e);
	}
};


Foxtrick.loader.chrome.clickListener = function(ev) {
	const LEFT_MOUSE_BUTTON = 0;
	try {
		if (typeof ev.target.tagName !== 'undefined' &&
			ev.target.matches('input[type="text"], textarea') &&
			ev.button === LEFT_MOUSE_BUTTON &&
			ev.shiftKey === true) { // our special key we listen to

			Foxtrick.sessionGet('clipboard', function(text) {
				if (!text)
					return;

				// insert clipboard at current position
				var target = ev.target;
				var sel = Foxtrick.getSelection(target);
				if (target.selectionStart || target.selectionStart === 0) {
					// Mozilla
					var scrollTop = target.scrollTop;
					target.value = sel.textBeforeSelection + text + sel.textAfterSelection;
					target.scrollTop = scrollTop;
				}
				else {
					// Others
					target.value += text;
				}
			});
		}
	}
	catch (e) {
		Foxtrick.log(e);
	}
};

Foxtrick.loader.chrome.initGrowl = function() {
	try {
		var object = document.createElement('object');
		object.setAttribute('type', 'application/x-growl-safari-bridge');
		object.width = '0';
		object.height = '0';
		object.id = 'growl-safari-bridge';
		document.body.appendChild(object);
		window.GrowlSafariBridge = object;
	}
	catch (e) { Foxtrick.log(e); }
};

// this is the content side entry point for chrome/safari
Foxtrick.loader.chrome.docLoadStart();
