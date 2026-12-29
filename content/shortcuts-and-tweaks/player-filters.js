/**
 * player-filters.js
 * Add a bar for sorting and filtering players
 * @author OBarros, spambot, convinced, ryanli, LA-maczek
 */

'use strict';

/**
 * @typedef PlayerFilterRange
 * @prop {string}  from
 * @prop {string}  to
 * @prop {boolean} except whether the range is excluded instead
 */
/**
 * Filters saved by user under a name, contains only filters in use
 * @typedef PlayerFilterSet
 * @prop {number[]} [categories]
 * @prop {number[]} [specialties]
 * @prop {Record<string, boolean>} [status]
 * @prop {Record<string, {from: number, to: number, except: boolean}>} [ranges]
 */
/**
 * @typedef PlayerFilterState
 * @prop {boolean}  open  whether the filter panel is open
 * @prop {boolean}  faces whether faces are shown instead of players
 * @prop {string}   selected name of the saved set in use, filters may differ from it
 * @prop {number[]} categories
 * @prop {number[]} specialties
 * @prop {Record<string, boolean>} status
 * @prop {Record<string, PlayerFilterRange>} ranges
 */

Foxtrick.modules['PlayerFilters'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['allPlayers', 'youthPlayers'],
	CSS: Foxtrick.InternalPath + 'resources/css/player-filters.css',

	BAR_ID: 'ft-player-filters',

	// do not modify, used in preferences: <branch>.<page type>.<encoded name>
	PREF_BRANCH: 'playerfilters',

	/**
	 * Filter bar API by document
	 * @type {WeakMap<document, {reapply: () => void, setFilter: (name: string) => void}>}
	 */
	BARS: new WeakMap(),

	/**
	 * Apply active filters again, e. g. after the skill table has been generated.
	 * Can be called from other modules.
	 *
	 * @param {document} doc
	 */
	reapply: function(doc) {
		let bar = this.BARS.get(doc);
		if (bar)
			bar.reapply();
	},

	/**
	 * Activate a yes/no filter or a specialty filter, keeping other filters.
	 * Can be called from other modules.
	 *
	 * @param {document} doc
	 * @param {string}   name 'cards', 'injured', 'transferListed' or 'specialty-<English name>'
	 */
	setFilter: function(doc, name) {
		let bar = this.BARS.get(doc);
		if (bar)
			bar.setFilter(name);
	},

	/**
	 * @param {document} doc
	 */
	run: function(doc) {
		const module = this;
		const Players = Foxtrick.Pages.Players;

		const STORAGE_KEY = 'ft-player-filters';
		const STORAGE_MAX_AGE = 60 * 1000; // enough for a page reload
		const INPUT_DELAY = 250;
		const ERROR_NOTE_ID = 'ft-player-filters-error';

		/* eslint-disable no-magic-numbers */
		const NO_SPECIALTY = 0;
		// 7 = Fool, not used by HT
		const SPECIALTIES = [1, 2, 3, 4, 5, 6, 8, NO_SPECIALTY];
		/* eslint-enable no-magic-numbers */

		if (doc.getElementById(module.BAR_ID))
			return;

		/** @type {HTMLSelectElement} */
		let sortSelect = Foxtrick.getMBElement(doc, 'ucSorting_ddlSortBy');
		if (Players.isYouth(doc))
			sortSelect = Foxtrick.getMBElement(doc, 'ddlSortBy');

		if (!sortSelect)
			return;

		let playerList = Foxtrick.modules.Core.getPlayerList();
		if (!playerList)
			return;

		/** @type {(key: string) => string} */
		const l10n = key => Foxtrick.L10n.getString(key);

		/** @return {PlayerFilterState} */
		const getDefaultState = () => ({
			open: false,
			faces: false,
			selected: '',
			categories: [],
			specialties: [],
			status: {},
			ranges: {},
		});

		let state = getDefaultState();

		/**
		 * player category by player ID, 0 = no category
		 * @type {Map<number, number>}
		 */
		let categories = new Map();

		// assume that categories are available until they are loaded
		let hasCategories = Players.isOwnYouth(doc) ||
			Players.isOwn(doc) && Players.isRegular(doc);

		/**
		 * bot status by team ID, filled on demand, null = could not be fetched
		 * @type {Map<number, boolean>}
		 */
		let bots = new Map();
		let isFetchingBots = false;

		let lastMatch = Math.max(0, ...playerList.map(p => Number(p.lastMatchDate) || 0));

		/**
		 * @typedef PlayerStatusFilter
		 * @prop {string}  name
		 * @prop {string}  l10n
		 * @prop {boolean} available
		 * @prop {boolean} [lazy] whether data needs to be fetched first
		 * @prop {(player: Player) => boolean} test null = unknown, player is not filtered
		 */
		/** @type {PlayerStatusFilter[]} */
		let statusFilters = [
			{
				name: 'cards',
				l10n: 'TeamStats.Cards',
				available: true,
				test: p => !!(p.redCard || p.yellowCard),
			},
			{
				name: 'injured',
				l10n: 'TeamStats.Injured',
				available: true,
				test: p => !!p.injured,
			},
			{
				name: 'transferListed',
				l10n: 'TeamStats.TransferListed',
				available: Players.isSenior(doc),
				test: p => !!p.transferListed,
			},
			{
				name: 'playedLatest',
				l10n: 'TeamStats.PlayedLatest',
				available: lastMatch > 0,
				test: p => Number(p.lastMatchDate) === lastMatch,
			},
			{
				name: 'homegrown',
				l10n: 'TeamStats.HomeGrownPlayers',
				available: Players.isRegular(doc),
				test: p => !!p.motherClubBonus,
			},
			{
				name: 'active',
				l10n: 'TeamStats.ActivePlayers',
				available: Players.isOldies(doc) && Foxtrick.util.api.authorized(),
				lazy: true,
				test: (p) => {
					let isBot = bots.get(p.currentClubId);
					return isBot === null ? null : isBot === false;
				},
			},
		].filter(f => f.available);

		let rangeGroups = [
			{
				l10n: 'TeamStats.General',
				filters: [
					{ l10n: 'Age', property: 'ageYears', pages: ['allPlayers', 'youthPlayers'] },
					{ l10n: 'TSI.abbr', property: 'tsi', pages: ['allPlayers'] },
					{ l10n: 'Form', property: 'form', pages: ['allPlayers'] },
					{ l10n: 'Stamina', property: 'stamina', pages: ['allPlayers'] },
					{ l10n: 'Experience', property: 'experience', pages: ['allPlayers'] },
					{ l10n: 'Leadership', property: 'leadership', pages: ['allPlayers'] },
					{ l10n: 'Loyalty', property: 'loyalty', pages: ['players', 'oldPlayers'] },
					{
						l10n: 'Last_stars',
						property: 'lastRating',
						pages: ['players', 'youthPlayers'],
					},
				],
			},
			{
				l10n: 'TeamStats.Skills',
				filters: [
					{ l10n: 'Keeper', property: 'keeper', pages: ['ownPlayers'] },
					{ l10n: 'Defending', property: 'defending', pages: ['ownPlayers'] },
					{ l10n: 'Playmaking', property: 'playmaking', pages: ['ownPlayers'] },
					{ l10n: 'Winger', property: 'winger', pages: ['ownPlayers'] },
					{ l10n: 'Passing', property: 'passing', pages: ['ownPlayers'] },
					{ l10n: 'Scoring', property: 'scoring', pages: ['ownPlayers'] },
					{ l10n: 'Set_pieces', property: 'setPieces', pages: ['ownPlayers'] },
				],
			},
		];
		for (let group of rangeGroups)
			group.filters = group.filters.filter(f => Foxtrick.isPage(doc, f.pages));

		rangeGroups = rangeGroups.filter(g => g.filters.length);
		let rangeFilters = rangeGroups.reduce((all, g) => all.concat(g.filters), []);

		/** @type {(player: Player) => number} */
		const getSpecialty = player =>
			player.specialty && player.specialtyNumber > 0 ? player.specialtyNumber : NO_SPECIALTY;

		/** @type {(player: Player) => number} */
		const getCategory = player => categories.get(player.id) || 0;

		/**
		 * @param  {number} number
		 * @return {string}
		 */
		const getSpecialtyName = (number) => {
			if (number !== NO_SPECIALTY)
				return Foxtrick.L10n.getSpecialtyFromNumber(number);

			return Foxtrick.L10n.getHTLangProperty({
				category: 'specialties',
				property: 'value',
				filter: 'type',
				value: 'None',
			}) || l10n('Filters.none');
		};

		/**
		 * @param  {number} id
		 * @return {string}
		 */
		const getCategoryName = (id) => {
			if (!id)
				return l10n('categories.none');

			let category = Foxtrick.L10n.getCategoryById(id);
			return category ? l10n('categories.' + category) : String(id);
		};

		/**
		 * Parse a number typed by user, may contain spaces and a decimal comma
		 *
		 * @param  {string} text
		 * @return {number}      null if empty, NaN if invalid
		 */
		const parseNumber = (text) => {
			let value = text.replace(/\s/g, '').replace(',', '.');
			return value === '' ? null : Number(value);
		};

		/**
		 * Get usable limits of a range filter
		 *
		 * @param  {string} property
		 * @return {{from: number, to: number, except: boolean}} null if there are none
		 */
		const getRange = (property) => {
			let range = state.ranges[property];
			if (!range)
				return null;

			let [from, to] = [range.from, range.to].map((text) => {
				let value = parseNumber(text);
				return Number.isNaN(value) ? null : value;
			});
			if (from === null && to === null)
				return null;

			return { from, to, except: range.except };
		};

		const hasFilters = () =>
			state.categories.length > 0 || state.specialties.length > 0 ||
			statusFilters.some(f => f.name in state.status) ||
			rangeFilters.some(f => getRange(f.property));

		/**
		 * @param  {Player}  player
		 * @return {boolean}
		 */
		const isVisible = (player) => {
			if (!player)
				return !hasFilters();

			// categories may be still loading
			if (state.categories.length && categories.size &&
			    !state.categories.includes(getCategory(player)))
				return false;

			if (state.specialties.length && !state.specialties.includes(getSpecialty(player)))
				return false;

			for (let { name, test } of statusFilters) {
				if (!(name in state.status))
					continue;

				let result = test(player);
				if (result !== null && result !== state.status[name])
					return false;
			}

			for (let { property } of rangeFilters) {
				let range = getRange(property);
				if (!range)
					continue;

				let value = player[property];
				if (typeof value === 'undefined')
					return false;

				let isInRange = (range.from === null || value >= range.from) &&
					(range.to === null || value <= range.to);
				if (isInRange === range.except)
					return false;
			}

			return true;
		};

		/**
		 * Get active filters in a form that can be saved and compared
		 *
		 * @return {PlayerFilterSet} null if there are none
		 */
		const getFilterSet = () => {
			if (!hasFilters())
				return null;

			/** @type {PlayerFilterSet} */
			let set = {};
			for (let type of ['categories', 'specialties']) {
				if (state[type].length)
					set[type] = [...state[type]].sort((a, b) => a - b);
			}
			for (let { name } of statusFilters) {
				if (name in state.status)
					set.status = Object.assign(set.status || {}, { [name]: state.status[name] });
			}
			for (let { property } of rangeFilters) {
				let range = getRange(property);
				if (range)
					set.ranges = Object.assign(set.ranges || {}, { [property]: range });
			}
			return set;
		};

		/**
		 * Leave out saved filters that this page does not have,
		 * e. g. skills of players of other teams
		 *
		 * @param  {PlayerFilterSet} saved
		 * @return {PlayerFilterSet}       null if there is nothing left
		 */
		const getUsableSet = (saved) => {
			/** @type {PlayerFilterSet} */
			let set = {};
			if (saved.categories && hasCategories)
				set.categories = saved.categories;
			if (saved.specialties)
				set.specialties = saved.specialties;

			for (let { name } of statusFilters) {
				if (saved.status && name in saved.status)
					set.status = Object.assign(set.status || {}, { [name]: saved.status[name] });
			}
			for (let { property } of rangeFilters) {
				if (saved.ranges && property in saved.ranges)
					set.ranges = Object.assign(set.ranges || {}, { [property]: saved.ranges[property] });
			}
			return Object.keys(set).length ? set : null;
		};

		/**
		 * Replace a saved set with active filters but keep the filters
		 * that this page does not have, they could not have been changed here
		 *
		 * @param  {PlayerFilterSet} saved
		 * @param  {PlayerFilterSet} active
		 * @return {PlayerFilterSet}
		 */
		const mergeFilterSet = (saved, active) => {
			let set = Object.assign({}, active);
			if (saved.categories && !hasCategories)
				set.categories = saved.categories;

			for (let [name, value] of Object.entries(saved.status || {})) {
				if (!statusFilters.some(f => f.name === name))
					set.status = Object.assign({ [name]: value }, set.status);
			}
			for (let [property, range] of Object.entries(saved.ranges || {})) {
				if (!rangeFilters.some(f => f.property === property))
					set.ranges = Object.assign({ [property]: range }, set.ranges);
			}
			return set;
		};

		const clearFilters = () => {
			let { open, faces } = state;
			state = Object.assign(getDefaultState(), { open, faces });
		};

		/** @param {PlayerFilterSet} set */
		const useFilterSet = (set) => {
			clearFilters();
			state.categories = [...set.categories || []];
			state.specialties = [...set.specialties || []];
			Object.assign(state.status, set.status);
			for (let [property, { from, to, except }] of Object.entries(set.ranges || {})) {
				let [fromText, toText] = [from, to].map(n => n === null ? '' : String(n));
				state.ranges[property] = { from: fromText, to: toText, except };
			}
		};

		/**
		 * callbacks that update the controls to match the state
		 * @type {(() => void)[]}
		 */
		let refreshers = [];

		/**
		 * @param  {string} tag
		 * @param  {string} [className]
		 * @param  {string} [text]
		 * @return {HTMLElement}
		 */
		const create = (tag, className, text) => {
			let el = doc.createElement(tag);
			if (className)
				el.className = className;
			if (text)
				el.textContent = text;
			return el;
		};

		/**
		 * @param  {string}     className
		 * @param  {string}     text
		 * @param  {() => void} listener
		 * @return {HTMLButtonElement}
		 */
		const createButton = (className, text, listener) => {
			let button = /** @type {HTMLButtonElement} */ (create('button', className, text));
			button.type = 'button'; // the page is a single HT form
			Foxtrick.listen(button, 'click', () => {
				if (button.getAttribute('aria-disabled') !== 'true')
					listener();
			});
			return button;
		};

		/**
		 * Grey out an option without players.
		 * An active option remains usable so that it can be switched off.
		 *
		 * @param {HTMLButtonElement} button
		 * @param {boolean}           isActive
		 * @param {number}            [count]
		 */
		const refreshOption = (button, isActive, count) => {
			button.setAttribute('aria-pressed', String(isActive));
			button.setAttribute('aria-disabled', String(count === 0 && !isActive));
		};

		let bar = Foxtrick.createFeaturedElement(doc, module, 'div');
		bar.id = module.BAR_ID;

		/** @type {HTMLElement} */
		let panel = null;
		let categorySection = null;
		let header = create('div', 'ft-pf-header');
		let row = create('div', 'ft-pf-row');
		let labels = create('div', 'ft-pf-labels');

		/**
		 * Get players shown on the page and in the skill table.
		 * The latter may include players not listed on the page and vice versa.
		 *
		 * @return {Map<number, Player>}
		 */
		const getAllPlayers = () => {
			let tablePlayers = Foxtrick.modules['SkillTable'].getTablePlayers();
			return new Map([...tablePlayers, ...playerList].map(p => [p.id, p]));
		};

		/**
		 * Show or hide elements of the player list
		 *
		 * @param  {Map<number, Player>} players
		 * @param  {HTMLElement}         pList
		 * @return {number}              visible player count
		 */
		const updatePlayerList = (players, pList) => {
			const ATTACHED = ['borderSeparator', 'separator'];

			for (let el of pList.querySelectorAll(':scope > .ft-pf-face'))
				el.remove();

			let count = 0;
			let hide = false;
			let faces = [];

			/** @type {HTMLElement} */
			let lastFace = null;

			let nodes = Players.getPlayerNodes(doc, { face: true, separator: true });
			for (let node of nodes) {
				if (node.matches('.faceCard')) {
					lastFace = node;
				}
				else if (ATTACHED.some(cls => node.classList.contains(cls))) {
					node.classList.toggle('hidden', hide);
				}
				else if (!node.matches('.faceCardNoBottomInfo')) {
					node.dataset.ftPlayerNode = 'true';
					hide = !isVisible(players.get(Players.getPlayerId(node)));
					node.classList.toggle('hidden', hide);

					// some designs have faces before player info
					if (lastFace)
						lastFace.classList.toggle('hidden', hide);

					lastFace = null;

					if (!hide) {
						++count;
						let face = node.querySelector('.faceCardNoBottomInfo');
						if (face)
							faces.push(face);
					}
				}
			}

			pList.classList.toggle('ft-pf-facesOnly', state.faces);
			if (state.faces) {
				// there is a link to the top of the page after the last player
				let scrollLinks = pList.querySelectorAll(':scope > a[href^="javascript:scroll"]');
				let backToTop = scrollLinks[scrollLinks.length - 1] || null;
				for (let face of faces) {
					let copy = Foxtrick.cloneElement(face, true);
					copy.classList.add('ft-pf-face');
					pList.insertBefore(copy, backToTop);
				}

				// faces are floated
				pList.insertBefore(create('div', 'ft-pf-face clear'), backToTop);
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

			return count;
		};

		/** @param {Map<number, Player>} players */
		const updateSkillTables = (players) => {
			/** @type {NodeListOf<HTMLTableElement>} */
			let skillTables = doc.querySelectorAll('.ft_skilltable');
			for (let table of skillTables) {
				for (let tableRow of [...table.rows].slice(1)) { // skip header
					let id = parseInt(tableRow.getAttribute('playerid'), 10);
					tableRow.classList.toggle('hidden', !isVisible(players.get(id)));
				}
			}
			Foxtrick.modules['SkillTable'].updateUI(doc);
		};

		/**
		 * Show active filters as labels that remove the filter
		 *
		 * @return {number} active filter count
		 */
		const updateLabels = () => {
			/** @type {[string, string, () => void][]} */
			let active = [];

			if (state.categories.length) {
				let names = state.categories.map(getCategoryName).join(', ');
				active.push([l10n('PlayerCategory'), names, () => {
					state.categories = [];
				}]);
			}
			if (state.specialties.length) {
				let names = state.specialties.map(getSpecialtyName).join(', ');
				active.push([l10n('Specialty'), names, () => {
					state.specialties = [];
				}]);
			}
			for (let filter of statusFilters) {
				if (!(filter.name in state.status))
					continue;

				let value = l10n(state.status[filter.name] ? 'Filters.yes' : 'Filters.no');
				active.push([l10n(filter.l10n), value, () => {
					delete state.status[filter.name];
				}]);
			}
			for (let filter of rangeFilters) {
				let range = getRange(filter.property);
				if (!range)
					continue;

				let { from, to, except } = range;
				let text = `${from}–${to}`;
				if (from === to)
					text = String(from);
				else if (from === null)
					text = `≤ ${to}`;
				else if (to === null)
					text = `≥ ${from}`;

				if (except)
					text = from === null || to === null ? `≠ (${text})` : `≠ ${text}`;

				active.push([l10n(filter.l10n), text, () => {
					delete state.ranges[filter.property];
				}]);
			}

			labels.textContent = '';
			for (let [name, value, remove] of active) {
				let text = `${name}: ${value}`;
				let label = createButton('ft-pf-label', text + ' ✕', () => {
					remove();
					// eslint-disable-next-line no-use-before-define
					apply();
				});
				label.setAttribute('aria-label', `${l10n('button.remove')}: ${text}`);
				labels.appendChild(label);
			}

			return active.length;
		};

		/**
		 * Fetch bot status of teams if it's needed and not known yet
		 *
		 * @param  {Map<number, Player>} players
		 * @return {boolean}             whether filters will be applied later
		 */
		const fetchBots = (players) => {
			if (!('active' in state.status))
				return false;

			if (isFetchingBots)
				return true;

			let teamIds = [...new Set([...players.values()].map(p => p.currentClubId))]
				.filter(id => id && !bots.has(id));
			if (!teamIds.length)
				return false;

			isFetchingBots = true;
			let oldNote = doc.getElementById(ERROR_NOTE_ID);
			if (oldNote)
				oldNote.remove();

			let loading = Foxtrick.util.note.createLoading(doc);
			bar.appendChild(loading);

			/** @type {CHPPParams[]} */
			let batchArgs = teamIds.map(id => [['file', 'teamdetails'], ['teamId', id]]);

			/** @type {CHPPOpts} */
			let opts = { cache: 'session' };
			Foxtrick.util.api.batchRetrieve(doc, batchArgs, opts,
			                                Foxtrick.preventChange(doc, (xmls, errors) => {
				let failure = '';
				for (let [i, id] of teamIds.entries()) {
					let xml = xmls && xmls[i];
					let errorText = errors && errors[i];
					if (!xml || errorText) {
						Foxtrick.log('No XML in batchRetrieve', batchArgs[i], errorText);
						bots.set(id, null); // don't ask again until user does
						failure = failure || errorText || l10n('api.failure');
						continue;
					}
					bots.set(id, !!xml.bool('IsBot'));
				}
				isFetchingBots = false;
				loading.remove();
				if (failure)
					Foxtrick.util.note.add(doc, failure, ERROR_NOTE_ID, { to: bar });

				// eslint-disable-next-line no-use-before-define
				apply();
			}));

			return true;
		};

		/**
		 * Allow bot status that could not be fetched to be requested again
		 */
		const forgetFailedBots = () => {
			for (let [id, isBot] of bots) {
				if (isBot === null)
					bots.delete(id);
			}
		};

		let headingCount = playerList.length;

		/**
		 * Update player count in the page heading.
		 *
		 * Only a separate number equal to the current count is replaced,
		 * the heading may contain other numbers, e. g. U21
		 *
		 * @param {number} count
		 */
		const updateHeading = (count) => {
			let h1 = doc.querySelector('#mainBody h1');
			if (!h1)
				return;

			let re = new RegExp(`(^|[^\\p{L}\\d-])${headingCount}(?![\\p{L}\\d])`, 'u');
			let walker = doc.createTreeWalker(h1, NodeFilter.SHOW_TEXT);
			while (walker.nextNode()) {
				let node = walker.currentNode;
				if (re.test(node.nodeValue)) {
					node.nodeValue = node.nodeValue.replace(re, (_, before) => before + count);
					headingCount = count;
					return;
				}
			}
		};

		let isPageChanged = false;

		/**
		 * Apply current state to the bar and the page
		 */
		const apply = () => {
			for (let refresh of refreshers)
				refresh();

			let activeCount = updateLabels();
			let toggle = bar.querySelector('.ft-pf-toggle');
			toggle.setAttribute('aria-expanded', String(state.open));
			toggle.textContent = l10n('Filters.label') + (activeCount ? ` (${activeCount})` : '');
			bar.querySelector('.ft-pf-clear').classList.toggle('ft-pf-hidden', !activeCount);

			// leave the page alone until the first filter is used
			if (!isPageChanged && !activeCount && !state.faces)
				return;

			let players = getAllPlayers();
			if (fetchBots(players))
				return;

			/** @type {HTMLElement} */
			let pList = doc.querySelector('#mainBody > .playerList');
			if (!pList) {
				// presumably fog of war in NT
				return;
			}

			isPageChanged = true;
			let count = updatePlayerList(players, pList);

			let counter = bar.querySelector('.ft-pf-count');
			counter.textContent = activeCount ? `${count} / ${playerList.length}` : '';

			updateHeading(count);
			updateSkillTables(players);

			// not using run() because it waits for YouthSkills on own youth players page
			if (doc.getElementById('ft-team-stats-box'))
				Foxtrick.modules.TeamStats.execute(doc);
		};

		/**
		 * Add or remove a value
		 *
		 * @template T
		 * @param {T[]} array
		 * @param {T}   value
		 */
		const toggleValue = (array, value) => {
			let index = array.indexOf(value);
			if (index === -1)
				array.push(value);
			else
				array.splice(index, 1);
		};

		/**
		 * @param  {string} title
		 * @param  {string} [className]
		 * @return {HTMLElement}
		 */
		const createSection = (title, className) => {
			let section = create('div', 'ft-pf-section ' + (className || ''));
			section.setAttribute('role', 'group');
			section.setAttribute('aria-label', title);
			section.appendChild(create('div', 'ft-pf-title', title));
			return section;
		};

		/**
		 * Create a list of filter sets saved for this type of page.
		 *
		 * Every set has its own pref so that sets saved in other tabs are not lost.
		 *
		 * @return {HTMLElement}
		 */
		const createSavedSection = () => {
			let pageType = 'seniors';
			if (Players.isYouth(doc))
				pageType = 'juniors';
			else if (Players.isOldies(doc) || Players.isCoaches(doc))
				pageType = 'oldies';

			const BRANCH = `${module.PREF_BRANCH}.${pageType}`;

			/** @type {(name: string) => string} */
			const getKey = name => `${BRANCH}.${encodeURIComponent(name)}`;

			let section = create('div', 'ft-pf-options ft-pf-saved');
			section.setAttribute('role', 'group');
			section.setAttribute('aria-label', l10n('Filters.label'));

			/**
			 * @typedef PlayerFilterSetOption
			 * @prop {string}            name
			 * @prop {PlayerFilterSet}   saved
			 * @prop {HTMLButtonElement} button
			 * @prop {HTMLButtonElement} rename
			 * @prop {HTMLButtonElement} update
			 */
			/** @type {PlayerFilterSetOption[]} */
			let options = [];

			/** @type {HTMLButtonElement} */
			let saveButton = null;

			/**
			 * Ask for a name of a set
			 *
			 * @param  {string} oldName
			 * @return {string}         null if cancelled or not changed
			 */
			const askName = (oldName) => {
				let input = doc.defaultView.prompt(l10n('TransferSearchFilters.enterName'), oldName);
				let name = input && input.trim();
				if (!name || name === oldName)
					return null;

				if (Foxtrick.Prefs.getString(getKey(name)) !== null &&
				    !Foxtrick.confirmDialog(l10n('Filters.overwrite.ask')))
					return null;

				return name;
			};

			/**
			 * @param {string}          name
			 * @param {PlayerFilterSet} set
			 */
			const saveSet = (name, set) => {
				Foxtrick.Prefs.setString(getKey(name), JSON.stringify(set));
				state.selected = name;

				// eslint-disable-next-line no-use-before-define
				render();
				apply();
			};

			/**
			 * @param {string}          name
			 * @param {PlayerFilterSet} saved
			 */
			const addOption = (name, saved) => {
				let button = createButton('ft-pf-option', name, () => {
					if (button.getAttribute('aria-pressed') === 'true') {
						clearFilters();
					}
					else {
						// categories are loaded with the panel
						// eslint-disable-next-line no-use-before-define
						ensurePanel();
						useFilterSet(getUsableSet(saved));
						state.selected = name;
					}
					apply();
				});
				button.title = name; // may be truncated

				let rename = createButton('ft-pf-option ft-pf-action', '✎', () => {
					let newName = askName(name);
					if (!newName)
						return;

					Foxtrick.Prefs.deleteValue(getKey(name));
					saveSet(newName, saved);
				});
				rename.title = l10n('Filters.editName');
				rename.setAttribute('aria-label', `${rename.title}: ${name}`);

				let update = createButton('ft-pf-option ft-pf-action', '✓', () => {
					let set = getFilterSet();
					if (set)
						saveSet(name, mergeFilterSet(saved, set));
				});
				update.title = `${l10n('button.save')}: ${name}`;
				update.setAttribute('aria-label', update.title);

				let remove = createButton('ft-pf-option ft-pf-action', '✕', () => {
					if (!Foxtrick.confirmDialog(l10n('TransferSearchFilters.deleteFilter.ask')))
						return;

					Foxtrick.Prefs.deleteValue(getKey(name));
					if (state.selected === name)
						state.selected = '';

					// eslint-disable-next-line no-use-before-define
					render();
					apply();
				});
				remove.title = `${l10n('button.remove')}: ${name}`;
				remove.setAttribute('aria-label', remove.title);

				let wrapper = create('span', 'ft-pf-set');
				for (let el of [button, rename, update, remove])
					wrapper.appendChild(el);
				section.insertBefore(wrapper, saveButton);
				options.push({ name, saved, button, rename, update });
			};

			const render = () => {
				for (let el of section.querySelectorAll('.ft-pf-set'))
					el.remove();

				options = [];
				let sets = [];
				for (let key of Foxtrick.Prefs.getAllKeysOfBranch(BRANCH)) {
					try {
						let name = decodeURIComponent(key.slice(BRANCH.length + 1));
						sets.push({ name, saved: JSON.parse(Foxtrick.Prefs.getString(key)) });
					}
					catch (e) {
						Foxtrick.log('PlayerFilters: invalid saved filter', key, e);
					}
				}
				sets.sort((a, b) => a.name.localeCompare(b.name));
				for (let { name, saved } of sets) {
					if (saved)
						addOption(name, saved);
				}
			};

			saveButton = createButton('ft-pf-option ft-pf-save',
			                          l10n('TransferSearchFilters.saveFilter'), () => {
				let set = getFilterSet();
				if (!set)
					return;

				let name = askName('');
				if (name)
					saveSet(name, set);
			});
			section.appendChild(saveButton);
			render();

			refreshers.push(() => {
				let active = getFilterSet();
				let current = JSON.stringify(active);
				let matching = options.filter(({ saved }) => {
					let set = getUsableSet(saved);
					return set !== null && JSON.stringify(set) === current;
				});

				// filters may have been set by hand
				if (matching.length && !matching.some(o => o.name === state.selected))
					state.selected = matching[0].name;

				for (let option of options) {
					let { name, saved, button, rename, update } = option;
					let isActive = matching.includes(option);
					let isSelected = name === state.selected;
					let isChanged = isSelected && !isActive;
					refreshOption(button, isActive, getUsableSet(saved) ? void 0 : 0);
					button.classList.toggle('ft-pf-changed', isChanged);
					rename.classList.toggle('ft-pf-hidden', !isSelected);
					update.classList.toggle('ft-pf-hidden', !isChanged || !hasFilters());
				}

				// don't save the same set twice,
				// matching sets may contain more filters than this page has
				let isSaved = matching.some(({ saved }) =>
					JSON.stringify(mergeFilterSet(saved, active)) === current);
				saveButton.setAttribute('aria-disabled', String(!active || isSaved));

				// saved sets remain available when the panel is closed
				section.classList.toggle('ft-pf-hidden', !state.open && !options.length);
				section.classList.toggle('ft-pf-last', !state.open);
			});
			return section;
		};

		const createSpecialtySection = () => {
			let section = createSection(l10n('Specialty'));
			let options = section.appendChild(create('div', 'ft-pf-options'));
			let isLegacy = Foxtrick.Pages.All.isLegacy(doc);

			for (let number of SPECIALTIES) {
				let button = createButton('ft-pf-option ft-pf-specialty', '', () => {
					toggleValue(state.specialties, number);
					apply();
				});
				if (!isLegacy) {
					// HT icon font
					let icon = create('i', `icon-speciality-${number}`); // HT-TYPO
					icon.setAttribute('aria-hidden', 'true');
					button.appendChild(icon);
				}
				else if (number === NO_SPECIALTY) {
					button.textContent = '∅';
				}
				else {
					let img = doc.createElement('img');
					img.src = Foxtrick.getSpecialtyImagePathFromNumber(number);
					img.alt = '';
					button.appendChild(img);
				}
				options.appendChild(button);
				refreshers.push(() => {
					// players may be added to the skill table later
					let players = [...getAllPlayers().values()];
					let count = players.filter(p => getSpecialty(p) === number).length;
					button.title = `${getSpecialtyName(number)} (${count})`;
					button.setAttribute('aria-label', button.title);
					refreshOption(button, state.specialties.includes(number), count);
				});
			}
			return section;
		};

		const createStatusSection = () => {
			let section = createSection(l10n('Status'), 'ft-pf-wide');
			let grid = section.appendChild(create('div', 'ft-pf-grid'));

			for (let { name, l10n: key, lazy, test } of statusFilters) {
				let filterRow = grid.appendChild(create('div', 'ft-pf-filter'));
				filterRow.setAttribute('role', 'group');
				filterRow.setAttribute('aria-label', l10n(key));
				filterRow.appendChild(create('span', '', l10n(key)));
				let choice = filterRow.appendChild(create('span', 'ft-pf-choice'));

				/** @type {[string, boolean][]} */
				let values = [['Filters.all', void 0], ['Filters.yes', true], ['Filters.no', false]];
				for (let [valueKey, value] of values) {
					let button = createButton('ft-pf-option', l10n(valueKey), () => {
						if (lazy)
							forgetFailedBots();

						if (typeof value === 'undefined')
							delete state.status[name];
						else
							state.status[name] = value;
						apply();
					});

					choice.appendChild(button);
					refreshers.push(() => {
						/** @type {number} */
						let count;
						if (typeof value !== 'undefined' && !lazy) {
							let players = [...getAllPlayers().values()];
							count = players.filter(p => test(p) === value).length;
							button.title = `${l10n(key)}: ${l10n(valueKey)} (${count})`;
						}
						refreshOption(button, state.status[name] === value, count);
					});
				}
			}
			return section;
		};

		/**
		 * @param  {string} property
		 * @param  {string} name     localized property name
		 * @return {HTMLElement}
		 */
		const createRange = (property, name) => {
			let filterRow = create('div', 'ft-pf-filter');
			filterRow.setAttribute('role', 'group');
			filterRow.setAttribute('aria-label', name);
			filterRow.appendChild(create('span', '', name));
			let controls = filterRow.appendChild(create('span', 'ft-pf-range'));

			const getState = () => state.ranges[property] || { from: '', to: '', except: false };

			let except = createButton('ft-pf-option', '≠', () => {
				let range = getState();
				range.except = !range.except;
				state.ranges[property] = range;
				apply();
			});
			except.title = l10n('Filters.except');
			except.setAttribute('aria-label', except.title);
			controls.appendChild(except);
			refreshers.push(() => refreshOption(except, getState().except));

			/** @type {number} */
			let timeout;
			for (let limit of ['from', 'to']) {
				if (limit === 'to')
					controls.appendChild(doc.createTextNode('–'));

				let input = doc.createElement('input');
				input.type = 'text';
				input.inputMode = 'decimal';
				input.maxLength = 12;
				input.autocomplete = 'off';
				input.className = property === 'tsi' ? 'ft-pf-long' : '';
				input.placeholder = l10n('Filters.' + limit);
				input.setAttribute('aria-label', `${name} ${input.placeholder}`);
				Foxtrick.listen(input, 'input', () => {
					let range = getState();
					range[limit] = input.value;
					state.ranges[property] = range;

					doc.defaultView.clearTimeout(timeout);
					timeout = doc.defaultView.setTimeout(Foxtrick.preventChange(doc, apply),
					                                     INPUT_DELAY);
				});
				Foxtrick.listen(input, 'keydown', (ev) => {
					// don't submit HT form
					if (ev.key === 'Enter')
						ev.preventDefault();
				});
				controls.appendChild(input);
				refreshers.push(() => {
					let text = getState()[limit];
					if (input.value !== text)
						input.value = text;

					let isInvalid = Number.isNaN(parseNumber(text));
					input.setAttribute('aria-invalid', String(isInvalid));
				});
			}
			return filterRow;
		};

		/**
		 * Add options for categories in use.
		 *
		 * Categories are available in CHPP only,
		 * the request is the same as in SkillTable and shares its session cache.
		 */
		const addCategories = () => {
			if (!hasCategories)
				return;

			Players.getPlayerList(doc, Foxtrick.preventChange(doc, (players) => {
				if (!players || !Players.isPropertyInList(players, 'category')) {
					hasCategories = false;
					state.categories = [];
					apply();
					return;
				}

				for (let player of players)
					categories.set(player.id, player.category || 0);

				let options = create('div', 'ft-pf-options');

				// players without a category go last
				let order = id => id || Infinity;
				let ids = [...new Set(categories.values())].sort((a, b) => order(a) - order(b));
				for (let id of ids) {
					let button = createButton('ft-pf-option', getCategoryName(id), () => {
						toggleValue(state.categories, id);
						apply();
					});
					options.appendChild(button);
					refreshers.push(() => refreshOption(button, state.categories.includes(id)));
				}
				categorySection.appendChild(options);
				categorySection.classList.remove('ft-pf-hidden');
				apply();
			}));
		};

		/**
		 * Create filters when they are needed for the first time
		 */
		const ensurePanel = () => {
			if (panel)
				return;

			panel = create('div', 'ft-pf-panel');
			panel.id = 'ft-player-filters-panel';

			categorySection = createSection(l10n('PlayerCategory'), 'ft-pf-hidden');
			panel.appendChild(categorySection);
			panel.appendChild(createSpecialtySection());
			panel.appendChild(createStatusSection());

			// a single group uses both columns
			let isSingle = rangeGroups.length == 1;
			for (let group of rangeGroups) {
				let section = createSection(l10n(group.l10n), isSingle ? 'ft-pf-wide' : '');
				let rows = section.appendChild(create('div', isSingle ? 'ft-pf-grid' : ''));
				for (let filter of group.filters)
					rows.appendChild(createRange(filter.property, l10n(filter.l10n)));

				panel.appendChild(section);
			}

			let footer = panel.appendChild(create('div', 'ft-pf-wide ft-pf-footer'));
			footer.appendChild(createButton('ft-pf-button ft-pf-close', l10n('button.close'), () => {
				state.open = false;
				apply();

				/** @type {HTMLElement} */
				let toggle = bar.querySelector('.ft-pf-toggle');
				toggle.focus({ preventScroll: true });
				bar.scrollIntoView({ block: 'nearest' });
			}));

			refreshers.push(() => panel.classList.toggle('ft-pf-hidden', !state.open));
			bar.appendChild(panel);
			addCategories();
		};

		/**
		 * Keep filters when HT reloads the page to sort players.
		 * They are not kept in any other case.
		 */
		const saveState = () => {
			if (!hasFilters() && !state.faces && !state.open)
				return;

			let { pathname } = doc.location;
			let teamId = Foxtrick.Pages.All.getTeamId(doc);
			let data = { pathname, teamId, time: Date.now(), state };
			try {
				doc.defaultView.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
			}
			catch (e) {
				Foxtrick.log('PlayerFilters: filters cannot be saved', e);
			}
		};

		const restoreState = () => {
			try {
				let storage = doc.defaultView.sessionStorage;
				let json = storage.getItem(STORAGE_KEY);
				if (!json)
					return;

				storage.removeItem(STORAGE_KEY);
				let data = JSON.parse(json);
				if (data.pathname === doc.location.pathname &&
				    data.teamId === Foxtrick.Pages.All.getTeamId(doc) &&
				    Date.now() - data.time < STORAGE_MAX_AGE)
					state = Object.assign(getDefaultState(), data.state);
			}
			catch (e) {
				Foxtrick.log('PlayerFilters: filters cannot be restored', e);
			}
		};

		const addBar = () => {
			// place the bar where the sort menu was but never before the heading
			let h1 = doc.querySelector('#mainBody h1');
			if (h1 && sortSelect.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_FOLLOWING)
				h1.parentNode.insertBefore(bar, h1.nextSibling);
			else
				sortSelect.parentNode.insertBefore(bar, sortSelect);

			// youth players: this HT link is below the sort menu,
			// it would move up and overlap the table icon
			let performances = Foxtrick.getMBElement(doc, 'pnlTogglePlayerPerformances');
			if (performances)
				performances.classList.add('ft-pf-performances');

			let sortLabel = create('label', 'ft-pf-sort', l10n('Filters.sortBy') + ' ');
			sortLabel.appendChild(sortSelect);
			Foxtrick.listen(sortSelect, 'change', saveState);
			row.appendChild(sortLabel);

			const togglePanel = () => {
				state.open = !state.open;
				ensurePanel();
				apply();
			};
			let toggle = createButton('ft-pf-button ft-pf-toggle', '', togglePanel);
			toggle.setAttribute('aria-controls', 'ft-player-filters-panel');
			row.appendChild(toggle);

			if (doc.querySelector('.faceCard, .faceCardNoBottomInfo')) {
				let faces = createButton('ft-pf-button', l10n('TeamStats.Pictures'), () => {
					state.faces = !state.faces;
					apply();
				});
				row.appendChild(faces);
				refreshers.push(() => refreshOption(faces, state.faces));
			}

			let counter = create('span', 'ft-pf-count');
			counter.setAttribute('aria-live', 'polite');
			row.appendChild(counter);

			row.appendChild(createButton('ft-pf-clear', l10n('Filters.clear'), () => {
				clearFilters();
				apply();
			}));

			// free space in the header works like the button, which is there for keyboard users
			Foxtrick.listen(header, 'click', (ev) => {
				let target = /** @type {Element} */ (ev.target);
				if (!target.closest('button, label'))
					togglePanel();
			});

			header.appendChild(row);
			header.appendChild(labels);
			bar.appendChild(header);
			bar.appendChild(createSavedSection());
		};

		addBar();
		restoreState();
		if (state.open || hasFilters())
			ensurePanel();
		apply();

		module.BARS.set(doc, {
			reapply: apply,
			setFilter: (name) => {
				const SPECIALTY_PREFIX = 'specialty-';
				if (name.startsWith(SPECIALTY_PREFIX)) {
					let spec = name.slice(SPECIALTY_PREFIX.length);
					let number = SPECIALTIES.find(n =>
						n !== NO_SPECIALTY && Foxtrick.L10n.getEnglishSpecialtyFromNumber(n) === spec);
					if (!number)
						return;

					state.specialties = [number];
				}
				else {
					state.status[name] = true;
				}
				apply();
			},
		});
	},
};
