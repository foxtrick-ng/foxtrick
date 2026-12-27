/**
* country-list.js
* displays country names in dropdown in different way
* @author spambot
*/

'use strict';

Foxtrick.modules.CountryList = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['all'],
	OPTIONS: [
		'SelectBoxes',
		['Flags', 'FlagSort'],
		'OwnCountryOnTop',
		'TeamPage', 'ManagerPage', 'HideFlagOntop',
	],
	RADIO_OPTIONS: ['NamesNative', 'NamesEnglish', 'NamesLocal'],
	CSS: Foxtrick.InternalPath + 'resources/css/CountyList.css',

	/** @param {document} doc */
	// eslint-disable-next-line complexity
	run: function(doc) {
		const module = this;
		var list = doc.getElementById('ft_countrylist');
		if (list !== null)
			return;

		var lgs = /** @type {HTMLSelectElement} */ (Foxtrick.getMBElement(doc, 'ddlLeagues'));

		var ddl = /** @type {HTMLSelectElement} */
			(Foxtrick.getMBElement(doc, 'ddlLeagues_ddlLeagues'));

		var ddlSide = /** @type {HTMLSelectElement} */
			(doc.getElementById('ctl00_ctl00_CPContent_CPSidebar_ucLeagues2_ddlLeagues'));

		var ddlDrop = /** @type {HTMLSelectElement} */
			(Foxtrick.getMBElement(doc, 'ucLeaguesDropdown_ddlLeagues'));

		var ddlBornIn = /** @type {HTMLSelectElement} */ (Foxtrick.getMBElement(doc, 'ddlBornIn'));

		var poolCountry = /** @type {HTMLSelectElement} */
			(Foxtrick.getMBElement(doc, 'ddlPoolSettingRequestLeague')); // country

		var poolCountries = /** @type {HTMLSelectElement} */
			(Foxtrick.getMBElement(doc, 'ddlPoolCountries'));

		var change = Foxtrick.Prefs.isModuleOptionEnabled(module, 'SelectBoxes');
		var ownOnTop = Foxtrick.Prefs.isModuleOptionEnabled(module, 'OwnCountryOnTop');

		/** @typedef {[HTMLSelectElement, number]|[HTMLSelectElement, number, number]} CListArg */
		/** @type {Partial<Record<PAGE, CListArg[]>>} */
		/* eslint-disable no-magic-numbers */
		var pageMap = {
			transferSearchForm: [[ddlBornIn, 1]],
			country: [[ddlDrop, 2]],
			htPress: [[ddlSide, 3]],
			statsTransfersBuyers: [[lgs, 3]],
			statsTeams: [[ddl, 2]],
			statsPlayers: [[ddl, 2]],
			statsRegions: [[ddl, 1]],
			statsNationalTeams: [[ddl, 2]],
			statsConfs: [[ddl, 3]],
			statsBookmarks: [[ddl, 3]],
			trainingStats: [[ddl, 1]],
			statsArena: [[ddlDrop, 3]],
			challenges: [[poolCountry, 2], [poolCountries, 0, 1]],
		};
		/* eslint-enable no-magic-numbers */

		for (let [page, defs] of Object.entries(pageMap)) {
			let p = /** @type {PAGE} */ (page);
			if (!Foxtrick.isPage(doc, p))
				continue;

			if (change) {
				for (let def of defs)
					// eslint-disable-next-line prefer-spread
					module._changelist.apply(module, def);
			}
			else {
				for (let def of defs) {
					let [s] = def;
					module._activate(s);
				}
			}

			if (ownOnTop) {
				for (let [s] of defs)
					module._hideDuplicate(s);

				// HT does not highlight the own country here
				if (p == 'transferSearchForm')
					module._moveOwnCountry(ddlBornIn);
			}

			break;
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'TeamPage')) {
			if (Foxtrick.isPage(doc, 'teamPage'))
				module._placeCountry(doc);
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'ManagerPage')) {
			if (Foxtrick.isPage(doc, 'managerPage'))
				module._placeCountry(doc);
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'Flags')) {
			if (Foxtrick.isPage(doc, 'flagCollection'))
				module._changeFlags(doc);
		}

	},

	/** @param {document} doc */
	_placeCountry: function(doc) {
		const module = this;

		let cntr = doc.getElementById('ft_cntr_fix');
		if (cntr)
			return;

		/** @type {HTMLAnchorElement} */
		let league = doc.querySelector('#mainBody .flag');
		if (!league)
			return;

		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'HideFlagOntop'))
			league.setAttribute('style', 'display:none');

		Foxtrick.log(league.href);
		let leagueId = Foxtrick.getUrlParam(league.href, 'leagueId');
		if (!leagueId)
			return;

		let newName = Foxtrick.L10n.getCountryName(parseInt(leagueId, 10));
		if (newName === 'New Moon')
			return;

		league.firstElementChild.setAttribute('title', newName);

		let byline = doc.querySelector('.byline');
		let a = Foxtrick.createFeaturedElement(doc, module, 'a');
		byline.insertBefore(a, byline.firstChild);
		a.id = 'ft_cntr_fix';
		a.href = league.href;
		a.textContent = newName;
		byline.insertBefore(doc.createTextNode(', '), a.nextSibling);
	},

	/**
	 * @param {HTMLSelectElement} selectbox
	 * @param {number} start
	 * @param {number} [skipLast]
	 */
	// eslint-disable-next-line complexity
	_changelist: function(selectbox, start, skipLast) {
		const module = this;
		if (!selectbox)
			return;

		var id = selectbox.id;
		var value = selectbox.value;
		var end = selectbox.options.length - (Number(skipLast) || 0);
		var allOptions = [...selectbox.options];

		// HT separates special leagues with a disabled option,
		// sort only the countries below it
		let separator = allOptions.slice(0, end).map(opt => opt.disabled).lastIndexOf(true);
		if (separator != -1)
			start = separator + 1;

		var options = allOptions.slice(start, end);

		// HT repeats the highlighted country right below the separator, keep it on top
		let sortStart = start;
		let [top] = options;
		if (separator != -1 && top && options.slice(1).some(opt => opt.value === top.value))
			sortStart++;

		Foxtrick.log('id:', id, 'start:', start, 'end:', end);
		Foxtrick.makeFeaturedElement(selectbox, module);
		selectbox.style.display = 'inline';

		for (let opt of options) {
			let leagueId;

			if (/[^t]league/i.test(id)) { // RequestLeague is actually country
				let lId = parseInt(opt.value, 10);
				if (Number.isNaN(lId) || lId < 1)
					continue;

				leagueId = lId;
			}
			else {
				let cId = parseInt(opt.value, 10);
				if (Number.isNaN(cId) || cId < 1)
					continue;

				leagueId = Foxtrick.XMLData.getLeagueIdByCountryId(cId);
			}

			if (!leagueId)
				continue;

			let newName = Foxtrick.L10n.getCountryName(leagueId);
			if (newName === 'New Moon')
				continue;

			opt.text = newName;
		}

		let sorted = options.slice(sortStart - start);

		/** @type {[string, string][]} */
		let pairs = sorted.map(opt => [opt.value || '-1', opt.text.trim() || '-1']);
		pairs.sort((a, b) => a[1].localeCompare(b[1], 'sv'));

		for (let [i, opt] of sorted.entries()) {
			let pair = pairs[i];
			let [val, text] = pair;

			opt.value = val;
			opt.text = text;

			if (val == value)
				selectbox.selectedIndex = i + sortStart;
		}
	},

	/**
	 * Show the country HT highlights below the separator only once, on top.
	 *
	 * @param {HTMLSelectElement} selectbox
	 */
	_hideDuplicate: function(selectbox) {
		if (!selectbox)
			return;

		let options = [...selectbox.options];
		let separator = options.map(opt => opt.disabled).lastIndexOf(true);
		if (separator == -1)
			return;

		let top = options[separator + 1];
		if (!top)
			return;

		let duplicates = options.slice(separator + 2).filter(opt => opt.value === top.value);
		if (!duplicates.length)
			return;

		for (let opt of duplicates)
			opt.hidden = true;

		if (selectbox.value === top.value)
			selectbox.selectedIndex = separator + 1;
	},

	/**
	 * Move the user's own country above all other countries,
	 * right below the static options (e.g. 'Any country').
	 *
	 * @param {HTMLSelectElement} selectbox select box with country IDs as values
	 */
	_moveOwnCountry: function(selectbox) {
		const module = this;
		if (!selectbox)
			return;

		let leagueId = Foxtrick.util.id.getOwnLeagueId();
		let countryId = Foxtrick.XMLData.getCountryIdByLeagueId(leagueId);
		if (!countryId)
			return;

		let options = [...selectbox.options];
		let first = options.find(opt => parseInt(opt.value, 10) > 0);
		let own = options.find(opt => parseInt(opt.value, 10) === countryId);
		if (!own || own === first)
			return;

		// moving a selected option resets the selection
		let { value } = selectbox;
		first.before(own);
		selectbox.value = value;

		Foxtrick.makeFeaturedElement(selectbox, module);
	},

	/** @param {document} doc */
	_changeFlags: function(doc) {
		const module = this;

		/** @type {NodeListOf<HTMLAnchorElement>} */
		var flags = doc.querySelectorAll('.flag');

		// due to idiotic site layout by HTs
		// we have to resort to hack-work to group flags and sort them

		/** @type {HTMLAnchorElement[][]} */
		var flagGroups = [];

		/** @type {HTMLAnchorElement[]} */
		var flagGroup = [];

		for (let flag of flags) {
			let leagueId = Foxtrick.getUrlParam(flag.href, 'leagueId');
			if (!leagueId)
				continue;

			let newName = Foxtrick.L10n.getCountryName(parseInt(leagueId, 10));
			if (newName === 'New Moon')
				continue;

			let img = flag.querySelector('img');
			img.alt = img.title = newName;

			if (flag.previousElementSibling.nodeName === 'P') {
				// new flag group
				flagGroups.push(flagGroup = []);
			}

			flagGroup.push(flag);
		}

		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'FlagSort')) {
			for (let group of flagGroups) {
				let insertBefore = group[0].previousSibling;

				group.sort((a, b) => {
					let imgA = a.querySelector('img');
					let imgB = b.querySelector('img');
					return imgA.alt.localeCompare(imgB.alt);
				});

				let interleaved = [];
				for (let i = 0; i < group.length; i++) {
					interleaved.push(group[i]);
					interleaved.push(group[i].nextSibling);
				}
				insertBefore.before(...interleaved);
			}
		}
	},

	/** @param {HTMLSelectElement} selectbox */
	_activate: function(selectbox) {
		if (!selectbox)
			return;

		selectbox.style.display = 'inline';
		Foxtrick.log('country select activated.\n');
	},
};
