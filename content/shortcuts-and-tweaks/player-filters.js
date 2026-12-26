/**
 * player-filters.js
 * Add a select box for filtering players
 * @author OBarros, spambot, convinced, ryanli
 */

'use strict';

Foxtrick.modules['PlayerFilters'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['allPlayers', 'youthPlayers'],

	FILTER_SELECT_ID: 'foxtrick-filter-select',

	/**
	 * Apply the selected filter again, e. g. after the skill table has been regenerated.
	 * Can be called from other modules.
	 *
	 * @param {document} doc
	 */
	reapply: function(doc) {
		/** @type {HTMLSelectElement} */
		let filterSelect = doc.querySelector(`#${this.FILTER_SELECT_ID}`);
		if (!filterSelect || filterSelect.getAttribute('scanned') !== 'true')
			return;

		// 'face' only affects the player list and would clone the faces again
		if (filterSelect.value == 'all' || filterSelect.value == 'face')
			return;

		filterSelect.dispatchEvent(new Event('change'));
	},

	/**
	 * @param {document} doc
	 */
	run: function(doc) {
		const module = this;

		if (doc.getElementById(this.FILTER_SELECT_ID))
			return;

		var sortSelect = Foxtrick.getMBElement(doc, 'ucSorting_ddlSortBy');
		if (Foxtrick.Pages.Players.isYouth(doc))
			sortSelect = Foxtrick.getMBElement(doc, 'ddlSortBy');

		if (!sortSelect)
			return;

		var insertBefore = sortSelect.nextSibling;

		var filterSelect = Foxtrick.createFeaturedElement(doc, this, 'select');
		filterSelect.id = this.FILTER_SELECT_ID;

		// this is used to clear filters, and we use this to select all
		// players
		var optionAll = doc.createElement('option');
		optionAll.value = 'all';
		optionAll.textContent = '-- ' + Foxtrick.L10n.getString('Filters.label') + ' --';
		// Don't overlap HT 'Show table' button
		if (!Foxtrick.Pages.All.isLegacy(doc))
			filterSelect.classList.add('sorting');
		filterSelect.appendChild(optionAll);

		var optionAdd = doc.createElement('option');
		optionAdd.value = 'addFilters';
		optionAdd.textContent = Foxtrick.L10n.getString('Filters.addFilterOptions');
		filterSelect.appendChild(optionAdd);

		var container = doc.createElement('div');
		container.className = 'ft-select-container';
		container.appendChild(sortSelect);
		container.appendChild(filterSelect);

		insertBefore.parentNode.insertBefore(container, insertBefore);

		var playerList = Foxtrick.modules.Core.getPlayerList();
		if (!playerList)
			return;

		/**
		 * player category by player ID, 0 = no category
		 * @type {Map<number, number>}
		 */
		var categories = new Map();

		/**
		 * categories unchecked by the user
		 * @type {Set<number>}
		 */
		var hiddenCategories = new Set();

		/**
		 * Add the category filter if any player has a category.
		 *
		 * Categories are available in CHPP only,
		 * the request is the same as in SkillTable and shares its session cache.
		 */
		var addCategoryFilter = function() {
			Foxtrick.Pages.Players.getPlayerList(doc, Foxtrick.preventChange(doc, (players) => {
				if (!players || !Foxtrick.Pages.Players.isPropertyInList(players, 'category'))
					return;

				for (let player of players)
					categories.set(player.id, player.category || 0);

				let categoriesDiv = Foxtrick.createFeaturedElement(doc, module, 'div');
				categoriesDiv.id = 'ft-filter-categories';
				categoriesDiv.className = 'hidden';

				// players without a category go last
				let order = id => id || Infinity;
				let ids = [...new Set(categories.values())].sort((a, b) => order(a) - order(b));
				for (let id of ids) {
					let label = doc.createElement('label');
					let check = doc.createElement('input');
					check.type = 'checkbox';
					check.checked = true;
					Foxtrick.listen(check, 'change', () => {
						if (check.checked)
							hiddenCategories.delete(id);
						else
							hiddenCategories.add(id);

						// eslint-disable-next-line no-use-before-define
						changeListener();
					});
					label.appendChild(check);

					let text = Foxtrick.L10n.getString('categories.none');
					if (id) {
						let category = Foxtrick.L10n.getCategoryById(id);
						text = category ? Foxtrick.L10n.getString('categories.' + category) : String(id);
					}
					label.appendChild(doc.createTextNode(text));
					categoriesDiv.appendChild(label);
				}
				container.appendChild(categoriesDiv);

				let option = doc.createElement('option');
				option.value = 'category';
				option.textContent = Foxtrick.L10n.getString('PlayerCategory');
				let optionAttr = filterSelect.querySelector('option[value="attribute-all"]');
				filterSelect.insertBefore(option, optionAttr);
			}));
		};

		var addFilters = function() {
			try {
				if (filterSelect.getAttribute('scanned') === 'true') {
					// we only scan the players for once and mark it as scanned
					return;
				}

				var filterSelectOptionsDiv = doc.createElement('div');
				filterSelectOptionsDiv.id = 'filterSelectOptionsDiv';
				filterSelectOptionsDiv.className = 'hidden';
				container.appendChild(filterSelectOptionsDiv);

				var filterSelectOptions = doc.createElement('select');
				filterSelectOptions.id = 'filterSelectOptions';
				filterSelectOptions.tabIndex = 3;

				var options = ['equal', 'notEqual', 'over', 'under'];
				Foxtrick.forEach(function(opt) {
					var option = doc.createElement('option');
					option.value = opt;
					option.textContent = Foxtrick.L10n.getString('Filters.' + opt);
					filterSelectOptions.appendChild(option);
				}, options);
				filterSelectOptionsDiv.appendChild(filterSelectOptions);

				var input = doc.createElement('input');
				input.id = 'filterSelectOptionsText';
				input.type = 'text';
				input.maxLength = 20;
				input.size = 5;
				input.tabIndex = 4;
				input.setAttribute('style', 'margin-eft:5px;margin-right:5px;');
				filterSelectOptionsDiv.appendChild(input);

				var btnOK = doc.createElement('input');
				btnOK.value = Foxtrick.L10n.getString('button.ok');
				btnOK.id = 'filterSelectOptionsOk';
				btnOK.type = 'button';
				// eslint-disable-next-line no-use-before-define
				Foxtrick.onClick(btnOK, changeListener);
				btnOK.tabIndex = 5;
				filterSelectOptionsDiv.appendChild(btnOK);

				// disable enter to submit HT form
				// redirect to FT button instead
				Foxtrick.listen(input, 'keypress', function(ev) {
					// eslint-disable-next-line no-invalid-this
					var doc = this.ownerDocument;
					// eslint-disable-next-line no-magic-numbers
					if (ev.keyCode == 13) {
						ev.preventDefault();
						doc.getElementById('filterSelectOptionsOk').click();
					}
				});

				// rename filter to all
				filterSelect.getElementsByTagName('option')[0].textContent =
					Foxtrick.L10n.getString('Filters.noFilter');

				// remove 'addFilterOptions'
				filterSelect.removeChild(filterSelect.getElementsByTagName('option')[1]);


				let mDates = playerList.map(p => p.lastMatchDate).filter(Boolean);
				var lastMatch = new Date(Math.max(0, ...mDates.map(d => d.valueOf())));

				var specialties = {};
				var specialtyCount = 0;

				var playerDivs = Foxtrick.Pages.Players.getPlayerNodes(doc);
				Foxtrick.forEach(function(div) {
					div.dataset.ftPlayerNode = 'true';
					var id = Foxtrick.Pages.Players.getPlayerId(div);
					var player = Foxtrick.Pages.Players.getPlayerFromListById(playerList, id);

					if (player.redCard || player.yellowCard)
						div.setAttribute('cards', 'true');

					if (player.transferListed)
						div.setAttribute('transfer-listed', 'true');
					else
						div.setAttribute('not-transfer-listed', 'true');

					if (player.injured)
						div.setAttribute('injured', 'true');

					if (player.specialty) {
						if (typeof specialties[player.specialty] === 'undefined')
							specialties[player.specialty] = specialtyCount++;

						var spec = Foxtrick.L10n.getEnglishSpecialty(player.specialty);
						div.setAttribute('specialty-' + spec, 'true');
					}
					if (Foxtrick.Pages.Players.isPropertyInList(playerList, 'lastMatchDate')) {
						if (lastMatch && player.lastMatchDate &&
						    lastMatch.getTime() === player.lastMatchDate.getTime())
							div.setAttribute('played-latest', 'true');
						else
							div.setAttribute('not-played-latest', 'true');
					}
					if (player.motherClubBonus)
						div.setAttribute('homegrown-player', 'true');
					else
						div.setAttribute('purchased-player', 'true');
				}, playerDivs);

				/**
				 * @typedef PlayerFilter
				 * @prop {string[]} props
				 * @prop {string} name
				 * @prop {string} [l10n]
				 * @prop {string} [title]
				 */

				/** @type {PlayerFilter[]} */
				var filters = [
					{ props: ['redCard', 'yellowCard'], name: 'cards', l10n: 'Cards' },
					{ props: ['injured', 'bruised'], name: 'injured', l10n: 'Injured' },
					{
						props: ['transferListed'],
						name: 'transfer-listed',
						l10n: 'TransferListed',
					},
					{
						props: ['transferListed'],
						name: 'not-transfer-listed',
						l10n: 'NotTransferListed',
					},
					{ props: ['lastMatch'], name: 'played-latest', l10n: 'PlayedLatest' },
					{ props: ['lastMatch'], name: 'not-played-latest', l10n: 'NotPlayedLatest' },
				];

				if (Foxtrick.Pages.Players.isRegular(doc)) {
					filters.push({
						props: ['motherClubBonus'],
						name: 'homegrown-player',
						l10n: 'HomeGrownPlayers',
					});
					filters.push({
						props: ['motherClubBonus'],
						name: 'purchased-player',
						l10n: 'PurchasedPlayers',
					});
				}

				if (Foxtrick.Pages.Players.isOldies(doc) && Foxtrick.util.api.authorized()) {
					filters.push({
						props: ['id'], name: 'active', l10n: 'ActivePlayers',
					});
				}

				for (var specialty in specialties) {
					var spec = Foxtrick.L10n.getEnglishSpecialty(specialty);
					filters.push({
						props: ['specialty'], name: 'specialty-' + spec, title: specialty,
					});
				}

				var faceCards = doc.querySelectorAll('.faceCard, .faceCardNoBottomInfo');
				if (faceCards.length > 0) {
					filters.push({
						props: ['id'], name: 'face', l10n: 'Pictures',
					});
				}

				Foxtrick.forEach(function(filter) {
					var active = Foxtrick.any(function(prop) {
						return Foxtrick.Pages.Players.isPropertyInList(playerList, prop);
					}, filter.props);

					if (!active)
						return;

					var option = doc.createElement('option');
					option.value = filter.name;
					if (filter.l10n)
						option.textContent = Foxtrick.L10n.getString('TeamStats.' + filter.l10n);
					else
						option.textContent = filter.title;

					filterSelect.appendChild(option);
				}, filters);

				// adding attribute filters (senior pages)
				var attributeOptions = [
					{ name: 'TSI', property: 'tsi', pages: ['allPlayers'] },
					{ name: 'Age', property: 'ageYears', pages: ['allPlayers', 'youthPlayers'] },
					{ name: 'Leadership', property: 'leadership', pages: ['allPlayers'] },
					{ name: 'Experience', property: 'experience', pages: ['allPlayers'] },
					{ name: 'Form', property: 'form', pages: ['allPlayers'] },
					{ name: 'Stamina', property: 'stamina', pages: ['allPlayers'] },
					{ name: 'Loyalty', property: 'loyalty', pages: ['players', 'oldPlayers'] },
					{ name: 'Keeper', property: 'keeper', pages: ['ownPlayers'] },
					{ name: 'Defending', property: 'defending', pages: ['ownPlayers'] },
					{ name: 'Playmaking', property: 'playmaking', pages: ['ownPlayers'] },
					{ name: 'Winger', property: 'winger', pages: ['ownPlayers'] },
					{ name: 'Passing', property: 'passing', pages: ['ownPlayers'] },
					{ name: 'Scoring', property: 'scoring', pages: ['ownPlayers'] },
					{ name: 'Set_pieces', property: 'setPieces', pages: ['ownPlayers'] },

					// { name: 'HTMS_Ability', property: 'htmsAbility', pages: ['players'] },
					// { name: 'HTMS_Potential', property: 'htmsPotential' , pages: ['players'] },
					// { name: 'Agreeability', property: 'agreeability', pages: ['players'] },
					// { name: 'Aggressiveness', property: 'aggressiveness', pages: ['players'] },
					// { name: 'Honesty', property: 'honesty', pages: ['players'] },

					{
						name: 'Last_stars',
						property: 'lastRating',
						pages: ['players', 'youthPlayers'],
					},
				];

				var optionAttr = doc.createElement('option');
				optionAttr.value = 'attribute-all';
				var attrL10n = Foxtrick.L10n.getString('Filters.Attributes');
				optionAttr.textContent = '---' + attrL10n + '---';
				filterSelect.appendChild(optionAttr);

				Foxtrick.forEach(function(opt) {
					if (!Foxtrick.isPage(doc, opt.pages))
						return;

					var option = doc.createElement('option');
					option.value = 'attribute-' + opt.property;
					option.textContent = Foxtrick.L10n.getString(opt.name);
					filterSelect.appendChild(option);
				}, attributeOptions);

				filterSelect.setAttribute('scanned', 'true');

				let isOwnSenior = Foxtrick.Pages.Players.isOwn(doc) &&
					Foxtrick.Pages.Players.isRegular(doc);
				if (isOwnSenior || Foxtrick.Pages.Players.isOwnYouth(doc))
					addCategoryFilter();
			}
			catch (e) { Foxtrick.log('Player filter click:', e); }
		};

		var hasBotsMarked = false;
		var markBotPlayers = function() {
			var loading = Foxtrick.util.note.createLoading(doc);
			doc.querySelector('#mainBody p').appendChild(loading);

			/** @type {CHPPParams[]} */
			var batchArgs = [];
			Foxtrick.forEach(function(n) {
				batchArgs.push([
					['file', 'teamdetails'],
					['teamId', n.currentClubId],
				]);
			}, playerList);

			/** @type {CHPPOpts} */
			let opts = { cache: 'session' };
			Foxtrick.util.api.batchRetrieve(doc, batchArgs, opts, (xmls, errors) => {
				if (xmls) {
					/** @type {NodeListOf<HTMLTableElement>} */
					var skillTables = doc.querySelectorAll('.ft_skilltable');
					Foxtrick.forEach(function(xml, i) {
						var errorText = errors[i];
						if (!xml || errorText) {
							Foxtrick.log('No XML in batchRetrieve', batchArgs[i], errorText);
							return;
						}
						var teamId = xml.num('TeamID');
						var isBot = xml.bool('IsBot');

						if (!isBot) {
							// update playerInfo
							Foxtrick.forEach(function(div) {
								// TODO test
								var thisTeamId = Foxtrick.util.id.findTeamId(div);
								if (thisTeamId == teamId)
									div.setAttribute('active', 'true');

							}, doc.getElementsByClassName('playerInfo'));

							// update skillTables
							Foxtrick.forEach(function(table) {
								var rows = Foxtrick.toArray(table.rows).slice(1); // skip header
								Foxtrick.forEach(function(row) {
									var thisTeamId = Foxtrick.util.id.findTeamId(row);
									if (teamId == thisTeamId)
										row.setAttribute('active', 'true');

								}, rows);
							}, skillTables);
						}
					}, xmls);
				}

				hasBotsMarked = true;
				if (loading)
					loading.parentNode.removeChild(loading);

				// eslint-disable-next-line no-use-before-define
				changeListener();
			});
		};

		/* eslint-disable complexity */
		var changeListener = function() {
			if (filterSelect.getAttribute('scanned') !== 'true') {
				addFilters();
				return;
			}

			var filter = filterSelect.value;
			if (filter == 'active' && !hasBotsMarked) {
				markBotPlayers();
				return; // continues after bots are marked
			}

			// invalidate again. might be new page next time
			hasBotsMarked = false; // FIXME

			var filterSelectOptionsDiv = doc.getElementById('filterSelectOptionsDiv');
			var attribute = '';
			var attributeFilter = filter.match(/attribute-(.+)/);
			if (attributeFilter) {
				Foxtrick.removeClass(filterSelectOptionsDiv, 'hidden');
				attribute = attributeFilter[1];
			}
			else {
				Foxtrick.addClass(filterSelectOptionsDiv, 'hidden');
			}

			let categoriesDiv = doc.getElementById('ft-filter-categories');
			if (categoriesDiv)
				categoriesDiv.classList.toggle('hidden', filter != 'category');

			var COMPARE = {
				over: function(a, b) {
					return a > b;
				},
				under: function(a, b) {
					return a < b;
				},
				equal: function(a, b) {
					return a == b;
				},
				notEqual: function(a, b) {
					return a != b;
				},
			};

			/** @type {HTMLInputElement} */
			var filterOptionsText = doc.querySelector('#filterSelectOptionsText');
			var compValue = filterOptionsText.value.trim();

			/** @type {HTMLSelectElement} */
			var filterOptions = doc.querySelector('#filterSelectOptions');
			var compType = filterOptions.value;
			var comp = COMPARE[compType];

			/**
			 * @param  {HTMLElement} elem
			 * @param  {Player} player
			 * @return {boolean}
			 */
			var isVisible = function(elem, player) {
				if (filter == 'category')
					return !!player && !hiddenCategories.has(categories.get(player.id) || 0);

				if (filter == 'all' || attribute == 'all')
					return true;

				// no value to compare with yet
				if (attribute && compValue === '')
					return true;

				if (elem.getAttribute(filter) === 'true')
					return true;

				if (attribute && player && typeof player[attribute] !== 'undefined')
					return comp(player[attribute], compValue);

				return false;
			};

			var body = doc.getElementById('mainBody');
			var pList = doc.querySelector('#mainBody > .playerList');
			if (!pList) {
				// presumably fog of war in NT
				return;
			}

			var backTopAnchor;
			if (Foxtrick.Pages.Players.isRegular(doc) ||
			    Foxtrick.Pages.Players.isYouth(doc)) {
				// If it's normal senior players list, there is an
				// a element in the bottom for navigating back to top,
				// and the cleaner should be inserted before it.
				let scrollLinks = [...pList.querySelectorAll('a[href^="javascript:scroll"]')];
				backTopAnchor = scrollLinks.pop();
			}

			let opts = { face: true, separator: true };
			let allElems = Foxtrick.Pages.Players.getPlayerNodes(doc, opts);

			// these are attached information divs
			var hideFace = ['playerInfo', 'borderSeparator', 'separator', 'youthnotes'];
			var hideOther = ['borderSeparator', 'separator', 'youthnotes'];

			// recording how many players are shown
			var count = 0;
			if (filter === 'face') {

				var faceCardCol = doc.querySelectorAll('.faceCard, .faceCardNoBottomInfo');
				if (faceCardCol.length) {
					count = faceCardCol.length;
					Foxtrick.map((elem) => {
						var hasHiddenCls = Foxtrick.any(function(cls) {
							return Foxtrick.hasClass(elem, cls);
						}, hideFace);

						if (hasHiddenCls || elem.dataset.ftPlayerNode) {
							Foxtrick.addClass(elem, 'hidden');
						}
						else if (Foxtrick.hasClass(elem, 'faceCard')) {
							Foxtrick.removeClass(elem, 'hidden');
							return elem;
						}
						else if (Foxtrick.hasClass(elem, 'faceCardNoBottomInfo')) {
							if (backTopAnchor)
								return pList.insertBefore(Foxtrick.cloneElement(elem, true), backTopAnchor);

							return pList.appendChild(Foxtrick.cloneElement(elem, true));
						}
						return null;
					}, allElems).filter(x => x);

					// Face cards are floated to the left, so we need a
					// cleaner to maintain the container's length.
					var cleaner = doc.createElement('div');
					cleaner.className = 'clear';
					if (backTopAnchor)
						pList.insertBefore(cleaner, backTopAnchor);
					else
						pList.appendChild(cleaner);
				}
			}
			else {
				let newFaces = [...pList.children].filter(c => c.matches('.faceCardNoBottomInfo'));
				for (let face of newFaces)
					face.remove();

				var hide = false;
				var lastFace = null;
				Foxtrick.forEach(function(elem) {
					var hasHiddenCls = Foxtrick.any(function(cls) {
						return Foxtrick.hasClass(elem, cls);
					}, hideOther);

					if (Foxtrick.hasClass(elem, 'faceCard')) {
						lastFace = elem;
					}
					else if (hasHiddenCls) {
						if (hide)
							Foxtrick.addClass(elem, 'hidden');
						else
							Foxtrick.removeClass(elem, 'hidden');
					}
					else if (!Foxtrick.hasClass(elem, 'faceCardNoBottomInfo')) {
						var pid = Foxtrick.util.id.findPlayerId(elem);
						var player = Foxtrick.Pages.Players.getPlayerFromListById(playerList, pid);
						if (isVisible(elem, player)) {
							Foxtrick.removeClass(elem, 'hidden');
							hide = false;
						}
						else {
							Foxtrick.addClass(elem, 'hidden');
							hide = true;
						}
						if (lastFace) {
							if (hide)
								Foxtrick.addClass(lastFace, 'hidden');
							else
								Foxtrick.removeClass(lastFace, 'hidden');
						}

						if (!hide)
							++count;
					}
				}, allElems);
			}

			// hide HT group headings (e.g. when sorted by category) without visible players,
			// as well as line breaks that end such groups
			for (let heading of pList.querySelectorAll(':scope > .category')) {
				let breaks = [];
				let isEmpty = true;
				let next = heading.nextElementSibling;
				while (next && !next.matches('.category')) {
					if (next.matches('br'))
						breaks.push(next);
					else if (next.matches('[data-ft-player-node]:not(.hidden)'))
						isEmpty = false;

					next = next.nextElementSibling;
				}
				for (let el of [heading, ...breaks])
					el.classList.toggle('hidden', isEmpty);
			}

			// update player count
			var h = body.getElementsByTagName('h1')[0];
			h.textContent = h.textContent.replace(/\d+/, count.toString());

			// update skillTables
			/** @type {NodeListOf<HTMLTableElement>} */
			var skillTables = doc.querySelectorAll('.ft_skilltable');
			var tablePlayers = Foxtrick.modules['SkillTable'].getTablePlayers();
			Foxtrick.forEach(function(table) {
				var rows = Foxtrick.toArray(table.rows).slice(1); // skip header
				Foxtrick.forEach(function(row) {
					var pid = parseInt(row.getAttribute('playerid'), 10);
					var player = Foxtrick.Pages.Players.getPlayerFromListById(tablePlayers, pid);
					if (isVisible(row, player))
						Foxtrick.removeClass(row, 'hidden');
					else
						Foxtrick.addClass(row, 'hidden');
				}, rows);
			}, skillTables);
			Foxtrick.modules['SkillTable'].updateUI(doc);

			// update team-stats
			var	box = doc.getElementById('ft-team-stats-box');
			if (box && filter != 'face')
				Foxtrick.modules.TeamStats.run(doc);
		};
		/* eslint-enable complexity */

		Foxtrick.listen(filterSelect, 'change', function() {
			try {
				changeListener();
			}
			catch (e) {
				Foxtrick.log(e);
			}
		});

	},
};
