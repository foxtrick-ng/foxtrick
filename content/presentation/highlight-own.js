/**
 * highlight-own.js
 * Highlight own team, matches, alias and players on various pages
 * @author LA-maczek
 */

'use strict';

/**
 * @typedef HighlightOwnRule
 * @prop {string[]} pages
 * @prop {string} selector containers to search
 * @prop {'team'|'youthTeam'|'manager'|'scorers'|'teamStats'|'matches'|'latestMatches'|'cards'} type
 * @prop {string} [row] selector of the parent to highlight instead of just the name
 * @prop {boolean} [players] highlight player names next to own team
 */

Foxtrick.modules.HighlightOwn = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: [
		'series', 'youthSeries', 'youthOldSeries', 'youthFixtures',
		'ladders', 'trials',
		'supporterWeekTrophy', 'tournaments', 'tournamentsFixtures',
		'teamRankings', 'history', 'tacticsRoom', 'arena', 'fans', 'matchesArchive', 'transfer',
		'country', 'cupOverview', 'cup', 'hattrickMasters', 'regionOverview',
		'election', 'electionHistory',
		'search', 'federationMembers',
		'transferSearchResult', 'playerDetails', 'ntPlayers', 'ntProspects',
		'match', 'matchesLatest', 'matchesHistory',
	],
	OPTIONS: ['Team', 'Matches', 'Manager', 'Players'],
	CSS: Foxtrick.InternalPath + 'resources/css/highlight-own.css',

	ROW_CLASS: 'ft-highlight-own-row',
	NAME_CLASS: 'ft-highlight-own-name',
	CARD_CLASS: 'ft-highlight-own-card',

	TEAM_RE: /\/Club\/(Default\.aspx)?\?/i,
	YOUTH_TEAM_RE: /\/Club\/Youth\/(Default\.aspx)?\?/i,
	MANAGER_RE: /\/Club\/Manager\/(Default\.aspx)?\?/i,
	CANDIDATE_RE: /\/World\/Elections\/.*[?&]leagueOfficeCandidateId=/i,
	PLAYER_RE: /\/Club\/Players\/Player\.aspx\?/i,

	/** @type {HighlightOwnRule[]} */
	RULES: [
		{
			// league table and promotion/demotion tables
			pages: ['series'],
			selector: '#mainBody table.league-table, #mainBody table.shared-promotion-table',
			type: 'team',
			row: 'tr',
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
			row: 'tr',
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
			row: 'tr',
		},
		{
			pages: ['trials'],
			selector: '#sidebar .trials-leaderboard-table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['supporterWeekTrophy'],
			selector: '#mainBody [id$="_upRankingList"] table',
			type: 'team',
			row: 'tr',
		},
		{
			// most hat-tricks (table), local heroes and previous winners (lists)
			pages: ['supporterWeekTrophy'],
			selector: '#sidebar .sidebarBox table, #sidebar .sidebarBox ul',
			type: 'team',
			row: 'tr, li',
		},
		{
			pages: ['supporterWeekTrophy', 'tournaments'],
			selector: '#sidebar [id$="_updTopScorers"] table',
			type: 'scorers',
			row: 'tr',
		},
		{
			pages: ['tournamentsFixtures'],
			selector: '#mainBody [id$="_repFixtures"] table',
			type: 'matches',
		},
		{
			pages: ['teamRankings'],
			selector: '#tblTeamRankStartDateCompare',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['history'],
			selector: '#mainBody .feedItem table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['tacticsRoom'],
			selector: '#mainBody .teamanalyzer-matches table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['arena'],
			selector: '#mainBody .arenaInfo table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['arena'],
			selector: '#mainBody .arenaInfo table',
			type: 'youthTeam',
			row: 'tr',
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
		{
			// current champions
			pages: ['country', 'cupOverview'],
			selector: '#mainBody .leagueWinners',
			type: 'team',
			row: 'p',
		},
		{
			// box and popup
			pages: ['country'],
			selector: '#sidebar tr[id*="_ucTopAchievers_"]',
			type: 'manager',
			row: 'tr',
		},
		{
			pages: ['hattrickMasters', 'regionOverview'],
			selector: '#mainBody table.indent',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['cup'],
			selector: '#sidebar .sidebarBox table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['cup'],
			selector: '#sidebar [id$="_updTopScorers"] table',
			type: 'scorers',
			row: 'tr',
		},
		{
			pages: ['election'],
			selector: '#mainBody .candidateCard table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['election'],
			selector: '#mainBody .previousCandidates',
			type: 'manager',
			row: 'tr',
		},
		{
			pages: ['electionHistory'],
			selector: '#mainBody table.indent',
			type: 'manager',
			row: 'tr',
		},
		{
			// clubs and players
			pages: ['search'],
			selector: '#mainBody .rgMasterTable',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['search'],
			selector: '#mainBody .rgMasterTable',
			type: 'manager',
			row: 'tr',
		},
		{
			// detailed list
			pages: ['federationMembers'],
			selector: '#mainBody table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['federationMembers'],
			selector: '#mainBody table',
			type: 'manager',
			row: 'tr',
		},
		{
			// highest bid
			pages: ['transferSearchResult'],
			selector: '#mainBody [id$="_updFastBid"]',
			type: 'team',
		},
		{
			// highest bid and bid history
			pages: ['playerDetails'],
			selector: '#mainBody [id$="_updBid"]',
			type: 'team',
		},
		{
			pages: ['ntPlayers', 'ntProspects'],
			selector: '#mainBody .teamphoto-player',
			type: 'cards',
		},
		{
			pages: ['match'],
			selector: '#mainBody .leagueTable table',
			type: 'team',
			row: 'tr',
		},
		{
			// overview and best players
			pages: ['matchesHistory'],
			selector: '#mainBody [id$="_repMatchStats"] table, #mainBody [id$="_repPlayers"] table',
			type: 'team',
			row: 'tr',
		},
		{
			pages: ['matchesHistory'],
			selector: '#mainBody [id$="_repMatches"] table',
			type: 'matches',
		},
		{
			// one column per team
			pages: ['matchesLatest'],
			selector: '#mainBody .relative > .float_left, #mainBody .relative > .float_right',
			type: 'latestMatches',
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
			else if (rule.type == 'latestMatches')
				module.highlightLatestMatches(doc, containers);
			else if (rule.type == 'teamStats')
				module.highlightTeamStats(containers);
			else if (rule.type == 'cards')
				module.highlightCards(doc, containers);
			else
				module.highlightLinks(doc, containers, rule);
		}
	},

	/** @param {document} doc */
	change: function(doc) {
		this.run(doc);
	},

	/**
	 * Get a function testing whether a link belongs to us
	 *
	 * @param  {document} doc
	 * @param  {HighlightOwnRule['type']} type
	 * @return {?function(HTMLAnchorElement):boolean} null if we cannot be identified
	 */
	getLinkTest: function(doc, type) {
		const module = this;
		const { getOwnTeamId, getOwnYouthTeamId, getTeamIdFromUrl, getUserIdFromUrl } =
			Foxtrick.util.id;

		if (type == 'manager') {
			let userId = Number(Foxtrick.Pages.All.getUserId(doc));
			let userName = Foxtrick.Pages.All.getUserName(doc);
			if (!userId)
				return null;

			// links to election candidates have no user ID
			return a => module.MANAGER_RE.test(a.href) && getUserIdFromUrl(a.href) === userId ||
				module.CANDIDATE_RE.test(a.href) && !!userName && a.textContent.trim() === userName;
		}

		if (type == 'scorers') {
			// links have player IDs only: 'Player Name (Team Name)'
			let teamName = Foxtrick.modules.Core.TEAM.teamName;
			if (!teamName)
				return null;

			// HT may cut long names in the text but not in the title
			return a => module.PLAYER_RE.test(a.href) &&
				[a.textContent, a.title].some(t => t.trim().endsWith(`(${teamName})`));
		}

		let teamRe = type == 'youthTeam' ? module.YOUTH_TEAM_RE : module.TEAM_RE;
		let ownId = type == 'youthTeam' ? getOwnYouthTeamId() : getOwnTeamId();
		if (!ownId)
			return null;

		return a => teamRe.test(a.href) && getTeamIdFromUrl(a.href) === ownId;
	},

	/**
	 * @param {document}         doc
	 * @param {Element[]}        containers
	 * @param {HighlightOwnRule} rule
	 */
	highlightLinks: function(doc, containers, rule) {
		const module = this;
		const OPTIONS = { manager: 'Manager', scorers: 'Players' };

		let isOwn = module.getLinkTest(doc, rule.type);
		if (!isOwn)
			return;

		const isEnabled = Foxtrick.Prefs.isModuleOptionEnabled(module, OPTIONS[rule.type] || 'Team');
		const doPlayers = Foxtrick.Prefs.isModuleOptionEnabled(module, 'Players');

		for (let container of containers) {
			/** @type {HTMLAnchorElement[]} */
			let links = [...container.querySelectorAll('a[href]')];
			let ownLinks = links.filter(isOwn);
			if (!ownLinks.length)
				continue;

			if (isEnabled) {
				for (let link of ownLinks) {
					if (rule.row)
						module.mark(link.closest(rule.row), module.ROW_CLASS);
					else
						module.mark(link, module.NAME_CLASS);
				}
			}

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
	 * Highlight cards of players owned by us and the same players in sidebar lists,
	 * which don't show the owner.
	 *
	 * @param {document}  doc
	 * @param {Element[]} cards
	 */
	highlightCards: function(doc, cards) {
		const module = this;
		let isOwn = module.getLinkTest(doc, 'team');
		if (!isOwn || !Foxtrick.Prefs.isModuleOptionEnabled(module, 'Players'))
			return;

		/** @type {(a: HTMLAnchorElement) => boolean} */
		let isPlayer = a => module.PLAYER_RE.test(a.href);
		/** @type {(a: HTMLAnchorElement) => string} */
		let getId = a => Foxtrick.getUrlParam(a.href, 'playerId');

		/** @type {Set<string>} */
		let ownIds = new Set();
		for (let card of cards) {
			/** @type {HTMLAnchorElement[]} */
			let links = [...card.querySelectorAll('a[href]')];
			let owner = links.find(isOwn);
			if (!owner)
				continue;

			module.mark(card, module.CARD_CLASS);
			module.mark(owner, module.NAME_CLASS);
			for (let link of links.filter(isPlayer)) {
				module.mark(link, module.NAME_CLASS);
				ownIds.add(getId(link));
			}
		}

		/** @type {NodeListOf<HTMLAnchorElement>} */
		let listLinks = doc.querySelectorAll('#sidebar .sidebarBox tr a[href]');
		for (let link of listLinks) {
			if (isPlayer(link) && ownIds.has(getId(link)))
				module.mark(link.closest('tr'), module.ROW_CLASS);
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
	 * Highlight the team of each column in latest matches before our match,
	 * like HT does on the new match page.
	 *
	 * @param {document}  doc
	 * @param {Element[]} columns
	 */
	highlightLatestMatches: function(doc, columns) {
		const module = this;
		const ownId = Foxtrick.util.id.getOwnTeamId();
		const url = doc.location.href;
		if (!ownId || !Foxtrick.Prefs.isModuleOptionEnabled(module, 'Matches'))
			return;

		let isOwnMatch = ['HomeTeamID', 'AwayTeamID']
			.some(param => Number(Foxtrick.getUrlParam(url, param)) === ownId);
		if (!isOwnMatch || /[?&]SourceSystem=Youth/i.test(url))
			return;

		let [home, away] = [...doc.querySelectorAll('#mainBody .relative > table th')]
			.map(th => th.textContent.trim());

		for (let column of columns) {
			let name = Foxtrick.hasClass(column, 'float_left') ? home : away;
			if (!name)
				continue;

			for (let link of column.querySelectorAll('a[href*="/Matches/Match.aspx"]'))
				module.markMatchLink(doc, link, name);
		}
	},

	/**
	 * Wrap a team name in a match link
	 *
	 * @param {document} doc
	 * @param {Element}  link
	 * @param {string}   ownName
	 */
	markMatchLink: function(doc, link, ownName) {
		const SEPARATOR = '\u00a0-\u00a0';
		const MAX_LENGTH = 19; // youth archive cuts longer names
		const names = [ownName, ownName.slice(0, MAX_LENGTH).trim()];

		// already processed or not a 'home - away' link
		// two elements: teams wrapped by ShowLineupSet
		let wrappers = [...link.children];
		if (wrappers.length && wrappers.length != 2)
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

		if (wrappers.length) {
			if (wrappers[ownIdx].textContent === teams[ownIdx])
				this.mark(wrappers[ownIdx], this.NAME_CLASS);

			return;
		}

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
	 * @param  {document} doc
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
