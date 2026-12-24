/**
 * supporterstats-enhancements.js
 * Mark current squad players in Stats Hub
 * @author convincedd, LA-maczek
 */

'use strict';

Foxtrick.modules['SupporterStatsEnhancements'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['statsHub'],

	MARKER_CLASS: 'ft-current-squad',

	// last name of the card leader (HT class): a block, mark it from the inside
	LEADER_NAME_CLASS: 'card-main-stat-value',

	/**
	 * Squads by team type and ID (senior and youth IDs may overlap), one map per page.
	 * null means that the squad is not available (yet), it's requested only once
	 *
	 * @type {WeakMap<document, Map<string, Set<number>|null>>}
	 */
	SQUADS: new WeakMap(),

	/** @param {document} doc */
	run: function(doc) {
		this.markPlayers(doc);
	},

	/**
	 * Stats Hub (Angular): content is re-rendered on sort, filter and section change
	 *
	 * @param {document} doc
	 */
	change: function(doc) {
		this.markPlayers(doc);
	},

	/**
	 * mark current squad players and remove outdated marks
	 *
	 * @param {document} doc
	 */
	markPlayers: function(doc) {
		const module = this;

		/** @type {Set<Element>} */
		let targets = new Set();
		for (let { teamId, isYouth, players } of module.getTeamPlayers(doc)) {
			let squad = module.getSquad(doc, teamId, isYouth);
			if (!squad)
				continue;

			for (let [el, playerId] of players) {
				if (squad.has(playerId))
					targets.add(el);
			}
		}

		let markers = Foxtrick.toArray(doc.querySelectorAll(`#mainBody .${module.MARKER_CLASS}`));
		for (let marker of markers) {
			// keep valid marks: each DOM change triggers another change()
			if (!targets.delete(marker.previousElementSibling || marker.parentElement))
				marker.remove();
		}

		for (let el of targets) {
			let marker = doc.createElement('span');
			marker.className = module.MARKER_CLASS;
			marker.textContent = '\u00a0*';
			marker.title = Foxtrick.L10n.getString('CurrentSquad');
			Foxtrick.makeFeaturedElement(marker, module);

			if (Foxtrick.hasClass(el, module.LEADER_NAME_CLASS))
				el.appendChild(marker);
			else
				el.parentNode.insertBefore(marker, el.nextSibling);
		}
	},

	/**
	 * get displayed players grouped by team
	 *
	 * @param  {document} doc
	 * @return {{ teamId: number, isYouth: boolean, players: Map<Element, number> }[]}
	 */
	getTeamPlayers: function(doc) {
		const module = this;

		let section = Foxtrick.getUrlParam(doc.location.href, 'section');
		let [_, type] = /^(senior|youth)_players_/i.exec(section || '') || [];
		if (!type)
			return [];

		let isYouth = type.toLowerCase() === 'youth';
		// own youth team ID may be unknown here: HT header menu always links to it
		let ownTeamId = isYouth ?
			Foxtrick.util.id.getOwnYouthTeamId() ||
				Foxtrick.util.id.findYouthTeamId(doc.getElementById('menu')) :
			Foxtrick.util.id.getOwnTeamId();
		if (!ownTeamId)
			return [];

		// overview: own team only
		let cards = doc.querySelectorAll('#mainBody .player-card');
		if (cards.length)
			return [{ teamId: ownTeamId, isYouth, players: module.getPlayers(cards) }];

		let teamIds = [ownTeamId];
		let rivalId = Number(Foxtrick.getUrlParam(doc.location.href, 'comparisonTeamId'));
		if (rivalId)
			teamIds.push(rivalId);

		// one table per team, own team first; tables have no team ID:
		// skip if they can't be matched, e. g. while loading
		let tables = Foxtrick.toArray(doc.querySelectorAll('#mainBody ht-stats-details table'));
		if (tables.length !== teamIds.length)
			return [];

		return tables.map((table, i) => ({
			teamId: teamIds[i],
			isYouth,
			players: module.getPlayers(table.querySelectorAll('td.col-playerName')),
		}));
	},

	/**
	 * map player elements to player IDs
	 *
	 * @param  {Iterable<Element>}    containers
	 * @return {Map<Element, number>}
	 */
	getPlayers: function(containers) {
		const module = this;

		/** @type {Map<Element, number>} */
		let players = new Map();
		for (let container of containers) {
			/** @type {NodeListOf<HTMLAnchorElement>} */
			let links = container.querySelectorAll('a[href*="playerId=" i]');
			for (let link of links) {
				// skip image links
				if (!link.textContent.trim())
					continue;

				// web component: its content is managed by HT, mark it from the outside
				let component = link.closest('hattrick-player');
				let id = component && component.getAttribute('player-id') ||
					Foxtrick.getUrlParam(link.href, 'playerId') ||
					Foxtrick.getUrlParam(link.href, 'youthPlayerId');

				let leaderName = link.querySelector(`.${module.LEADER_NAME_CLASS}`);
				players.set(component || leaderName || link, Number(id));
			}
		}
		return players;
	},

	/**
	 * get player IDs of the current squad;
	 * returns null and marks players later if they are not available yet
	 *
	 * @param  {document}         doc
	 * @param  {number}           teamId
	 * @param  {boolean}          isYouth
	 * @return {Set<number>|null}
	 */
	getSquad: function(doc, teamId, isYouth) {
		const module = this;

		let squads = module.SQUADS.get(doc);
		if (!squads) {
			squads = new Map();
			module.SQUADS.set(doc, squads);
		}

		let key = `${isYouth ? 'youth' : 'senior'}:${teamId}`;
		if (squads.has(key))
			return squads.get(key);

		squads.set(key, null);

		/** @type {CHPPParams} */
		let args = isYouth ? [
			['file', 'youthplayerlist'],
			['version', '1.4'],
			['actionType', 'list'],
			['youthTeamId', teamId],
		] : [
			['file', 'players'],
			['version', '2.8'],
			['teamId', teamId],
		];
		Foxtrick.util.api.retrieve(doc, args, { cache: 'default' }, (xml, errorText) => {
			if (!xml || errorText) {
				Foxtrick.log(errorText);
				return;
			}

			let tag = isYouth ? 'YouthPlayer' : 'Player';
			let playerNodes = Foxtrick.toArray(xml.getElementsByTagName(tag));
			squads.set(key, new Set(playerNodes.map(p => xml.num(`${tag}ID`, p))));
			module.markPlayers(doc);
		});

		return null;
	},
};
