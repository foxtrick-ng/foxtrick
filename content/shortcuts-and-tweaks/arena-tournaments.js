/**
 * arena-tournaments.js
 * Enhancements for ArenaHub tournament pages
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules.ArenaTournaments = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['tournamentsFixtures'],
	OPTIONS: ['AddLineupShortcut'],
	CSS: Foxtrick.InternalPath + 'resources/css/arena-tournaments.css',

	/** @param {document} doc */
	run: function(doc) {
		if (Foxtrick.Prefs.isModuleOptionEnabled(this, 'AddLineupShortcut'))
			this.addLineupShortcuts(doc);
	},

	/**
	 * Add a match order link to own team's upcoming matches in tournament fixtures.
	 *
	 * HT shows this link on the team's Matches page only.
	 *
	 * @param {document} doc
	 */
	addLineupShortcuts: function(doc) {
		const module = this;

		let mainBody = doc.getElementById('mainBody');
		if (!mainBody)
			return;

		let ownTeamId = Foxtrick.util.id.getOwnTeamId();
		if (!ownTeamId)
			return;

		// own team name from the group table, lookahead ignores longer IDs
		let ownTeamRe = new RegExp(`/Club/\\?TeamID=${ownTeamId}(?!\\d)`, 'i');
		let ownTeamLink = Foxtrick.nth(function(a) {
			return ownTeamRe.test(a.getAttribute('href') || '');
		}, mainBody.querySelectorAll('table a'));
		if (!ownTeamLink)
			return; // own team does not play in this group

		let ownTeamName = Foxtrick.strToRe(ownTeamLink.textContent.trim());
		if (!ownTeamName)
			return;

		// match link text is 'Home - Away', separated by nbsp-dash-nbsp
		let ownMatchRe = new RegExp(`^${ownTeamName}\\s+-\\s|\\s-\\s+${ownTeamName}$`);

		let title = Foxtrick.L10n.getString('match.lineup');

		/** @type {Map<HTMLTableElement, number>} HT Live column index per table */
		let liveColumns = new Map();

		let rows = mainBody.querySelectorAll('table tr');
		for (let row of Foxtrick.toArray(rows)) {
			if (row.querySelector('.ft-arena-tournaments-lineup'))
				continue; // already added

			let matchLink = row.querySelector('a[href*="/Club/Matches/Match.aspx"i]');
			if (!matchLink || !ownMatchRe.test(matchLink.textContent.trim()))
				continue;

			// only upcoming matches can be added to HT Live
			let liveLink = row.querySelector('a[href*="/Club/Matches/Live.aspx"i]' +
				'[href*="actionType=addMatch"i]');
			if (!liveLink)
				continue;

			let cell = liveLink.closest('td');
			if (!cell)
				continue;

			let matchId = Foxtrick.util.id.getMatchIdFromUrl(matchLink.href);
			let sourceSystem = Foxtrick.getUrlParam(matchLink.href, 'SourceSystem');
			if (!matchId || !sourceSystem)
				continue;

			let link = Foxtrick.createFeaturedElement(doc, module, 'a');
			Foxtrick.addClass(link, 'ft-arena-tournaments-lineup');
			link.href = '/Club/Matches/MatchOrder/?MatchID=' + matchId +
				'&SourceSystem=' + sourceSystem + '&teamId=' + ownTeamId +
				'&backToMatchPage=true';

			// same icon as on HT Matches page
			let img = doc.createElement('img');
			img.src = '/Img/Svgs/matches/match-orders.svg?v=1';
			img.className = 'matchOrderWrite svg-icon';
			img.alt = img.title = title;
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
};
