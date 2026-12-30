/**
 * club-theme.js
 * Applies the supporter club theme of the selected club
 * on pages where Hattrick shows the default look
 */

'use strict';

Foxtrick.modules['ClubTheme'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['all'],
	OUTSIDE_MAINBODY: true, // uses only head, body and the sub menu (also runs on Shop pages)
	OPTIONS: [
		'Office', 'Mail', ['Forum', 'ForumPostHeaders'], 'World', 'Community', 'Other', 'Club',
	],

	/** Set on body by the style block Hattrick renders on themed pages */
	THEME_MARKER: '--ht-color-box-header-base',

	/** Prefix of the hidden pref holding the stored theme of a team */
	PREF_PREFIX: 'ClubTheme.',

	/**
	 * @param {document} doc
	 */
	run: function(doc) {
		const module = this;

		let themeSheet = module.getThemeSheet(doc);
		if (themeSheet) {
			// never store the theme of another club
			if (Foxtrick.Pages.All.isOwn(doc))
				module.storeTheme(themeSheet);

			return;
		}

		let section = module.getSection(doc);
		if (!section || !Foxtrick.Prefs.isModuleOptionEnabled(module, section))
			return;

		let theme = module.loadTheme();
		if (!theme)
			return;

		// theme changed or reset, or supporter expired since it was stored
		let menuColor = module.getSwitchClubColor(doc);
		if (!menuColor || module.normalize(menuColor) !== module.normalize(theme.menuBg))
			return;

		let css = module.buildCss(theme);
		if (section === 'Forum' && Foxtrick.Prefs.isModuleOptionEnabled(module, 'ForumPostHeaders'))
			css += '\n' + module.buildPostHeaderCss(theme);

		Foxtrick.util.inject.css(doc, css, 'club-theme');
	},

	/**
	 * Find the style sheet with the club theme rendered by Hattrick.
	 * Styles of Angular components may use the same variable: only the theme sets it on body.
	 * @param  {document} doc
	 * @return {CSSStyleSheet} null if the page has no club theme
	 */
	getThemeSheet: function(doc) {
		const MARKER = this.THEME_MARKER;

		let setsMarker = rule => rule.selectorText === 'body' &&
			rule.style.getPropertyValue(MARKER).trim() !== '';

		let styles = doc.querySelectorAll('head style:not([id])');
		let style = Foxtrick.nth(function(s) {
			return s.textContent.includes(MARKER) && s.sheet &&
				Foxtrick.any(setsMarker, [...s.sheet.cssRules]);
		}, styles);

		return style ? style.sheet : null;
	},

	/**
	 * Get the section of the page for the section options.
	 * Pages of other clubs belong to no section.
	 * @param  {document} doc
	 * @return {string} option name or null
	 */
	getSection: function(doc) {
		let path = doc.location.pathname;

		if (/^\/MyHattrick\/Inbox\//i.test(path))
			return 'Mail';
		if (/^\/MyHattrick\//i.test(path))
			return 'Office';
		if (/^\/Forum\//i.test(path))
			return 'Forum';
		// national teams have no club theme: listed under World in Hattrick's menu
		if (/^\/World\//i.test(path) || /^\/Club\/NationalTeam\//i.test(path))
			return 'World';
		if (/^\/Community\//i.test(path))
			return 'Community';
		if (/^\/Club\//i.test(path)) {
			let teamId = Foxtrick.Pages.All.getTeamId(doc);

			// e.g. matches of national teams: shown with the menu of the national team
			if (Foxtrick.util.id.isNTId(teamId))
				return 'World';

			// e.g. national team tournaments in the Arena Hub: shown with the World menu
			if (teamId === null && doc.querySelector('.subMenu a[href="/World/" i]'))
				return 'World';

			return Foxtrick.Pages.All.isOwn(doc) ? 'Club' : null;
		}

		return 'Other';
	},

	/**
	 * Get the menu colour of the active club,
	 * present on every page for supporters with a club theme.
	 * @param  {document} doc
	 * @return {string} null if not found
	 */
	getSwitchClubColor: function(doc) {
		let color = null;
		let styles = doc.querySelectorAll('head style:not([id])');
		Foxtrick.any(function(style) {
			let rules = style.sheet ? [...style.sheet.cssRules] : [];
			return Foxtrick.any(function(rule) {
				if (!rule.style || rule.selectorText !== '.switchClubTheme')
					return false;

				color = rule.style.getPropertyValue('background-color').trim() || null;
				return color !== null;
			}, rules);
		}, styles);

		return color;
	},

	/**
	 * Read the theme values from Hattrick's style sheet.
	 * @param  {CSSStyleSheet} sheet
	 * @return {object} null if any value is missing or invalid
	 */
	readTheme: function(sheet) {
		const module = this;

		let theme = {};
		let get = (rule, prop) => rule.style.getPropertyValue(prop).trim();

		for (let rule of sheet.cssRules) {
			// e.g. @font-face has a style but no selector
			if (!rule.style || !rule.selectorText)
				continue;

			let selector = rule.selectorText.replace(/\s+/g, '');
			switch (selector) {
				case 'body':
					if (get(rule, 'background-color')) {
						theme.bodyBg = get(rule, 'background-color');
						theme.bodyImage = module.getImagePath(get(rule, 'background-image'));
						theme.bodyRepeat = get(rule, 'background-repeat');
						theme.bodyPosition = get(rule, 'background-position');
						theme.bodyAttachment = get(rule, 'background-attachment');
					}
					if (get(rule, '--ht-color-box-header-base')) {
						theme.varBase = get(rule, '--ht-color-box-header-base');
						theme.varIcon = get(rule, '--ht-color-box-header-icon');
						theme.varOn = get(rule, '--ht-color-box-header-on');
					}
					break;
				case '#menu':
					theme.menuBg = get(rule, 'background-color');
					break;
				case '#menu,#menua':
					theme.menuColor = get(rule, 'color');
					break;
				case '.boxHead,.header-icon':
					theme.headerBg = get(rule, 'background-color');
					break;
				case '.boxHead,.header-icon,.header-righta':
					theme.headerColor = get(rule, 'color');
					break;
				default:
					break;
			}
		}

		return module.isValid(theme) ? theme : null;
	},

	/**
	 * Get the image path from a background-image value.
	 * Stored without quotes: Foxtrick.Prefs.setString strips backslashes,
	 * which would break the escaped quotes in JSON.
	 * @param  {string} value e.g. url("/img/ClubTheme/backgrounds/x.png")
	 * @return {string}       e.g. /img/ClubTheme/backgrounds/x.png, 'none' or null
	 */
	getImagePath: function(value) {
		if (value === 'none')
			return value;

		let match = value.match(/^url\("?([^"()]+)"?\)$/);
		return match ? match[1] : null;
	},

	/**
	 * Validate theme values before they are stored or injected.
	 * @param  {object}  theme
	 * @return {boolean}
	 */
	isValid: function(theme) {
		const COLOR_RE = /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%/]+\))$/i;
		// predefined backgrounds or images uploaded by the user
		const IMAGE_RE = new RegExp('^(none|' +
			'(https://www\\d*\\.hattrick\\.org)?/img/ClubTheme/[\\w/.-]+|' +
			'(https:)?//res\\.hattrick\\.org/themesBackground/[\\w/.-]+)$', 'i');
		const REPEAT_KW = '(repeat|repeat-x|repeat-y|no-repeat|space|round)';
		const REPEAT_RE = new RegExp(`^${REPEAT_KW}(\\s+${REPEAT_KW})?$`);
		const POSITION_RE = /^[a-z0-9%.\s-]+$/i;
		const ATTACHMENT_RE = /^(scroll|fixed|local)$/;

		let colors = [
			theme.bodyBg, theme.menuBg, theme.menuColor, theme.headerBg, theme.headerColor,
		];
		if (!colors.every(c => COLOR_RE.test(c || '')))
			return false;

		let vars = [theme.varBase, theme.varIcon, theme.varOn];
		if (!vars.every(c => COLOR_RE.test(c || '')))
			return false;

		return IMAGE_RE.test(theme.bodyImage || '') &&
			REPEAT_RE.test(theme.bodyRepeat || '') &&
			POSITION_RE.test(theme.bodyPosition || '') &&
			ATTACHMENT_RE.test(theme.bodyAttachment || '');
	},

	/**
	 * Store the theme of the active club.
	 * Invalid values keep the previously stored theme.
	 * @param {CSSStyleSheet} sheet
	 */
	storeTheme: function(sheet) {
		let teamId = Foxtrick.util.id.getOwnTeamId();
		if (!teamId)
			return;

		let theme = this.readTheme(sheet);
		if (!theme) {
			Foxtrick.log('ClubTheme: unexpected club theme format, not stored');
			return;
		}

		Foxtrick.Prefs.setString(this.PREF_PREFIX + teamId, JSON.stringify(theme));
	},

	/**
	 * Load the stored theme of the active club.
	 * @return {object} null if missing or invalid
	 */
	loadTheme: function() {
		let teamId = Foxtrick.util.id.getOwnTeamId();
		if (!teamId)
			return null;

		let stored = Foxtrick.Prefs.getString(this.PREF_PREFIX + teamId);
		if (!stored)
			return null;

		let theme;
		try {
			theme = JSON.parse(stored);
		}
		catch (e) {
			return null;
		}

		return theme && this.isValid(theme) ? theme : null;
	},

	/**
	 * Build the CSS of the theme with Hattrick's selectors.
	 * @param  {object} theme validated theme
	 * @return {string}
	 */
	buildCss: function(theme) {
		let image = theme.bodyImage === 'none' ? 'none' : `url("${theme.bodyImage}")`;

		return [
			'body {',
			`\tbackground-color: ${theme.bodyBg} !important;`,
			`\tbackground-image: ${image} !important;`,
			`\tbackground-repeat: ${theme.bodyRepeat} !important;`,
			`\tbackground-position: ${theme.bodyPosition} !important;`,
			`\tbackground-attachment: ${theme.bodyAttachment} !important;`,
			`\t--ht-color-box-header-base: ${theme.varBase};`,
			`\t--ht-color-box-header-icon: ${theme.varIcon};`,
			`\t--ht-color-box-header-on: ${theme.varOn};`,
			'}',
			`#menu { background-color: ${theme.menuBg} !important; }`,
			`#menu, #menu a { color: ${theme.menuColor} !important; }`,
			'#menu a:hover {',
			`\tcolor: ${theme.menuColor} !important;`,
			`\tbackground-color: ${theme.menuBg} !important;`,
			'}',
			`.boxHead, .header-icon { background-color: ${theme.headerBg} !important; }`,
			`.boxHead, .header-icon, .header-right a { color: ${theme.headerColor} !important; }`,
			// some pages set their own colour on box titles: use the colour of the header,
			// club boxes in the left menu have their own; popup links keep theirs
			'.boxHead h2, .boxHead h2 :is(a, span):not(.ft-popup-list *) ' +
				'{ color: inherit !important; }',
		].join('\n');
	},

	/**
	 * Build the CSS of the forum post headers in the box header colours.
	 * @param  {object} theme validated theme
	 * @return {string}
	 */
	buildPostHeaderCss: function(theme) {
		// text colour set in the style attribute, e.g. custom user colours of StaffMarker
		const OWN_COLOR = '[style^="color:" i], [style*=";color:" i], [style*=" color:" i]';

		return [
			`.cfHeader { background-color: ${theme.headerBg} !important; }`,
			// popup links and staff markers have their own background and colours
			`.cfHeader, .cfHeader a:not(.ft-popup-list a):not(.ft-staff-style):not(${OWN_COLOR}) ` +
				`{ color: ${theme.headerColor} !important; }`,
			// a white and a black ring keep staff markers visible on any header colour
			'.cfHeader a.ft-staff-style ' +
				'{ box-shadow: 0 0 0 1px #fff, 0 0 0 2px #000; margin: 0 2px; }',
		].join('\n');
	},

	/**
	 * Normalize a colour for comparison.
	 * @param  {string} color
	 * @return {string}
	 */
	normalize: function(color) {
		return String(color).replace(/\s+/g, '').toLowerCase();
	},
};
