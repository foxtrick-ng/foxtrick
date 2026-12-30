/**
* extra-shortcuts.js
* Adds an imagelink to the shortcut
* @author baumanns, spambot, LA-MJ
*/

'use strict';

Foxtrick.modules['ExtraShortcuts'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	OUTSIDE_MAINBODY: true,
	PAGES: ['all'],
	OPTIONS: [
		'AddSpace',
		'AddLeft',
		'ChangeLink',
		'FoxTrickPrefs',
		'Stage',
		'Supporterstats', 'Transfers', 'Prefs', 'ManageCHPP',
	],
	LINKS: {
		Stage: {
			link: '',
			imgClass: 'ftStageLink',
			property: 'stage',
		},
		Supporterstats: { link: '/World/Stats/', imgClass: 'ftSuppStats', property: 'statistics' },
		Transfers: { link: '/Club/Transfers/', imgClass: 'ftMyTransfers', property: 'transfers' },
		Prefs: { link: '/MyHattrick/Preferences/', imgClass: 'ftSCPrefs', property: 'prefs' },
		ManageCHPP: {
			link: '/MyHattrick/Preferences/ExternalAccessGrants.aspx',
			imgClass: 'ftManageCHPP',
			property: 'ManageCHPP',
		},
	},

	CSS: Foxtrick.InternalPath + 'resources/css/extra-shortcuts.css',

	OPTIONS_CSS: [
		Foxtrick.InternalPath + 'resources/css/extra-shortcuts-space.css',
	],

	/** @param {document} doc */
	// eslint-disable-next-line complexity
	run: function(doc) {
		const module = this;

		const STAGE_ORIGIN = 'https://stage.hattrick.org';
		const PROD_ORIGIN = 'https://www.hattrick.org';

		let origin = doc.location.origin;
		// eslint-disable-next-line no-restricted-properties
		let relative = doc.location.pathname + doc.location.search;
		let link = new URL(relative, origin == STAGE_ORIGIN ? PROD_ORIGIN : STAGE_ORIGIN);
		module.LINKS.Stage.link = link.href;

		var shortcuts = doc.getElementById('shortcuts') ||
			doc.getElementById('shortcutsNoSupporter');
		if (!shortcuts)
			return;

		var targetNode = shortcuts.querySelector('div.scContainer, div.scContainerNoSupporter');
		if (!targetNode)
			return;

		for (let [name, link] of Object.entries(module.LINKS)) {
			if (!Foxtrick.Prefs.isModuleOptionEnabled('ExtraShortcuts', name))
				continue;

			let anchor = doc.createElement('a');
			anchor.className = 'ft_extra-shortcuts';
			anchor.href = link.link;

			module.addIcon(doc, targetNode, anchor, link.imgClass, link.property);
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled('ExtraShortcuts', 'FoxTrickPrefs')) {
			let link = doc.createElement('a');
			link.className = 'ft_extra-shortcuts ft-link';
			Foxtrick.onClick(link, () => Foxtrick.Prefs.show('#tab=on_page'));
			module.addIcon(doc, targetNode, link, 'ftSCFtPrefs', 'ftprefs');
		}

		module.addChangeLink(doc, targetNode);
	},

	/**
	 * Add an icon to the link and insert the link into the icon container.
	 *
	 * @param {document}          doc
	 * @param {Element}           container
	 * @param {HTMLAnchorElement} link
	 * @param {string}            imgClass
	 * @param {string}            property  l10n key suffix
	 */
	addIcon: function(doc, container, link, imgClass, property) {
		const module = this;

		let img = doc.createElement('img');
		img.className = imgClass;
		img.src = '/Img/Icons/transparent.gif';
		img.title = img.alt = Foxtrick.L10n.getString('ExtraShortcuts.' + property);
		Foxtrick.makeFeaturedElement(img, module);
		link.appendChild(img);

		let last = container.lastChild;
		if (Foxtrick.Prefs.isModuleOptionEnabled('ExtraShortcuts', 'AddLeft'))
			container.insertBefore(link, container.firstChild);
		else if (last && last.nodeName == 'BR')
			container.insertBefore(link, last);
		else
			container.appendChild(link);
	},

	/**
	 * Show or hide the native HT link for editing shortcuts.
	 *
	 * AddSpace leaves no room for the link next to the icon container,
	 * thus the link is moved inside, before the first icon.
	 *
	 * @param {document} doc
	 * @param {Element}  container
	 */
	addChangeLink: function(doc, container) {
		let changeLink = doc.getElementById('scSettingsLink');
		if (!changeLink)
			return;

		if (!Foxtrick.Prefs.isModuleOptionEnabled('ExtraShortcuts', 'ChangeLink')) {
			Foxtrick.addClass(changeLink, 'ft-changeLink-hidden');
			return;
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled('ExtraShortcuts', 'AddSpace')) {
			Foxtrick.addClass(changeLink, 'ft-changeLink');
			container.insertBefore(changeLink, container.firstChild);

			// other extensions may prepend their icons later: keep the link first
			// the header is outside #content, hence change() is not called for it
			Foxtrick.onChange(container, () => {
				if (container.firstElementChild !== changeLink)
					container.insertBefore(changeLink, container.firstChild);
			}, { subtree: false });
		}
	},
};
