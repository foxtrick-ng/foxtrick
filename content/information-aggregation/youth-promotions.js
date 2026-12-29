/**
 * youth-promotions.js
 * Lists youth players that can be promoted now or in the coming days
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules.YouthPromotions = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['youthPlayers'],

	/**
	 * Upper limits of the upcoming groups, in days
	 * @type {number[]}
	 */
	LIMITS: [7, 14],

	/**
	 * Split players by days left until promotion, soonest first.
	 *
	 * The first group contains players that can be promoted already,
	 * the others match LIMITS. Each player belongs to one group at most.
	 *
	 * @param  {Player[]}   players
	 * @return {Player[][]}
	 */
	groupPlayers: function(players) {
		const limits = [0, ...this.LIMITS];
		/** @type {Player[][]} */
		const groups = limits.map(() => []);

		const known = players.filter(p => Number.isFinite(p.canBePromotedIn));
		known.sort((a, b) => a.canBePromotedIn - b.canBePromotedIn);

		for (let player of known) {
			let idx = limits.findIndex(limit => player.canBePromotedIn <= limit);
			if (idx !== -1)
				groups[idx].push(player);
		}

		return groups;
	},

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		// canBePromotedIn is available in XML only
		// the request is shared with TeamStats and SkillTable
		Foxtrick.Pages.Players.getPlayerList(doc, (playerList) => {
			if (!playerList || !playerList.length)
				return;

			Foxtrick.preventChange(doc, () => module.addBox(doc, playerList))();
		});
	},

	/**
	 * @param {document} doc
	 * @param {Player[]} playerList
	 */
	addBox: function(doc, playerList) {
		const module = this;

		// displayed below the PlayerBirthday box (10)
		const BOX_PRECEDENCE = 11;

		const [ready, ...upcoming] = module.groupPlayers(playerList);
		if (!ready.length && upcoming.every(group => !group.length))
			return;

		const today = Foxtrick.util.time.getHTDate(doc);
		Foxtrick.util.time.setMidnight(today);

		/**
		 * @param  {Player} player
		 * @return {Node}
		 */
		const getAge = player => doc.createTextNode(player.ageText || '');

		/**
		 * @param  {Player} player
		 * @return {Node}
		 */
		const getPromotionDate = (player) => {
			let htDate = Foxtrick.util.time.addDaysToDate(today, player.canBePromotedIn);
			// promotion is possible from midnight HT time, show it in user time
			let date = Foxtrick.util.time.toUser(doc, htDate);
			let span = doc.createElement('span');
			span.textContent = Foxtrick.util.time.buildDate(date, { showTime: false });
			span.title = Foxtrick.util.time.buildWeekdayDate(date);
			return span;
		};

		const container = Foxtrick.createFeaturedElement(doc, module, 'div');

		/**
		 * @param {string}                 header
		 * @param {Player[]}               players
		 * @param {function(Player): Node} getInfo
		 */
		const addGroup = (header, players, getInfo) => {
			if (!players.length)
				return;

			let caption = doc.createElement('h5');
			caption.textContent = header;
			container.appendChild(caption);

			let list = doc.createElement('ul');
			for (let player of players) {
				let item = doc.createElement('li');
				let link = Foxtrick.cloneElement(player.nameLink, true);
				// XML links open in a new tab by default
				link.removeAttribute('target');
				item.appendChild(link);
				item.appendChild(doc.createTextNode(' '));
				item.appendChild(getInfo(player));
				list.appendChild(item);
			}
			container.appendChild(list);
		};

		addGroup(Foxtrick.L10n.getString('YouthPromotions.ready'), ready, getAge);

		const upcomingHeader = Foxtrick.L10n.getString('YouthPromotions.withinDays');
		for (let [i, players] of upcoming.entries()) {
			let header = upcomingHeader.replace('%1', String(module.LIMITS[i]));
			addGroup(header, players, getPromotionDate);
		}

		const title = Foxtrick.L10n.getString('YouthPromotions.boxheader');
		Foxtrick.addBoxToSidebar(doc, title, container, BOX_PRECEDENCE);
	},
};
