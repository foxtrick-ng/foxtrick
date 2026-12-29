/**
 * flag-collection-sort.js
 * Sort the flag collection by name, active teams or continent
 * @author LA-maczek
 */

'use strict';

Foxtrick.modules.FlagCollectionSort = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['flagCollection'],
	NICE: 1, // run after CountryList has renamed and sorted the flags
	CSS: Foxtrick.InternalPath + 'resources/css/flag-collection-sort.css',

	GROUPING_PREF: 'FlagCollectionSort.groupBy',
	SORT_PREF: 'FlagCollectionSort.sortBy',
	MISSING_PREF: 'FlagCollectionSort.missingOnly',
	STORAGE_KEY: 'FlagCollectionSort.worldData',

	/** grouping modes, also l10n key suffixes; default keeps HT's layout of flag groups */
	GROUPINGS: ['default', 'continent'],

	/** sort modes, also l10n key suffixes */
	SORTS: ['name', 'activeTeamsAsc', 'activeTeamsDesc'],

	/**
	 * Continent values of CHPP worlddetails and their l10n key suffixes, in display order.
	 * Leagues of other continents (World) have no flags.
	 * @type {[string, string][]}
	 */
	CONTINENTS: [
		['Africa', 'africa'],
		['Asia', 'asia'],
		['Europe', 'europe'],
		['North America', 'northAmerica'],
		['Oceania', 'oceania'],
		['South America', 'southAmerica'],
	],

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		// the box with the flag collection is the one with flag counters
		let flagCount = doc.querySelector('#mainBody .flagCount');
		let box = flagCount && /** @type {HTMLElement} */ (flagCount.closest('.mainBox'));
		if (!box || box.querySelector('.ft-flag-sort'))
			return;

		if (!Foxtrick.Pages.FlagCollection.getFlagGroups(box).length)
			return;

		// checkbox and sort list, side by side (see CSS)
		let controls = doc.createElement('div');
		Foxtrick.addClass(controls, 'ft-flag-sort-label');

		let missingLabel = Foxtrick.createFeaturedElement(doc, module, 'label');
		Foxtrick.addClass(missingLabel, 'ft-flag-missing-label');
		let missing = doc.createElement('input');
		missing.type = 'checkbox';
		missing.checked = Foxtrick.Prefs.getBool(module.MISSING_PREF);
		missingLabel.append(missing, Foxtrick.L10n.getString('FlagCollectionSort.missingOnly'));
		controls.appendChild(missingLabel);

		// the label text above the list (see CSS), the list inside the label
		let label = Foxtrick.createFeaturedElement(doc, module, 'label');
		Foxtrick.addClass(label, 'ft-flag-list-label');
		controls.appendChild(label);
		label.textContent = Foxtrick.L10n.getString('FlagCollectionSort.sortBy');

		let select = Foxtrick.createFeaturedElement(doc, module, 'select');
		Foxtrick.addClass(select, 'ft-flag-sort');
		label.appendChild(select);

		// option value: '<grouping>.<sort>'
		for (let grouping of module.GROUPINGS) {
			let optgroup = doc.createElement('optgroup');
			optgroup.label = Foxtrick.L10n.getString('FlagCollectionSort.' + grouping);

			for (let sort of module.SORTS) {
				let option = doc.createElement('option');
				option.value = grouping + '.' + sort;
				option.dataset.label = Foxtrick.L10n.getString('FlagCollectionSort.' + sort);
				option.textContent = option.dataset.label;
				optgroup.appendChild(option);
			}

			select.appendChild(optgroup);
		}

		let grouping = Foxtrick.Prefs.getString(module.GROUPING_PREF);
		if (!module.GROUPINGS.includes(grouping))
			grouping = module.GROUPINGS[0];

		let sort = Foxtrick.Prefs.getString(module.SORT_PREF);
		if (!module.SORTS.includes(sort))
			sort = module.SORTS[0];

		select.value = grouping + '.' + sort;

		Foxtrick.listen(select, 'change', () => {
			let [newGrouping, newSort] = select.value.split('.');
			Foxtrick.Prefs.setString(module.GROUPING_PREF, newGrouping);
			Foxtrick.Prefs.setString(module.SORT_PREF, newSort);
			module._updateLabels(select);
			return module._sort(doc, box, select, missing);
		});

		Foxtrick.listen(missing, 'change', () => {
			Foxtrick.Prefs.setBool(module.MISSING_PREF, missing.checked);
			return module._sort(doc, box, select, missing);
		});

		// floated to the right side of the box header (see CSS)
		let header = box.querySelector('h2');
		if (header)
			header.before(controls);
		else
			box.prepend(controls);

		module._frameGroups(doc, box);

		module._updateLabels(select);

		module._sort(doc, box, select, missing).catch(Foxtrick.catch('FlagCollectionSort'));
	},

	/**
	 * Wrap each flag group (intro, flags and flag counter) in a framed container.
	 *
	 * The container is not marked as featured: its contents are Hattrick's.
	 *
	 * @param {document}    doc
	 * @param {HTMLElement} box
	 */
	_frameGroups: function(doc, box) {
		for (let { intro } of Foxtrick.Pages.FlagCollection.getFlagGroups(box)) {
			let last = intro.nextElementSibling;
			while (last && !last.matches('p, .flagCount'))
				last = last.nextElementSibling;

			// no counter: the end of the group is unknown
			if (!last || !last.matches('.flagCount'))
				continue;

			let frame = doc.createElement('div');
			Foxtrick.addClass(frame, 'ft-flag-group');
			intro.before(frame);

			while (frame.lastChild !== last)
				frame.append(frame.nextSibling);
		}
	},

	/**
	 * Get the full label of an option: '<grouping> – <sort>'
	 *
	 * @param  {HTMLOptionElement} option
	 * @return {string}
	 */
	_getFullLabel: function(option) {
		let optgroup = /** @type {HTMLOptGroupElement} */ (option.parentElement);
		return optgroup.label + ' – ' + option.dataset.label;
	},

	/**
	 * Show the full label on the selected option only,
	 * so that the closed list shows the grouping too.
	 *
	 * @param {HTMLSelectElement} select
	 */
	_updateLabels: function(select) {
		/** @type {NodeListOf<HTMLOptionElement>} */
		let options = select.querySelectorAll('optgroup > option');
		for (let option of options)
			option.textContent = option.selected ? this._getFullLabel(option) : option.dataset.label;
	},

	/**
	 * Sort flag groups of the box by the grouping and sort mode selected in select.
	 *
	 * Default grouping by name is applied synchronously,
	 * other modes wait for league data.
	 *
	 * @param  {document}          doc
	 * @param  {HTMLElement}       box
	 * @param  {HTMLSelectElement} select
	 * @param  {HTMLInputElement}  missing checkbox: show missing flags only
	 * @return {Promise<void>}
	 */
	_sort: function(doc, box, select, missing) {
		const module = this;

		let value = select.value;
		let [grouping, sort] = value.split('.');
		if (!module.SORTS.includes(sort))
			return Promise.resolve();

		let isTeams = sort !== 'name';
		let isContinent = grouping === 'continent';
		if (!isTeams && !isContinent) {
			module._apply(doc, box, grouping, sort, {}, missing.checked);
			return Promise.resolve();
		}

		return module._getLeagues(doc, isTeams).then((leagues) => {
			// another mode was selected in the meantime
			if (select.value !== value)
				return;

			Foxtrick.stopObserver(doc);
			try {
				module._apply(doc, box, grouping, sort, leagues, missing.checked);
			}
			finally {
				Foxtrick.startObserver(doc);
			}
		});
	},

	/**
	 * Get active teams and continent of each league.
	 *
	 * Active teams: CHPP worlddetails (stored for 24 h), then bundled data.
	 * Continent: bundled data, then CHPP for leagues missing in bundled data.
	 *
	 * @param  {document} doc
	 * @param  {boolean}  live retrieve CHPP data when stored data is missing or expired
	 * @return {Promise<Record<number, FlagLeagueInfo>>}
	 */
	_getLeagues: async function(doc, live) {
		const module = this;

		/** @type {FlagWorldData} */
		let stored = await Foxtrick.storage.get(module.STORAGE_KEY);

		if (live && Foxtrick.util.api.authorized()) {
			let age = stored ? Date.now() - stored.fetched : NaN;
			if (!(age >= 0 && age < Foxtrick.util.time.MSECS_IN_DAY)) {
				let fetched = await module._fetchWorldData(doc);
				if (fetched)
					stored = fetched;
			}
		}

		/**
		 * @param  {string} value
		 * @return {string}       null for unknown continents
		 */
		let getContinent = value => (module.CONTINENTS.some(([c]) => c === value) ? value : null);

		/** @type {Record<number, FlagLeagueInfo>} */
		let leagues = {};

		for (let [id, league] of Object.entries(Foxtrick.XMLData.League)) {
			let teams = parseInt(league.ActiveTeams, 10);
			leagues[id] = {
				teams: Number.isNaN(teams) ? null : teams,
				continent: getContinent(league.Continent),
			};
		}

		if (stored && stored.leagues) {
			for (let [id, [teams, continent]] of Object.entries(stored.leagues)) {
				let info = leagues[id];
				if (!info)
					leagues[id] = { teams, continent: getContinent(continent) };
				else if (teams != null)
					info.teams = teams;
			}
		}

		return leagues;
	},

	/**
	 * Retrieve CHPP worlddetails and store active teams and continent of each league.
	 *
	 * @param  {document} doc
	 * @return {Promise<FlagWorldData>} null on failure
	 */
	_fetchWorldData: function(doc) {
		const module = this;

		/** @type {CHPPParams} */
		let args = [['file', 'worlddetails'], ['version', '2.1']];

		let htNow = Foxtrick.util.time.getHTTimeStamp(doc) || Date.now();

		/** @type {CHPPOpts} */
		let opts = { cache: htNow + Foxtrick.util.time.MSECS_IN_DAY };

		return new Promise((resolve) => {
			Foxtrick.util.api.retrieve(doc, args, opts, (xml, errorText) => {
				if (!xml || errorText) {
					Foxtrick.log('FlagCollectionSort: worlddetails failed', errorText);
					resolve(null);
					return;
				}

				/** @type {Record<number, [number, string]>} */
				let leagues = {};

				for (let league of xml.getElementsByTagName('League')) {
					let id = xml.num('LeagueID', league);
					if (!id)
						continue;

					let teams = xml.num('ActiveTeams', league);
					let continent = xml.text('Continent', league);
					leagues[id] = [Number.isNaN(teams) ? null : teams, continent];
				}

				if (!Object.keys(leagues).length) {
					resolve(null);
					return;
				}

				/** @type {FlagWorldData} */
				let data = { fetched: Date.now(), leagues };
				Foxtrick.storage.set(module.STORAGE_KEY, data)
					.catch(Foxtrick.catch('FlagCollectionSort.store'));

				resolve(data);
			});
		});
	},

	/**
	 * Reorder flag groups of the box and update flag titles.
	 *
	 * @param {document}                       doc
	 * @param {HTMLElement}                    box
	 * @param {string}                         grouping one of GROUPINGS
	 * @param {string}                         sort     one of SORTS
	 * @param {Record<number, FlagLeagueInfo>} leagues
	 * @param {boolean}                        missingOnly hide collected flags
	 */
	// eslint-disable-next-line max-params
	_apply: function(doc, box, grouping, sort, leagues, missingOnly) {
		const module = this;
		const FlagCollection = Foxtrick.Pages.FlagCollection;

		for (let header of box.querySelectorAll('.ft-flag-continent'))
			header.remove();

		let isTeams = sort === 'activeTeamsAsc' || sort === 'activeTeamsDesc';
		let teamsText = Foxtrick.L10n.getString('FlagCollectionSort.activeTeams');
		let compare = module._getComparator(sort);

		for (let group of FlagCollection.getFlagGroups(box)) {
			/** @type {FlagItem[]} */
			let items = group.flags.map((flag) => {
				let img = flag.querySelector('img');
				let name = img ? img.alt : flag.textContent.trim();
				let info = leagues[FlagCollection.getLeagueId(flag)];
				let teams = info && info.teams != null ? info.teams : null;
				let continent = info && info.continent || null;
				let collected = FlagCollection.isCollected(flag);
				return { flag, img, name, teams, continent, collected };
			});

			for (let item of items) {
				item.flag.classList.toggle('ft-flag-hidden', missingOnly && item.collected);

				if (!item.img)
					continue;

				if (isTeams && item.teams !== null) {
					let count = teamsText.replace('%1', Foxtrick.formatNumber(item.teams, ' '));
					item.img.title = `${item.name} (${count})`;
				}
				else {
					item.img.title = item.name;
				}
			}

			module._updateCounter(group, items, missingOnly);

			// hidden flags are left after the visible ones
			if (missingOnly)
				items = items.filter(i => !i.collected);

			if (grouping === 'continent') {
				module._applyContinents(doc, group, items, leagues, compare, missingOnly);
				continue;
			}

			let sorted = [...items].sort(compare);
			FlagCollection.reorderGroup(group, sorted.map(i => i.flag));
		}
	},

	/**
	 * Show the number of missing flags instead of collected ones in HT's counter
	 * of a flag group ('85 of 156 flags.') or restore HT's text.
	 *
	 * The text is left alone if it does not contain the number of collected flags.
	 * In a complete collection both numbers are equal and their order depends on
	 * the language, so the text is replaced with '<missing>/<all>'.
	 *
	 * @param {FlagGroup}  group
	 * @param {FlagItem[]} items       all flags of the group
	 * @param {boolean}    missingOnly
	 */
	_updateCounter: function(group, items, missingOnly) {
		let frame = group.intro.closest('.ft-flag-group');
		/** @type {HTMLElement} */
		let counter = frame && frame.querySelector('.flagCount strong');
		if (!counter || counter.childElementCount)
			return;

		if (!counter.dataset.htText)
			counter.dataset.htText = counter.textContent;

		let text = counter.dataset.htText;
		if (missingOnly) {
			let collected = items.filter(i => i.collected).length;
			let missing = items.length - collected;
			let parts = text.split(new RegExp(`(?<!\\d)${collected}(?!\\d)`));
			text = parts.length > 2 ? `${missing}/${items.length}` : parts.join(String(missing));
		}

		if (counter.textContent !== text)
			counter.textContent = text;
	},

	/**
	 * Get a flag item comparator for a sort mode.
	 *
	 * Active teams: flags with unknown count last in both directions,
	 * ties by name.
	 *
	 * @param  {string} sort one of SORTS
	 * @return {(a: FlagItem, b: FlagItem) => number}
	 */
	_getComparator: function(sort) {
		let byName = this._byName;
		if (sort !== 'activeTeamsAsc' && sort !== 'activeTeamsDesc')
			return byName;

		let dir = sort === 'activeTeamsAsc' ? 1 : -1;
		return (a, b) => Number(a.teams === null) - Number(b.teams === null) ||
			dir * (a.teams - b.teams) || byName(a, b);
	},

	/**
	 * Reorder a flag group by continent and add continent headers.
	 *
	 * @param {document}                               doc
	 * @param {FlagGroup}                              group
	 * @param {FlagItem[]}                             items
	 * @param {Record<number, FlagLeagueInfo>}         leagues
	 * @param {(a: FlagItem, b: FlagItem) => number}   compare order within a continent
	 * @param {boolean}                                missingOnly count missing flags instead of collected
	 */
	// eslint-disable-next-line max-params
	_applyContinents: function(doc, group, items, leagues, compare, missingOnly) {
		const module = this;

		let allLeagues = Object.values(leagues);

		/** @type {{ label: string, items: FlagItem[] }[]} */
		let sections = module.CONTINENTS.map(([continent, key]) => {
			let name = Foxtrick.L10n.getString('FlagCollectionSort.continent.' + key);
			let flags = items.filter(i => i.continent === continent).sort(compare);
			let total = allLeagues.filter(l => l.continent === continent).length;
			let count = flags.filter(i => i.collected !== missingOnly).length;
			return { label: `${name} (${count}/${total})`, items: flags };
		});

		let unknown = items.filter(i => i.continent === null).sort(compare);
		sections.push({ label: Foxtrick.L10n.getString('status.unknown'), items: unknown });
		sections = sections.filter(s => s.items.length);

		let flags = [];
		for (let section of sections)
			flags.push(...section.items.map(i => i.flag));

		Foxtrick.Pages.FlagCollection.reorderGroup(group, flags);

		for (let section of sections) {
			let header = Foxtrick.createFeaturedElement(doc, module, 'div');
			Foxtrick.addClass(header, 'ft-flag-continent');
			header.textContent = section.label;
			section.items[0].flag.before(header);
		}
	},

	/**
	 * Compare flag items by country name
	 *
	 * @param  {FlagItem} a
	 * @param  {FlagItem} b
	 * @return {number}
	 */
	_byName: function(a, b) {
		return a.name.localeCompare(b.name);
	},
};

/**
 * @typedef FlagLeagueInfo
 * @prop {number} teams     active teams, null if unknown
 * @prop {string} continent one of CONTINENTS, null if unknown
 */
/**
 * @typedef FlagWorldData stored CHPP worlddetails excerpt
 * @prop {number} fetched timestamp
 * @prop {Record<number, [number, string]>} leagues [ActiveTeams, Continent] by league ID
 */
/**
 * @typedef FlagItem
 * @prop {HTMLAnchorElement} flag
 * @prop {HTMLImageElement}  img
 * @prop {string}            name
 * @prop {number}            teams     null if unknown
 * @prop {string}            continent null if unknown
 * @prop {boolean}           collected
 */
