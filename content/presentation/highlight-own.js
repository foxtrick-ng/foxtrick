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
 */

Foxtrick.modules.HighlightOwn = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['series', 'youthSeries', 'youthOldSeries', 'youthFixtures', 'ladders', 'trials'],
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
	],

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		for (let rule of module.RULES) {
			if (!Foxtrick.isPage(doc, rule.pages))
				continue;

			let containers = [...doc.querySelectorAll(rule.selector)];
			if (rule.type == 'matches')
				module.highlightYouthMatches(doc, containers);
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

			if (isYouth)
				module.saveYouthTeamName(ownLinks[0].textContent.trim());

			if (rule.wholeRow) {
				if (doTeam)
					ownLinks.forEach(a => module.mark(a.closest('tr'), module.ROW_CLASS));

				continue;
			}

			if (doTeam)
				ownLinks.forEach(a => module.mark(a, module.NAME_CLASS));

			if (doPlayers) {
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
	 * Youth fixtures contain neither team IDs nor links to teams,
	 * so rely on the name seen in a youth league table.
	 *
	 * @param {document}  doc
	 * @param {Element[]} containers
	 */
	highlightYouthMatches: function(doc, containers) {
		const module = this;
		if (!Foxtrick.Prefs.isModuleOptionEnabled(module, 'Matches'))
			return;

		Foxtrick.storage.get(module.getYouthNameKey()).then((name) => {
			if (!name)
				return;

			for (let container of containers) {
				for (let link of container.querySelectorAll('a[href*="/Matches/Match.aspx"]'))
					module.markMatchLink(doc, link, name);
			}
		}).catch(Foxtrick.catch(module));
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

		// already processed or not a plain 'home - away' link
		if (link.childElementCount)
			return;

		let teams = link.textContent.split(SEPARATOR);
		let ownIdx = teams.findIndex(t => t.trim() === ownName);
		if (teams.length != 2 || ownIdx == -1)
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

	/** @return {string} */
	getYouthNameKey: function() {
		return 'youthTeamName.' + Foxtrick.util.id.getOwnTeamId();
	},

	/** @param {string} name */
	saveYouthTeamName: function(name) {
		if (!name)
			return;

		Foxtrick.storage.set(this.getYouthNameKey(), name).catch(Foxtrick.catch(this));
	},
};
