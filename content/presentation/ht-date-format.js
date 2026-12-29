/**
 * ht-date-format.js
 * displays week and season next to date
 * @author spambot, ryanli, LA-MJ
 */

'use strict';

Foxtrick.modules.HTDateFormat = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	OUTSIDE_MAINBODY: true,
	PAGES: ['all'],
	NICE: 20, // after anthing that adds dates
	OPTIONS: ['LocalSeason', 'FirstDayOfWeekOffset'],
	OPTION_EDITS: true,
	OPTION_EDITS_DISABLED_LIST: [true, false],

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		// set up function for separating date and week/season,
		/** @param {Node} node */
		var separate = function(node) {
			node.appendChild(doc.createTextNode(' '));
		};

		/** @param {HTMLElement} node */
		var modifyDate = function(node) {
			if (Foxtrick.hasClass(node, 'ft-date') ||
			    Foxtrick.hasClass(node, 'matchdate') && !Foxtrick.isPage(doc, 'playerStats'))
				return;

			var date;
			if (node.dataset.userDate) {
				// attribute data-user-date set by LocalTime, while inner
				// text is not user date but local date
				date = new Date();
				date.setTime(Number(node.dataset.userDate));
			}
			else {
				date = Foxtrick.util.time.getDateFromText(node.textContent);
			}

			if (date) {
				let { week, season } = module.getWeekSeason(date);

				Foxtrick.addClass(node, 'ft-date');
				separate(node);
				let wsDate = Foxtrick.createFeaturedElement(doc, module, 'span');
				wsDate.textContent = `(${week}/${season})`;
				node.appendChild(wsDate);
			}
		};

		var now = Foxtrick.util.time.getDate(doc);
		if (!now) {
			Foxtrick.log('User time missing');
			return;
		}

		module.updateHeader(doc, now);

		var mainBody = doc.getElementById('mainBody');
		if (!mainBody)
			return;

		/** @type {PAGE[]} */
		var pages = [
			'transfersTeam', 'transfersPlayer', 'transfer',
			'transferCompare', 'match', 'matches', 'matchesCup', 'matchesArchive',
			'teamPageAny', 'achievements', 'playerEvents',
			'teamEvents', 'history', 'arena', 'country', 'hallOfFame',
			'statsMatchesHeadToHead', 'seriesHistory', 'seriesHistoryNew', 'playerStats',
		];

		// don't show on where not needed and cluttering
		if (!Foxtrick.isPage(doc, pages))
			return;

		/** @type {NodeListOf<HTMLElement>} */
		var dates = mainBody.querySelectorAll('.date');
		Foxtrick.map(modifyDate, dates);
	},

	/**
	 * Apply FirstDayOfWeekOffset to the week and season in the page header.
	 *
	 * The season stays global there, regardless of the LocalSeason option.
	 *
	 * @param {document} doc
	 * @param {Date}     now user time
	 */
	updateHeader: function(doc, now) {
		const module = this;

		let online = doc.getElementById('online');
		if (!online)
			return;

		let { week, season } = module.getWeekSeason(now);
		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'LocalSeason'))
			season += Foxtrick.util.time.getSeasonOffset();

		let { season: htSeason } = Foxtrick.util.time.gregorianToHT(now);

		let text = online.textContent.trim().replace(/\d+$/, String(week));
		if (season !== htSeason)
			text = text.replace(new RegExp(`\\b${htSeason}\\b(?=\\D+\\d+$)`), String(season));

		if (text !== online.textContent.trim())
			online.textContent = text;
	},

	/**
	 * Convert a date into HT week and season for display,
	 * respecting the FirstDayOfWeekOffset and LocalSeason options
	 *
	 * @param  {Date} date
	 * @return {{season: number, week: number}}
	 */
	getWeekSeason: function(date) {
		const module = this;

		let weekOffset = 0;
		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'FirstDayOfWeekOffset')) {
			let weekOffsetText =
				Foxtrick.Prefs.getString(`module.${module.MODULE_NAME}.FirstDayOfWeekOffset_text`);
			weekOffset = parseInt(weekOffsetText, 10) || 0;
		}
		let useLocal = Foxtrick.Prefs.isModuleOptionEnabled(module, 'LocalSeason');

		return Foxtrick.util.time.gregorianToHT(date, weekOffset, useLocal);
	},

	/** @param {document} doc */
	change: function(doc) {
		this.run(doc);
	},
};
