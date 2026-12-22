/**
 * popup.js
 *
 * @author LA-MJ
 */
'use strict';

if (Foxtrick && Foxtrick.Manifest?.manifest_version == 3) {
	try {
		Foxtrick.SB.ext.sendRequest({ req: 'optionsPageLoad' }, (data) => {
			Foxtrick.entry.contentScriptInit(data);
			init();
		});
	} catch (e) {
		Foxtrick.logFatalError('Popup init failed:', e);
	}
} else {
	try {
		let BackgroundPage = chrome.extension.getBackgroundPage();
		//@ts-expect-error
		Foxtrick = BackgroundPage.Foxtrick;
		init();
	} catch (e) {
		Foxtrick.logFatalError('Popup init failed:', e);
	}
}

function shutDown() {
	window.close();
}

function finishPopupAction(pending, control, key, onSuccess = shutDown) {
	if (!pending) {
		onSuccess();
		return;
	}

	if (control)
		control.disabled = true;
	void pending.then(onSuccess, error => {
		Foxtrick.log('popup: action failed', error);
		if (control) {
			control.disabled = false;
			control.checked = Foxtrick.Prefs.getBool(key);
		}
		let notice = document.getElementById('foxtrick-action-error');
		if (!notice) {
			notice = document.createElement('p');
			notice.id = 'foxtrick-action-error';
			document.getElementById('main').appendChild(notice);
		}
		notice.textContent = Foxtrick.L10n.getString('prefs.feedback.saveFailed');
	});
}

function savePrefAndClose(key, value, control) {
	const pending = Foxtrick.Prefs.applyChanges({ set: { [key]: value } });
	if (!pending)
		Foxtrick.Prefs.setBool(key, value);
	finishPopupAction(pending, control, key, reloadPageAndClose);
}

function visitLink() {
	if (chrome.tabs?.create) {
		let url = this.href;
		chrome.tabs.create({ url: url });
		this.href = '';
		window.close();
		return false;
	}
	shutDown();
}

/**
 * Ask the page in the active tab to reload so that the changed option
 * or the cleared cache takes effect, then close the popup.
 *
 * The page does not reload if there is unsent text on it (see loader-chrome.js).
 * Call it only after the new value has been saved or the cache has been cleared,
 * so that the reloaded page does not use the old data.
 */
function reloadPageAndClose() {
	chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
		if (!tab) {
			window.close();
			return;
		}
		chrome.tabs.sendMessage(tab.id, { req: 'reloadPage' }, () => {
			// no receiver on pages Foxtrick does not run on
			void chrome.runtime.lastError;
			window.close();
		});
	});
}

function toggleEnabled() {
	var checked = document.getElementById('foxtrick-toolbar-deactivate').checked;
	savePrefAndClose('disableTemporary', checked, this);
}
function toggleHighlight() {
	var checked = document.getElementById('foxtrick-toolbar-highlight').checked;
	savePrefAndClose('featureHighlight', checked, this);
}
function toggleTranslationKeys() {
	var checked = document.getElementById('foxtrick-toolbar-translationKeys').checked;
	savePrefAndClose('translationKeys', checked, this);
}

function clearCache() {
	finishPopupAction(Foxtrick.clearCaches(), undefined, undefined, reloadPageAndClose);
}

function openPrefs() {
	document.location.href = 'preferences.html?width=700&context=popup#tab=on_page';
}

function init() {
	var checkbox, label;
	checkbox = document.getElementById('foxtrick-toolbar-deactivate');
	checkbox.checked = Foxtrick.Prefs.getBool('disableTemporary');
	checkbox.addEventListener('click', toggleEnabled);

	checkbox = document.getElementById('foxtrick-toolbar-highlight');
	checkbox.checked = Foxtrick.Prefs.getBool('featureHighlight');
	checkbox.addEventListener('click', toggleHighlight);

	checkbox = document.getElementById('foxtrick-toolbar-translationKeys');
	checkbox.checked = Foxtrick.Prefs.getBool('translationKeys');
	checkbox.addEventListener('click', toggleTranslationKeys);

	document.getElementById('foxtrick-toolbar-deactivate-label').textContent =
		Foxtrick.L10n.getString('toolbar.disableTemporary');
	document.getElementById('foxtrick-toolbar-highlight-label').textContent =
		Foxtrick.L10n.getString('toolbar.featureHighlight');
	document.getElementById('foxtrick-toolbar-translationKeys-label').textContent =
		Foxtrick.L10n.getString('toolbar.translationKeys');

	label = document.getElementById('foxtrick-toolbar-options-label');
	label.textContent = Foxtrick.L10n.getString('toolbar.preferences');
	label.addEventListener('click', openPrefs);

	label = document.getElementById('foxtrick-toolbar-homepage-label');
	label.textContent = Foxtrick.L10n.getString('link.homepage');
	label.addEventListener('click', visitLink);

	label = document.getElementById('foxtrick-toolbar-contribute-label');
	var temp = document.createElement('div');
	var link = Foxtrick.L10n.appendLink('changes.support', temp, label.href);
	if (link) {
		label.textContent = link.textContent;
	}
	label.addEventListener('click', visitLink);

	label = document.getElementById('foxtrick-toolbar-clearCache-label');
	label.textContent = Foxtrick.L10n.getString('api.clearCache');
	label.title = Foxtrick.L10n.getString('api.clearCache.title');
	label.addEventListener('click', clearCache);
}
