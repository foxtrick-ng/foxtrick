/**
 * Transfer list filters
 * @author kolmis, bummerland, LA-MJ
 */

'use strict';

Foxtrick.modules.TransferSearchFilters = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['transferSearchForm'],
	CSS: Foxtrick.InternalPath + 'resources/css/transfer-search-filters.css',

	/** @param {document} doc */
	run: function(doc) {
		// do not modify the mappings - the keys are stored in preferences
		var MAIN = Foxtrick.getMainIDPrefix();
		var FTPRE = 'FoxtrickTransferSearchResultFilters';

		/**
		 * @typedef TransferSearchFilterInput
		 * @prop {string} $
		 * @prop {{ $: string, range: [number, number]}} [check]
		 */

		/**
		 * @type {Record<string, TransferSearchFilterInput>}
		 */
		var backwardCompatibleCodes = {
			// _01: MAIN + 'ddlDeadline',
			_02: { $: `#${MAIN}ddlAgeMin` },
			_03: { $: `#${MAIN}ddlAgeMax` },

			_04: { $: `#${MAIN}ddlSkill1` },
			_05: { $: `#${MAIN}ddlSkill1Min` },
			_06: { $: `#${MAIN}ddlSkill1Max` },
			_07: { $: `#${MAIN}ddlSkill2` },
			_08: { $: `#${MAIN}ddlSkill2Min` },
			_09: { $: `#${MAIN}ddlSkill2Max` },
			_10: { $: `#${MAIN}ddlSkill3` },
			_11: { $: `#${MAIN}ddlSkill3Min` },
			_12: { $: `#${MAIN}ddlSkill3Max` },
			_13: { $: `#${MAIN}ddlSkill4` },
			_14: { $: `#${MAIN}ddlSkill4Min` },
			_15: { $: `#${MAIN}ddlSkill4Max` },

			_16: {
				$: `#${MAIN}ddlSpecialty`,
				check: {
					$: `#${MAIN}chkSpecialty`,
					// eslint-disable-next-line no-magic-numbers
					range: [0, 9],
				},
			},

			_90: { $: `#${MAIN}chkSpecialty0` },
			_91: { $: `#${MAIN}chkSpecialty1` },
			_92: { $: `#${MAIN}chkSpecialty2` },
			_93: { $: `#${MAIN}chkSpecialty3` },
			_94: { $: `#${MAIN}chkSpecialty4` },
			_95: { $: `#${MAIN}chkSpecialty5` },
			_96: { $: `#${MAIN}chkSpecialty6` },

			// _97: { $: `#${MAIN}chkSpecialty7` },
			_98: { $: `#${MAIN}chkSpecialty8` },


			// _17: MAIN + 'ddlZone',

			_18: { $: `#${MAIN}ddlBornIn` },
			_19: { $: `#${MAIN}txtTSIMin_text` },
			_20: { $: `#${MAIN}txtTSIMin_Value` },

			// _21: MAIN + 'txtTSIMin_ClientState',
			_22: { $: `#${MAIN}txtTSIMax_text` },
			_23: { $: `#${MAIN}txtTSIMax_Value` },

			// _24: MAIN + 'txtTSIMax_ClientState',
			_25: { $: `#${MAIN}txtBidMin_text` }, // deprecated
			_26: { $: `#${MAIN}txtBidMin_Value` }, // deprecated

			// _27: MAIN + 'txtBidMin_ClientState',
			_28: { $: `#${MAIN}txtBidMax_text, #${MAIN}txtBidMax` },
			_29: { $: `#${MAIN}txtBidMax_Value` }, // deprecated

			// _30: MAIN + 'txtBidMax_ClientState',
			_31: { $: `#${MAIN}ddlGlobalSkillMax` },
			_32: { $: `#${MAIN}chkUseGlobalMax` },
			_33: { $: `#${MAIN}ddlAgeDaysMin` },
			_34: { $: `#${MAIN}ddlAgeDaysMax` },

			// ctl00_ctl00_CPContent_CPMain_rdSort_0
			// ctl00$ctl00$CPContent$CPMain$rdSort

			_51: { $: `#${FTPRE}_hideBruised_check` },
			_52: { $: `#${FTPRE}_hideInjured_check` },
			_53: { $: `#${FTPRE}_hideSuspended_check` },

			// _55: { $: `#${FTPRE}_days_min` },
			// _56: { $: `#${FTPRE}_days_max` },

			_57: { $: `#${FTPRE}_Skills_form_min` },
			_58: { $: `#${FTPRE}_Skills_form_max` },
			_59: { $: `#${FTPRE}_hideOrdinary_check` }, // deprecated

			_60: { $: `#${MAIN}ddlSkillSearchType` },
			_61: { $: `#${MAIN}ddlContinent` },
			_62: { $: `#${MAIN}txtSalaryMin` },
			_63: { $: `#${MAIN}txtSalaryMax` },
			_64: { $: `#${MAIN}txtTransferCompareAvgMin` },
			_65: { $: `#${MAIN}txtTransferCompareAvgMax` },
		};
		var NAME_PROMPT = Foxtrick.L10n.getString('TransferSearchFilters.enterName');
		var NAME_EXISTS = Foxtrick.L10n.getString('Filters.nameExists');
		var DELETE_PROMPT = Foxtrick.L10n.getString('TransferSearchFilters.deleteFilter.ask');

		// HT resets other fields when these change, so they must be filled first
		const FILL_FIRST = ['_60', '_61'];

		/**
		 * Show the row of an additional skill (2-4) if HT keeps it hidden
		 * @param {string} num
		 */
		var showSkillRow = function(num) {
			let row = doc.getElementById(`trSkill${num}`);
			if (!row || doc.defaultView.getComputedStyle(row).display != 'none')
				return;

			let add = doc.getElementById(`lnkAddSkill${num}`);
			add && add.click();
		};

		/**
		 * @param  {string} xmlId
		 * @param  {string} [value]
		 * @return {HTMLInputElement[]}
		 */
		// eslint-disable-next-line complexity
		var findFormElements = function(xmlId, value) {
			/** @type { HTMLElement[]} */
			let more = [];

			let main = doc.getElementById(xmlId);
			if (!main) {
				let input = backwardCompatibleCodes[xmlId];
				if (typeof input != 'undefined') {
					main = doc.querySelector(input.$);
					if (!main && input.check && typeof value != 'undefined') {
						let [start, end] = input.check.range;
						for (let num of Foxtrick.range(start, end)) {
							/** @type {HTMLInputElement} */
							let el = doc.querySelector(`${input.check.$}${num}`);
							el && more.push(el);
						}
					}
				}
			}

			if (main)
				more.unshift(main);

			return /** @type {HTMLInputElement[]} */ (more);
		};

		/**
		 * Ask for a filter name until it is free or the prompt is cancelled
		 * @param  {Window}                    win
		 * @param  {string}                    current name offered in the prompt
		 * @param  {function(string): boolean} isTaken
		 * @return {string}                    null if empty, cancelled or unchanged
		 */
		var askName = function(win, current, isTaken) {
			let name = win.prompt(NAME_PROMPT, current);
			while (name && name !== current && isTaken(name))
				name = win.prompt(`${NAME_EXISTS}\n${NAME_PROMPT}`, name);

			return name && name !== current ? name : null;
		};

		/**
		 * Escape text for use in filter XML
		 * @param  {string} text
		 * @return {string}
		 */
		var escapeXML = function(text) {
			return text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
		};

		/**
		 * Serialize current form state to filter XML
		 * @return {string}
		 */
		var serializeForm = function() {
			var formString = '<root>';
			for (let i in backwardCompatibleCodes) {
				let [el] = findFormElements(i);
				if (!el) {
					formString += '<elem>';
					formString += '<name>' + i + '</name>';
					formString += '<value></value>';
					formString += '</elem>';
					continue;
				}

				if (el.type != 'radio' && el.type != 'checkbox') {
					if (/\{/.test(el.value)) {
						// don't save hidden imputs
						continue;
					}

					formString += '<elem>';
					formString += '<name>' + i + '</name>';
					formString += '<value>' + escapeXML(el.value) + '</value>';
					formString += '</elem>';
				}

				if (el.type == 'checkbox') {
					formString += '<elem>';
					formString += '<name>' + i + '</name>';
					formString += '<value>' + el.checked + '</value>';
					formString += '</elem>';
				}
			}
			formString += '</root>';
			return formString;
		};

		/**
		 * name of the currently selected (loaded) filter
		 * @type {string}
		 */
		var activeFilter = null;

		/**
		 * Mark filter as active: bold name + save button
		 * @param {string} name
		 */
		var setActiveFilter = function(name) {
			activeFilter = name;
			let table = doc.getElementById('ft-transfer-search-filter-table');
			if (!table)
				return;

			for (let row of table.querySelectorAll('tr'))
				row.classList.toggle('ft-filter-active', row.id === `filter_${name}`);
		};

		/**
		 * @param {HTMLElement} table
		 * @param {string} name
		 */
		var addFilter = function(table, name) {
			/** @type {Listener<HTMLElement,MouseEvent>} */
			// eslint-disable-next-line complexity
			var fillForm = function() {
				/** @type {string} */
				var filter;

				/** @type {XMLDocument} */
				var obj;
				try {
					// eslint-disable-next-line consistent-this, no-invalid-this
					var target = this;

					filter = target.dataset.filter;
					setActiveFilter(name);

					// parse it
					var dp = new target.ownerDocument.defaultView.DOMParser();
					obj = dp.parseFromString(filter, 'text/xml');

					let elems = [...obj.firstChild.childNodes];
					let isFirst = child => FILL_FIRST.includes(child.childNodes[0].textContent);
					let ordered = [
						...elems.filter(isFirst),
						...elems.filter(child => !isFirst(child)),
					];

					for (let child of ordered) {
						let id = child.childNodes[0].textContent;

						let value = '';
						if (child.childNodes[1].childNodes.length > 0)
							value = child.childNodes[1].textContent;

						// must be visible before the values are set
						let skillType = /ddlSkill([2-4])$/.exec((backwardCompatibleCodes[id] || {}).$);
						if (skillType && value && value != '-1')
							showSkillRow(skillType[1]);

						// set the value in form
						let els = findFormElements(id, value);
						if (els.length > 1) {
							if (Number.isNaN(parseInt(value, 10)))
								continue;

							for (let el of els) {
								el.checked = String(el.id.match(/\d$/)) == value;
								if (el.checked)
									el.setAttribute('checked', 'checked');
								else
									el.removeAttribute('checked');
							}

							continue;
						}

						let [el] = els;
						if (!el)
							continue;

						if (el.type != 'radio') {
							el.value = value;

							if (el instanceof HTMLSelectElement && el.selectedIndex == -1)
								el.selectedIndex = 0;
						}

						if (el.type == 'checkbox') {
							el.checked = value === 'true';
							if (el.checked)
								el.setAttribute('checked', 'checked');
							else
								el.removeAttribute('checked');

						}

						el.disabled = false;
						el.dispatchEvent(new Event('change'));
					}
				}
				catch (e) {
					Foxtrick.log(e);
					Foxtrick.log('filter-name:', filter);
					Foxtrick.log('filter-obj:', obj);
				}
			};

			/** @type {Listener<HTMLElement,MouseEvent>} */
			var deleteFilter = function() {
				// eslint-disable-next-line consistent-this, no-invalid-this
				var target = this;

				if (Foxtrick.confirmDialog(DELETE_PROMPT)) {
					Foxtrick.Prefs.delListPref('transferfilterlist', target.dataset.msg);
					Foxtrick.Prefs.deleteValue(fName);
					let el = doc.getElementById('filter_' + target.dataset.msg);
					if (el)
						el.remove();
					if (activeFilter === target.dataset.msg)
						activeFilter = null;
				}
			};

			let fName = `transferfilter.${name}`;
			var filter = Foxtrick.Prefs.getString(fName);
			if (!filter) {
				fName = encodeURI(fName);
				filter = Foxtrick.Prefs.getString(fName);
				if (!filter)
					return;
			}

			/** @type {Listener<HTMLElement,MouseEvent>} */
			var saveFilter = function() {
				try {
					let xml = serializeForm();
					Foxtrick.Prefs.setString(fName, xml);
					link.dataset.filter = xml;
				}
				catch (e) {
					Foxtrick.log(e);
				}
			};

			/** @type {Listener<HTMLElement,MouseEvent>} */
			var renameFilter = function(ev) {
				try {
					let list = Foxtrick.Prefs.getList('transferfilterlist');
					let index = list.indexOf(name);
					let xml = Foxtrick.Prefs.getString(fName);
					if (index == -1 || !xml)
						return;

					let newName = askName(ev.view, name, n => list.includes(n));
					if (!newName)
						return;

					Foxtrick.Prefs.deleteValue(fName);
					Foxtrick.Prefs.setString(`transferfilter.${newName}`, xml);
					list[index] = newName;
					Foxtrick.Prefs.populateList('transferfilterlist', list);

					// rebuild the row in place
					addFilter(table, newName);
					tr.replaceWith(table.lastElementChild);

					if (activeFilter === name)
						setActiveFilter(newName);
				}
				catch (e) {
					Foxtrick.log(e);
				}
			};

			var tr = doc.createElement('tr');
			tr.id = `filter_${name}`;
			table.appendChild(tr);

			var tdRename = doc.createElement('td');
			var tdName = doc.createElement('td');
			var tdSave = doc.createElement('td');
			var tdRemove = doc.createElement('td');
			tr.appendChild(tdRename);
			tr.appendChild(tdName);
			tr.appendChild(tdSave);
			tr.appendChild(tdRemove);

			var renamer = doc.createElement('div');
			renamer.className = 'ft-filter-rename';
			renamer.textContent = '\u270E';
			renamer.title = NAME_PROMPT;
			Foxtrick.onClick(renamer, renameFilter);
			tdRename.appendChild(renamer);

			var saver = doc.createElement('div');
			saver.className = 'ft-filter-save';
			saver.title = Foxtrick.L10n.getString('button.save');
			Foxtrick.onClick(saver, saveFilter);
			tdSave.appendChild(saver);

			var link = doc.createElement('a');
			link.className = 'ft-link';
			Foxtrick.onClick(link, fillForm);
			link.textContent = name;
			link.dataset.filter = filter;
			tdName.appendChild(link);

			var remover = doc.createElement('div');
			remover.className = 'foxtrickRemove';
			remover.title = Foxtrick.L10n.getString('button.remove');
			remover.dataset.msg = name;
			Foxtrick.onClick(remover, deleteFilter);
			tdRemove.appendChild(remover);
		};

		/** @type {Listener<HTMLElement,MouseEvent>} */
		var addNewFilter = function(ev) {
			try {
				let isTaken = name => !!doc.getElementById(`filter_${name}`);
				let filtername = askName(ev.view, '', isTaken);
				if (!filtername)
					return;

				Foxtrick.Prefs.setString('transferfilter.' + filtername, serializeForm());
				Foxtrick.Prefs.addPrefToList('transferfilterlist', filtername);
				let table = doc.getElementById('ft-transfer-search-filter-table');
				if (table)
					addFilter(table, filtername);

				// the form now matches the new filter
				setActiveFilter(filtername);
			}
			catch (e) {
				Foxtrick.log(e);
			}
		};

		let ownBoxBody = doc.createElement('div');
		let header = Foxtrick.L10n.getString('TransferSearchFilters.boxheader');

		// add link
		let addlink = Foxtrick.createFeaturedElement(doc, this, 'a');
		addlink.id = 'ft-transfer-search-filter-new';
		addlink.className = 'ft-link';
		Foxtrick.onClick(addlink, addNewFilter);
		addlink.textContent = Foxtrick.L10n.getString('TransferSearchFilters.saveFilter');
		ownBoxBody.appendChild(addlink);

		let namelist = Foxtrick.Prefs.getList('transferfilterlist');
		namelist.sort();
		let table = Foxtrick.createFeaturedElement(doc, this, 'table');
		table.id = 'ft-transfer-search-filter-table';

		for (let filter of namelist)
			addFilter(table, filter);

		ownBoxBody.appendChild(table);
		Foxtrick.addBoxToSidebar(doc, header, ownBoxBody, -1);
	},
};
