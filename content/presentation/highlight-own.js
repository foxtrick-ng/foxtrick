/**
 * highlight-own.js
 * Highlight own team, own matches and own players on various pages
 * @author LA-maczek
 */

'use strict';

/**
 * @typedef HighlightOwnRule
 * @prop {string[]} pages
 * @prop {string} selector containers to search
 * @prop {'team'|'youthTeam'|'teamStats'|'matches'} type
 * @prop {boolean} [wholeRow] highlight the table row, not just the name
 * @prop {boolean} [players] highlight player names next to own team
 */

Foxtrick.modules.HighlightOwn = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: [
		'series', 'youthSeries', 'youthOldSeries', 'youthFixtures',
		'ladders', 'trials',
		'teamRankings', 'history', 'tacticsRoom', 'arena', 'fans', 'matchesArchive', 'transfer',
	],
	OPTIONS: ['Team', 'Matches', 'Players'],
	CSS: Foxtrick.InternalPath + 'resources/css/highlight-own.css',

	ROW_CLASS: 'ft-highlight-own-row',
	NAME_CLASS: 'ft-highlight-own-name',

	TEAM_RE: /\/Club\/(Default\.aspx)?\?/i,
	YOUTH_TEAM_RE: /\/Club\/Youth\/(Default\.aspx)?\?/i,
	PLAYER_RE: /\/Club\/Players\/Player\.aspx\?/i,

	/** @type {HighlightOwnRule[]} */
	RULES: [
		{
			pages: ['series'],
			selector: '#mainBody table.league-table',
			type: 'team',
			wholeRow: true,
		},
		{
			// players on transfer list (SeriesTransfers) and latest events
			pages: ['series'],
			selector: '#ft-series-transfers-result tbody tr, #mainBody [id$="_repLLUEvents"] tr',
			type: 'team',
			players: true,
		},
		{
			pages: ['series'],
			selector: '#sidebar .sidebarBox tr',
			type: 'teamStats',
		},
		{
			pages: ['youthSeries', 'youthOldSeries'],
			selector: '#mainBody table.indent',
			type: 'youthTeam',
			wholeRow: true,
		},
		{
			pages: ['youthFixtures'],
			selector: '#mainBody table',
			type: 'matches',
		},
		{
			pages: ['ladders'],
			selector: '#mainBody table.indent, #sidebar table.indent',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['trials'],
			selector: '#sidebar .trials-leaderboard-table',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['teamRankings'],
			selector: '#tblTeamRankStartDateCompare',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['history'],
			selector: '#mainBody .feedItem table',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['tacticsRoom'],
			selector: '#mainBody .teamanalyzer-matches table',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['arena'],
			selector: '#mainBody .arenaInfo table',
			type: 'team',
			wholeRow: true,
		},
		{
			pages: ['arena'],
			selector: '#mainBody .arenaInfo table',
			type: 'youthTeam',
			wholeRow: true,
		},
		{
			pages: ['fans'],
			selector: '#mainBody .byline',
			type: 'team',
		},
		{
			pages: ['fans', 'matchesArchive'],
			selector: '#mainBody table',
			type: 'matches',
		},
		{
			// highest bid, bid history and owner in the player card
			pages: ['transfer'],
			selector: '#mainBody .club-transfer-table',
			type: 'team',
		},
	],

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		if (Foxtrick.isPage(doc, ['youthSeries', 'youthOldSeries', 'arena']))
			module.getYouthTeamName(doc).catch(Foxtrick.catch(module));

		for (let rule of module.RULES) {
			if (!Foxtrick.isPage(doc, rule.pages))
				continue;

			let containers = [...doc.querySelectorAll(rule.selector)];
			if (rule.type == 'matches')
				module.highlightMatches(doc, containers).catch(Foxtrick.catch(module));
			else if (rule.type == 'teamStats')
				module.highlightTeamStats(containers);
			else
				module.highlightTeam(containers, rule);
		}
	},

	/** @param {document} doc */
	change: function(doc) {
		this.run(doc);
	},

	/**
	 * @param {Element[]}        containers
	 * @param {HighlightOwnRule} rule
	 */
	highlightTeam: function(containers, rule) {
		const module = this;
		const isYouth = rule.type == 'youthTeam';
		const teamRe = isYouth ? module.YOUTH_TEAM_RE : module.TEAM_RE;
		const ownId = isYouth ?
			Foxtrick.util.id.getOwnYouthTeamId() :
			Foxtrick.util.id.getOwnTeamId();

		if (!ownId)
			return;

		const doTeam = Foxtrick.Prefs.isModuleOptionEnabled(module, 'Team');
		const doPlayers = Foxtrick.Prefs.isModuleOptionEnabled(module, 'Players');

		for (let container of containers) {
			/** @type {HTMLAnchorElement[]} */
			let links = [...container.querySelectorAll('a[href]')];
			let ownLinks = links.filter(a => teamRe.test(a.href) &&
			                            Foxtrick.util.id.getTeamIdFromUrl(a.href) === ownId);
			if (!ownLinks.length)
				continue;

			if (rule.wholeRow) {
				if (doTeam)
					ownLinks.forEach(a => module.mark(a.closest('tr'), module.ROW_CLASS));

				continue;
			}

			if (doTeam)
				ownLinks.forEach(a => module.mark(a, module.NAME_CLASS));

			if (rule.players && doPlayers) {
				links.filter(a => module.PLAYER_RE.test(a.href))
					.forEach(a => module.mark(a, module.NAME_CLASS));
			}
		}
	},

	/**
	 * Team names are plain text in sidebar boxes: use the ID in other links of the row
	 * and fall back to the name.
	 *
	 * @param {Element[]} rows
	 */
	highlightTeamStats: function(rows) {
		const module = this;
		const ownId = Foxtrick.util.id.getOwnTeamId();
		const ownName = Foxtrick.modules.Core.TEAM.teamName;
		if (!ownId || !Foxtrick.Prefs.isModuleOptionEnabled(module, 'Team'))
			return;

		for (let row of rows) {
			let hasOwnId = [...row.querySelectorAll('a[href]')]
				.some(a => Foxtrick.util.id.getTeamIdFromUrl(a.href) === ownId);
			let hasOwnName = !!ownName && [...row.querySelectorAll('td')]
				.some(td => !td.childElementCount && td.textContent.trim() === ownName);

			if (hasOwnId || hasOwnName)
				module.mark(row, module.ROW_CLASS);
		}
	},

	/**
	 * Match lists contain no team IDs, only names
	 *
	 * @param {document}  doc
	 * @param {Element[]} containers
	 */
	highlightMatches: async function(doc, containers) {
		const module = this;
		if (!Foxtrick.Prefs.isModuleOptionEnabled(module, 'Matches'))
			return;

		let isYouth = Foxtrick.isPage(doc, ['youthFixtures', 'youthMatchesArchive']);
		let name = isYouth ?
			await module.getYouthTeamName(doc) :
			Foxtrick.modules.Core.TEAM.teamName;

		if (!name)
			return;

		for (let container of containers) {
			for (let link of container.querySelectorAll('a[href*="/Matches/Match.aspx"]'))
				module.markMatchLink(doc, link, name);
		}
	},

	/**
	 * Wrap own team name in a match link
	 *
	 * @param {document} doc
	 * @param {Element}  link
	 * @param {string}   ownName
	 */
	markMatchLink: function(doc, link, ownName) {
		const SEPARATOR = '\u00a0-\u00a0';
		const MAX_LENGTH = 19; // youth archive cuts longer names
		const names = [ownName, ownName.slice(0, MAX_LENGTH).trim()];

		// already processed or not a plain 'home - away' link
		if (link.childElementCount)
			return;

		let teams = link.textContent.split(SEPARATOR);
		if (teams.length != 2)
			return;

		let ownIdx = -1;
		for (let name of names) {
			let matching = teams.filter(t => t.trim() === name);
			if (matching.length == 1) {
				ownIdx = teams.indexOf(matching[0]);
				break;
			}
		}
		if (ownIdx == -1)
			return;

		let own = Foxtrick.createFeaturedElement(doc, this, 'span');
		Foxtrick.addClass(own, this.NAME_CLASS);
		own.textContent = teams[ownIdx];

		link.textContent = '';
		if (ownIdx == 0)
			link.append(own, SEPARATOR + teams[1]);
		else
			link.append(teams[0] + SEPARATOR, own);
	},

	/**
	 * @param {Element} el
	 * @param {string}  className
	 */
	mark: function(el, className) {
		// change() runs repeatedly: don't stack feature highlight titles
		if (!el || Foxtrick.hasClass(el, className))
			return;

		Foxtrick.makeFeaturedElement(el, this);
		Foxtrick.addClass(el, className);
	},

	/**
	 * Get own youth team name from a link to the team, if there is one on this page.
	 * Remember it for pages without such links, e.g. youth fixtures.
	 *
	 * @param  {document}        doc
	 * @return {Promise<string>}
	 */
	getYouthTeamName: async function(doc) {
		const module = this;
		const key = 'youthTeamName.' + Foxtrick.util.id.getOwnTeamId();
		const youthId = Foxtrick.util.id.getOwnYouthTeamId();

		/** @type {HTMLAnchorElement[]} */
		let links = [...doc.querySelectorAll('.boxHead a[href], #mainBody a[href]')];
		let ownLink = links.find(a => youthId && module.YOUTH_TEAM_RE.test(a.href) &&
		                         Foxtrick.util.id.getTeamIdFromUrl(a.href) === youthId &&
		                         a.textContent.trim());

		let savedName = await Foxtrick.storage.get(key);
		if (!ownLink)
			return savedName;

		let name = ownLink.textContent.trim();
		if (name !== savedName)
			await Foxtrick.storage.set(key, name);

		return name;
	},
};
