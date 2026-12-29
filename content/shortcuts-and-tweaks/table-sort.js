/**
* sortTable.js
* sorting of HT-ML tables
* @author convinced, LA-MJ
*/

'use strict';

Foxtrick.modules.TableSort = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.SHORTCUTS_AND_TWEAKS,
	PAGES: ['all'],
	NICE: 10, // after anythig that adds or changes tables
	CSS: Foxtrick.InternalPath + 'resources/css/tableSort.css',

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		/**
		 * parse number, ignoring spaces, thousands separators and enclosing parentheses
		 * @param  {string} text
		 * @return {number}
		 */
		var toNum = function(text) {
			let num = text.replace(/\u202d|&nbsp;|\s+/g, '')
			              .replace(/^\((.*)\)$/, '$1')
			              .replace(/^\u2212/, '-');

			// repeated separators mark thousands, a single comma is a decimal one
			if (/^-?\d{1,3}(,\d{3}){2,}(\.\d+)?$/.test(num))
				num = num.replace(/,/g, '');
			else if (/^-?\d{1,3}(\.\d{3}){2,}(,\d+)?$/.test(num))
				num = num.replace(/\./g, '').replace(/,/, '.');
			else
				num = num.replace(/,/, '.');

			return parseFloat(num);
		};

		/** @type {Listener<HTMLTableCellElement,MouseEvent>} */
		// eslint-disable-next-line complexity
		var doSort = function(ev) {
			try {
				// let links inside header cells (e.g. info icons) do their own thing
				let target = /** @type {Element} */ (ev.target);
				if (target && typeof target.closest === 'function' && target.closest('a'))
					return;

				// eslint-disable-next-line consistent-this, no-invalid-this
				var thisTh = this;

				// find table header cell if click was on some inner span or img
				thisTh = thisTh.closest('th');

				// get the column (index) and row(sort_start).
				// there had been tables with multiple head rows. thus goto whole table
				var table = thisTh.closest('table');
				var row = /** @type {HTMLTableRowElement} */ (thisTh.parentElement);
				var sortStart = row.rowIndex;

				// this tracks cells before thisTh
				let before = [...row.cells].slice(0, thisTh.cellIndex);
				const index = before.map(c => c.colSpan).reduce((s, c) => s + c, 0);

				var tdIndex = index; // will be adjusted as needed

				// Foxtrick.log('sortStart:', sortStart, 'index:', index);

				// determine sort direction
				var direction = thisTh.hasAttribute('sort-asc') ? 1 : -1;
				if (String(index) == table.getAttribute('lastSortIndex')) {
					if (direction == 1)
						thisTh.removeAttribute('sort-asc');
					else
						thisTh.setAttribute('sort-asc', 'true');
					direction *= -1;
				}
				table.setAttribute('lastSortIndex', String(index));

				// get text to sort by. first try textContent, then title, then alt
				/**
				 * @param  {HTMLTableCellElement} el
				 * @return {string}
				 */
				var getText = function(el) {
					// HT rating web component: sort by rating rather than stamina tooltip
					let rating = el.querySelector('hattrick-rating[rating]');
					if (rating)
						return rating.getAttribute('rating').trim();

					var text = el.textContent.trim();
					if (text == '') {
						for (let att of ['title', 'alt']) {
							text = el.getAttribute(`${att}`) ? el.getAttribute(`${att}`).trim() : '';
							if (text != '')
								break;
							// check descendent nodes
							let tEl = el.querySelector(`[${att}]`);
							if (tEl)
								text = tEl.getAttribute(`${att}`).trim();
							if (text != '')
								break;
						}
					}
					// placeholders for missing values count as empty
					return /^[-\u2013?]$/.test(text) ? '' : text;
				};

				const MIN_AGE = 15;
				const MAX_AGE_DAYS = 111;

				var isNum = true, isAge = true, isAgeParent = true, isYouthSkill = true,
					isOrdinal = true, isDate = true, isSkill = true;

				if (table.rows.length <= sortStart + 1)
					return;

				var numCols = table.rows[sortStart + 1].cells.length;
				var i = sortStart + 1;
				for (; i < table.rows.length; ++i) {
					let row = table.rows[i];

					// if numCols change, we are at the bottom with
					// nonsortable entries (eg transfercompare)
					if (numCols != row.cells.length)
						break;

					// this is to handle cases where THs and TDs have different colSpans
					// usually td.colSpan <= th.colSpan for all columns but this is not required
					tdIndex = index;
					for (let j = 0; j < tdIndex && j < numCols; ++j) {
						let offset = row.cells[j].colSpan - 1;
						tdIndex -= offset;
					}
					tdIndex = Math.min(tdIndex, numCols - 1);

					// get sorting format
					let cell = row.cells[tdIndex];
					if (!cell)
						continue;

					let inner = getText(cell);
					if (inner) {
						if (isNaN(toNum(inner)))
							isNum = false;
						if (!/^(-|\d)\/(-|\d)$/.test(inner))
							isYouthSkill = false;
						if (!/^\d+\W\(\d+\)$/.test(inner))
							isAgeParent = false;
						// years.days, as opposed to decimals
						let age = inner.match(/^(\d+)\.(\d+)$/);
						if (!age || Number(age[1]) < MIN_AGE || Number(age[2]) > MAX_AGE_DAYS)
							isAge = false;
						if (!/^\d+\.(?!\d)/.test(inner))
							isOrdinal = false;
						if (!Foxtrick.util.time.getDateFromText(inner))
							isDate = false;
						if (!/lt=skillshort&amp;ll=\d+/.test(cell.innerHTML))
							isSkill = false;
					}
				}
				var sortEnd = i;

				// Foxtrick.log('sort end: ',sort_end);

				// rows to be sorted
				var rows = [];
				for (let i = sortStart + 1; i < sortEnd; ++i)
					rows.push(table.rows[i]);

				// don't sort single rows
				if (rows.length <= 1)
					return

				/**
				 * @param  {HTMLTableRowElement} a
				 * @param  {HTMLTableRowElement} b
				 * @return {number}
				 */
				// eslint-disable-next-line complexity
				var cmp = function(a, b) {
					var lastSort = Number(a.getAttribute('lastSort')) -
						Number(b.getAttribute('lastSort'));

					var aCell = a.cells[tdIndex];
					var bCell = b.cells[tdIndex];

					if (aCell.innerHTML === bCell.innerHTML)
						return lastSort;

					var aContent = getText(aCell);
					var bContent = getText(bCell);

					// place empty cells at the bottom
					if (!aContent && !bContent)
						return lastSort;
					if (aContent === '' || aContent == null)
						return 1;
					if (bContent === '' || bContent == null)
						return -1;

					/* eslint-disable no-magic-numbers */
					if (isSkill) {
						aContent = aCell.innerHTML.match(/lt=skillshort&amp;ll=(\d+)/)[1];
						bContent = bCell.innerHTML.match(/lt=skillshort&amp;ll=(\d+)/)[1];
						return direction * (parseFloat(bContent) - parseFloat(aContent));
					}
					else if (isDate) {
						let date1 = Foxtrick.util.time.getDateFromText(aContent);
						let date2 = Foxtrick.util.time.getDateFromText(bContent);
						return direction * (date2.getTime() - date1.getTime());
					}
					else if (isYouthSkill) {
						let aMatch = aContent.replace(/-/g, '0').match(/^(\d)\/(\d)$/);
						let aVal = parseFloat(aMatch[1]) * 18 + parseFloat(aMatch[2]) * 2 +
							(aCell.getElementsByTagName('strong').length == 0 ? 0 : 1);
						let bMatch = bContent.replace(/-/g, '0').match(/^(\d)\/(\d)$/);
						let bVal = parseFloat(bMatch[1]) * 18 + parseFloat(bMatch[2]) * 2 +
							(bCell.getElementsByTagName('strong').length == 0 ? 0 : 1);
						return direction * (bVal - aVal);
					}
					else if (isAge) {
						let aMatch = aContent.match(/^(\d+)\.(\d+)$/);
						let aVal = parseInt(aMatch[1], 10) * 1000 + parseInt(aMatch[2], 10);
						let bMatch = bContent.match(/^(\d+)\.(\d+)$/);
						let bVal = parseInt(bMatch[1], 10) * 1000 + parseInt(bMatch[2], 10);
						return direction * (aVal - bVal);
					}
					else if (isAgeParent) {
						let aMatch = aContent.match(/^(\d+)\W\((\d+)\)$/);
						let aVal = parseInt(aMatch[1], 10) * 1000 + parseInt(aMatch[2], 10);
						let bMatch = bContent.match(/^(\d+)\W\((\d+)\)$/);
						let bVal = parseInt(bMatch[1], 10) * 1000 + parseInt(bMatch[2], 10);
						return direction * (aVal - bVal);
					}
					else if (isOrdinal) {
						let aVal = parseInt(aContent.match(/^(\d+)\./)[1], 10);
						let bVal = parseInt(bContent.match(/^(\d+)\./)[1], 10);
						return direction * (aVal - bVal);
					}
					else if (isNum) {
						let aVal = toNum(aContent);
						let bVal = toNum(bContent);
						aVal = isNaN(aVal) ? lastSort : aVal;
						bVal = isNaN(bVal) ? lastSort : bVal;
						if (aVal === bVal)
							return lastSort;

						return direction * (aVal - bVal);
					}
					/* eslint-enable no-magic-numbers */

					// sort string
					// always sort by ascending order
					// natural order: numbers inside text compared numerically
					let natural = { numeric: true };
					return direction * aContent.localeCompare(bContent, undefined, natural);
				};

				// sort them
				rows.sort(cmp);

				// reset odd/even styles
				if (Foxtrick.hasClass(rows[0], 'odd') || Foxtrick.hasClass(rows[0], 'even')) {
					rows.forEach((el, index) => {
						Foxtrick.removeClass(el, 'odd');
						Foxtrick.removeClass(el, 'even');
						Foxtrick.addClass(el, index % 2 == 0 ? 'odd' : 'even');
					});
				}

				// insert sorted rows
				// keep non-sortable trailing rows (eg league message) at the bottom
				let parent = rows[0].parentNode;
				let after = table.rows[sortEnd] || null;
				if (after && after.parentNode != parent)
					after = null;
				for (let row of rows)
					parent.insertBefore(row, after);
			}
			catch (e) {
				Foxtrick.log(e);
			}
		};

		/** @param {Iterable<HTMLTableElement>} tables */
		var bindTables = function(tables) {
			for (let table of tables) {
				if (table.id == 'ft_skilltable' || Foxtrick.hasClass(table, 'tablesorter'))
					continue;

				let ths = table.querySelectorAll('th');
				for (let th of ths) {
					// already bound: prevents double listeners on re-run
					if (th.dataset.ftTableSort)
						continue;

					if (!th.hasAttribute('ht-orderable-by') &&
					    th.querySelectorAll('input').length === 0 &&
					    th.querySelectorAll('a[href]').length === 0 &&
					    !Foxtrick.hasClass(th, 'header')) { // ht sorting

						th.dataset.ftTableSort = '1';
						Foxtrick.makeFeaturedElement(th, module);
						Foxtrick.onClick(th, doSort);
					}
				}
			}
		};

		/** @type {NodeListOf<HTMLTableElement>} */
		var tables;
		if (Foxtrick.isPage(doc, 'forumViewThread'))
			tables = doc.querySelectorAll('.htMlTable');
		else
			tables = doc.querySelectorAll('#mainBody table');

		bindTables(tables);
	},

	/** @param {document} doc */
	change: function(doc) {
		// player history tabs are replaced by postback
		if (Foxtrick.isPage(doc, 'playerDetails'))
			this.run(doc);
	},
};
