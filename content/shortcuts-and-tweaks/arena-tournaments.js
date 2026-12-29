/**
 * arena-tournaments.js
 * Enhancements for ArenaHub tournament pages
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules.ArenaTournaments = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['tournamentsFixtures', 'matchOrder', 'matchOrderNew'],
	OPTIONS: ['AddLineupShortcut'],
	CSS: Foxtrick.InternalPath + 'resources/css/arena-tournaments.css',

	/** @param {document} doc */
	run: function(doc) {
		if (!Foxtrick.Prefs.isModuleOptionEnabled(this, 'AddLineupShortcut'))
			return;

		if (Foxtrick.isPage(doc, 'tournamentsFixtures'))
			this.addLineupShortcuts(doc);
		else if (Foxtrick.isPage(doc, ['matchOrder', 'matchOrderNew'])) {
			if (Foxtrick.Pages.All.isLegacy(doc))
				this.fixLegacyDoneUrl(doc);
			else
				this.fixBackLink(doc);
		}
	},

	/**
	 * Get fixtures path if match order was opened from tournament fixtures.
	 *
	 * Only the lineup shortcut leads from fixtures to match order.
	 *
	 * @param  {document} doc
	 * @return {string}       path with query or empty string
	 */
	getFixturesPath: function(doc) {
		let path;
		try {
			let ref = new URL(doc.referrer);
			path = ref.pathname + ref.search;
		}
		catch (e) {
			return ''; // no referrer
		}

		return Foxtrick.isPageHref(path, Foxtrick.htPages.tournamentsFixtures) ? path : '';
	},

	/**
	 * Add a match order link to own team's upcoming matches in tournament fixtures.
	 *
	 * HT shows this link on the team's Matches page only.
	 * Upcoming matches and lineup status are taken from CHPP matches.
	 *
	 * @param {document} doc
	 */
	addLineupShortcuts: function(doc) {
		const module = this;
		const DAYS_AHEAD = 365;

		let mainBody = doc.getElementById('mainBody');
		if (!mainBody)
			return;

		let ownTeamId = Foxtrick.util.id.getOwnTeamId();
		let tournamentId = parseInt(Foxtrick.getUrlParam(doc.URL, 'tournamentId'), 10);
		if (!ownTeamId || !tournamentId)
			return;

		// skip CHPP if own team does not play in this group, lookahead ignores longer IDs
		let ownTeamRe = new RegExp(`/Club/\\?TeamID=${ownTeamId}(?!\\d)`, 'i');
		let isOwnGroup = Foxtrick.any(function(a) {
			return ownTeamRe.test(a.getAttribute('href') || '');
		}, mainBody.querySelectorAll('table a'));
		if (!isOwnGroup)
			return;

		// CHPP returns only the next 28 days by default, tournaments last longer;
		// date without time keeps the cache key stable
		let lastDate = Foxtrick.util.time.addDaysToDate(new Date(), DAYS_AHEAD);
		let lastMatchDate =
			Foxtrick.util.time.buildDate(lastDate, { format: 'YYYY-mm-dd', showTime: false });

		/** @type {CHPPParams} */
		let args = [
			['file', 'matches'],
			['version', '3.1'],
			['teamId', ownTeamId],
			// tournament matches are HTO matches, excluded by default
			['includeHTO', 'true'],
			['LastMatchDate', lastMatchDate],
		];
		let argStr = JSON.stringify(args);

		Foxtrick.util.api.retrieve(doc, args, { cache: 'default' }, (xml, errorText) => {
			if (!xml || errorText) {
				Foxtrick.log(errorText);
				return;
			}

			/** @type {Map<number, boolean>} upcoming match ID -> orders given */
			let upcoming = new Map();
			for (let match of Foxtrick.toArray(xml.getElementsByTagName('Match'))) {
				let sourceSystem = xml.text('SourceSystem', match) || '';
				if (sourceSystem.toLowerCase() !== 'htointegrated' ||
				    xml.num('MatchContextId', match) !== tournamentId ||
				    xml.text('Status', match) !== 'UPCOMING')
					continue;

				upcoming.set(xml.num('MatchID', match), xml.bool('OrdersGiven', match));
			}

			if (upcoming.size)
				module.addLinks(doc, upcoming, ownTeamId, argStr);
		});
	},

	/**
	 * @param {document}             doc
	 * @param {Map<number, boolean>} upcoming upcoming match ID -> orders given
	 * @param {number}               ownTeamId
	 * @param {string}               argStr    CHPP args of the matches request
	 */
	addLinks: function(doc, upcoming, ownTeamId, argStr) {
		const module = this;

		let mainBody = doc.getElementById('mainBody');
		if (!mainBody)
			return;

		// same tooltips as on HT Matches page
		let titleWrite = Foxtrick.L10n.getString('ArenaTournaments.lineup');
		let titleSet = Foxtrick.L10n.getString('ArenaTournaments.ordersSubmitted');

		// orders may change on the match order page: refresh lineup status on next visit
		let expireCache = () => Foxtrick.util.api.setCacheLifetime(argStr, 0);

		/** @type {Map<HTMLTableElement, number>} HT Live column index per table */
		let liveColumns = new Map();

		let rows = mainBody.querySelectorAll('table tr');
		for (let row of Foxtrick.toArray(rows)) {
			if (row.querySelector('.ft-arena-tournaments-lineup'))
				continue; // already added

			let matchLink = row.querySelector('a[href*="/Club/Matches/Match.aspx"i]');
			if (!matchLink)
				continue;

			let matchId = Foxtrick.util.id.getMatchIdFromUrl(matchLink.href);
			let sourceSystem = Foxtrick.getUrlParam(matchLink.href, 'SourceSystem');
			if (!upcoming.has(matchId) || !sourceSystem)
				continue;

			let liveLink = row.querySelector('a[href*="/Club/Matches/Live.aspx"i]');
			let cell = liveLink && liveLink.closest('td');
			if (!cell)
				continue;

			let link = Foxtrick.createFeaturedElement(doc, module, 'a');
			Foxtrick.addClass(link, 'ft-arena-tournaments-lineup');
			link.href = '/Club/Matches/MatchOrder/?MatchID=' + matchId +
				'&SourceSystem=' + sourceSystem + '&teamId=' + ownTeamId +
				'&backToMatchPage=true';
			Foxtrick.listen(link, 'click', expireCache);
			Foxtrick.listen(link, 'auxclick', expireCache); // middle click

			// same icons as on HT Matches page
			let ordersGiven = upcoming.get(matchId);
			let img = doc.createElement('img');
			img.src = ordersGiven ?
				'/Img/Svgs/matches/match-orders-sent.svg?v=1' :
				'/Img/Svgs/matches/match-orders.svg?v=1';
			img.className = (ordersGiven ? 'matchOrderSet' : 'matchOrderWrite') + ' svg-icon';
			img.alt = img.title = ordersGiven ? titleSet : titleWrite;
			link.appendChild(img);

			// spacing is set in CSS: drop HT whitespace after the HT Live link
			let last;
			while ((last = cell.lastChild) && last.nodeType === Foxtrick.NodeTypes.TEXT_NODE &&
			       !last.textContent.trim())
				last.remove();

			cell.appendChild(link);

			let table = cell.closest('table');
			if (table)
				liveColumns.set(table, cell.cellIndex);
		}

		// HT centers the HT Live column: align it to the start in all match rows,
		// so that HT Live icons stay aligned in rows without the shortcut
		for (let [table, idx] of liveColumns) {
			for (let row of Foxtrick.toArray(table.rows)) {
				let liveCell = row.cells[idx];
				if (!liveCell || !row.querySelector('a[href*="/Club/Matches/Match.aspx"i]') ||
				    Foxtrick.hasClass(liveCell, 'ft-arena-tournaments-live'))
					continue;

				Foxtrick.addClass(liveCell, 'ft-arena-tournaments-live');
				Foxtrick.makeFeaturedElement(liveCell, module);
			}
		}
	},

	/**
	 * New match order view opened from tournament fixtures: HT's link shown after saving
	 * leads to the team's Matches page, point it back to the fixtures.
	 *
	 * @param {document} doc
	 */
	fixBackLink: function(doc) {
		const module = this;

		let back = module.getFixturesPath(doc);
		if (!back)
			return;

		let ngApp = doc.querySelector('ng-app');
		if (!ngApp)
			return;

		// HT renders the link after saving, maybe again after each save
		const LINK_Q = '.mo-validator-continue a[href*="/Club/Matches/?"i]';
		let update = () => {
			let links = ngApp.querySelectorAll(LINK_Q);
			for (let link of Foxtrick.toArray(links)) {
				if (Foxtrick.hasClass(link, 'ft-arena-tournaments-back'))
					continue;

				link.href = back;
				Foxtrick.addClass(link, 'ft-arena-tournaments-back');
				Foxtrick.makeFeaturedElement(link, module);
			}
		};

		update();
		Foxtrick.onChange(ngApp, update, { childList: true, subtree: true });
	},

	/**
	 * Legacy match order view opened from tournament fixtures: HT redirects
	 * to the team's Matches page after saving, redirect back to the fixtures.
	 *
	 * HT uses ht.orders.doneURL which is available to page scripts only.
	 *
	 * @param {document} doc
	 */
	fixLegacyDoneUrl: function(doc) {
		// user wants to stay on the match order page after saving
		if (Foxtrick.Prefs.isModuleEnabled('MatchOrderInterface') &&
		    Foxtrick.Prefs.isModuleOptionEnabled('MatchOrderInterface', 'StayOnPage'))
			return;

		let back = this.getFixturesPath(doc);
		if (!back)
			return;

		doc.documentElement.dataset.ftArenaTournamentsBack = back;
		Foxtrick.util.inject.jsLink(doc, Foxtrick.InternalPath +
			'resources/js/ArenaTournamentsLegacyInjected.js');
	},
};
