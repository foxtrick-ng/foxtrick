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
 * @prop {'team'|'youthTeam'|'manager'|'scorers'|'teamStats'|'matches'|'latestMatches'|'cards'|
 *        'squad'} type
 * @prop {RegExp} [section] Stats Hub section the rule is limited to
 * @prop {string} [row] selector of the parent to highlight instead of just the name
 * @prop {boolean} [players] highlight player names next to own team
 */

Foxtrick.modules.HighlightOwn = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: [
		'series', 'youthSeries', 'youthOldSeries', 'youthFixtures',
		'ladders', 'trials',
		'teamRankings', 'history', 'tacticsRoom', 'arena', 'fans', 'matchesArchive', 'transfer',
		'country', 'cupOverview', 'cup', 'hattrickMasters', 'regionOverview',
		'election', 'electionHistory',
		'search', 'federationMembers',
		'transferSearchResult', 'playerDetails', 'ntPlayers', 'ntProspects',
		'match', 'matchesLatest', 'matchesHistory',
		'statsHub',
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
		{
			// tables and top 5 cards; card leader is not in a row: already highlighted by HT
			pages: ['statsHub'],
			section: /^(world|community)_/i,
			selector: '#mainBody ht-stats-details table, #mainBody .card.best5',
			type: 'team',
			row: 'tr, .card-content-row',
		},
		{
			pages: ['statsHub'],
			section: /^community_forums_mostStalked$/i,
			selector: '#mainBody ht-stats-details table',
			type: 'manager',
			row: 'tr',
		},
		{
			// national team matches, bookmarked players: no team in these tables
			pages: ['statsHub'],
			section: /^(world_players_caps|community_bookmarks_players)$/i,
			selector: '#mainBody ht-stats-details table',
			type: 'squad',
			row: 'tr',
		},
		{
			pages: ['statsHub'],
			section: /^(senior|youth)_team_bestMatches$/i,
			selector: '#mainBody ht-stats-details table',
			type: 'matches',
		},
	],

	/**
	 * Own player IDs, one squad per page: null while not available,
	 * requested only once
	 *
	 * @type {WeakMap<document, Set<number>|null>}
	 */
	SQUADS: new WeakMap(),

	/**
	 * Own youth team name: storage is read only once per page
	 *
	 * @type {WeakMap<document, Promise<string>>}
	 */
	YOUTH_NAMES: new WeakMap(),

	/**
	 * State of marked elements before and after marking
	 *
	 * @type {WeakMap<Element, { featured: boolean, before: string, after: string }>}
	 */
	MARKED: new WeakMap(),

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		if (Foxtrick.isPage(doc, ['youthSeries', 'youthOldSeries', 'arena']))
			module.getYouthTeamName(doc).catch(Foxtrick.catch(module));

		const section = module.getHubSection(doc);
		let rules = module.RULES.filter(rule => Foxtrick.isPage(doc, rule.pages) &&
			(!rule.section || rule.section.test(section)));

		if (Foxtrick.isPage(doc, 'statsHub')) {
			if (rules.some(rule => rule.type == 'squad'))
				module.loadSquad(doc);

			module.unmarkStaleRows(doc, rules);
		}

		for (let rule of rules) {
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
	 * @param  {document} doc
	 * @return {string}   empty outside Stats Hub
	 */
	getHubSection: function(doc) {
		if (!Foxtrick.isPage(doc, 'statsHub'))
			return '';

		return Foxtrick.getUrlParam(doc.location.href, 'section') || '';
	},

	/**
	 * Stats Hub (Angular) may re-use rows for other data on sort, filter
	 * and section change
	 *
	 * @param {document}           doc
	 * @param {HighlightOwnRule[]} rules rules for the current section
	 */
	unmarkStaleRows: function(doc, rules) {
		const module = this;
		let tests = rules.filter(rule => rule.row)
			.map(rule => module.getLinkTest(doc, rule.type))
			.filter(test => test);

		for (let row of doc.querySelectorAll(`#mainBody .${module.ROW_CLASS}`)) {
			/** @type {HTMLAnchorElement[]} */
			let links = [...row.querySelectorAll('a[href]')];
			if (!links.some(a => tests.some(test => test(a))))
				module.unmark(row, module.ROW_CLASS);
		}
	},

	/**
	 * Request own squad and highlight again when it's available
	 *
	 * @param {document} doc
	 */
	loadSquad: function(doc) {
		const module = this;
		const teamId = Foxtrick.util.id.getOwnTeamId();
		if (!teamId || module.SQUADS.has(doc) ||
		    !Foxtrick.Prefs.isModuleOptionEnabled(module, 'Players'))
			return;

		module.SQUADS.set(doc, null);

		/** @type {CHPPParams} */
		let args = [
			['file', 'players'],
			['version', '2.8'],
			['teamId', teamId],
		];
		Foxtrick.util.api.retrieve(doc, args, { cache: 'default' }, (xml, errorText) => {
			if (!xml || errorText) {
				Foxtrick.log(errorText);
				return;
			}

			let players = [...xml.getElementsByTagName('Player')];
			module.SQUADS.set(doc, new Set(players.map(p => xml.num('PlayerID', p))));
			module.run(doc);
		});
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
		const { getOwnTeamId, getTeamIdFromUrl, getUserIdFromUrl } = Foxtrick.util.id;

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

			return a => module.PLAYER_RE.test(a.href) &&
				a.textContent.trim().endsWith(`(${teamName})`);
		}

		if (type == 'squad') {
			let squad = module.SQUADS.get(doc);
			if (!squad)
				return null;

			return a => module.PLAYER_RE.test(a.href) &&
				squad.has(Number(Foxtrick.getUrlParam(a.href, 'playerId')));
		}

		let teamRe = type == 'youthTeam' ? module.YOUTH_TEAM_RE : module.TEAM_RE;
		let ownId = type == 'youthTeam' ? module.getYouthTeamId(doc) : getOwnTeamId();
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
		const OPTIONS = { manager: 'Manager', scorers: 'Players', squad: 'Players' };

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

		let isYouth = Foxtrick.isPage(doc, ['youthFixtures', 'youthMatchesArchive']) ||
			/^youth_/i.test(module.getHubSection(doc));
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
		// Stats Hub uses regular spaces
		const SEPARATOR = link.textContent.includes('\u00a0-\u00a0') ? '\u00a0-\u00a0' : ' - ';
		const MAX_LENGTH = 19; // youth archive cuts longer names
		const names = [ownName];
		if (Foxtrick.isPage(doc, 'youthMatchesArchive'))
			names.push(ownName.slice(0, MAX_LENGTH).trim());

		// already processed or not a plain 'home - away' link
		if (link.childElementCount)
			return;

		// team names may contain the separator, too: try all ways to split
		let parts = link.textContent.split(SEPARATOR);
		let splits = parts.slice(1).map((_, i) => [
			parts.slice(0, i + 1).join(SEPARATOR),
			parts.slice(i + 1).join(SEPARATOR),
		]);

		/** @type {string[]} */
		let teams;
		let ownIdx = -1;
		for (let name of names) {
			teams = splits.find(pair => pair.filter(t => t.trim() === name).length == 1);
			if (teams) {
				ownIdx = teams.findIndex(t => t.trim() === name);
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
	 * @param {HTMLElement} el
	 * @param {string}      className
	 */
	mark: function(el, className) {
		// change() runs repeatedly: don't stack feature highlight titles
		if (!el || Foxtrick.hasClass(el, className))
			return;

		let featured = Foxtrick.hasClass(el, 'ft-dummy');
		let before = el.title;
		Foxtrick.makeFeaturedElement(el, this);
		Foxtrick.addClass(el, className);
		this.MARKED.set(el, { featured, before, after: el.title });
	},

	/**
	 * Undo mark(), including the feature highlight
	 *
	 * @param {HTMLElement} el
	 * @param {string}      className
	 */
	unmark: function(el, className) {
		Foxtrick.removeClass(el, className);

		let state = this.MARKED.get(el);
		// title changed by someone else: leave it alone
		if (!state || el.title !== state.after)
			return;

		this.MARKED.delete(el);
		if (!state.featured)
			Foxtrick.removeClass(el, 'ft-dummy');

		if (state.before)
			el.title = state.before;
		else
			el.removeAttribute('title');
	},

	/**
	 * Own youth team ID is unknown to Core when the left menu belongs to another club:
	 * HT header menu always links to our team
	 *
	 * @param  {document} doc
	 * @return {?number}
	 */
	getYouthTeamId: function(doc) {
		return Foxtrick.util.id.getOwnYouthTeamId() ||
			Foxtrick.util.id.findYouthTeamId(doc.getElementById('menu'));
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
		const youthId = module.getYouthTeamId(doc);

		/** @type {HTMLAnchorElement[]} */
		let links = [...doc.querySelectorAll('.boxHead a[href], #mainBody a[href]')];
		let ownLink = links.find(a => youthId && module.YOUTH_TEAM_RE.test(a.href) &&
		                         Foxtrick.util.id.getTeamIdFromUrl(a.href) === youthId &&
		                         a.textContent.trim());

		if (!module.YOUTH_NAMES.has(doc))
			module.YOUTH_NAMES.set(doc, Foxtrick.storage.get(key));

		let savedName = await module.YOUTH_NAMES.get(doc);
		if (!ownLink)
			return savedName;

		let name = ownLink.textContent.trim();
		if (name !== savedName) {
			module.YOUTH_NAMES.set(doc, Promise.resolve(name));
			await Foxtrick.storage.set(key, name);
		}

		return name;
	},
};
