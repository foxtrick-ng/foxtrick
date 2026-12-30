/**
 * Changes ratings to the 0-20 range
 * @author convincedd
 */

'use strict';

Foxtrick.modules.RatingsDisplay = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['statsSeries', 'statsCountry', 'match'],

	RADIO_OPTIONS: ['DenominationsRange', 'HatStats', 'HTSums'],
	NICE: 1, // after ratings modules: ratings, att-vs-def, htms-prediction

	/** @param {document} doc */
	run: function(doc) {
		const module = this;

		// denominations display style
		const DISPLAY_DENOM = Foxtrick.Prefs.getInt('module.RatingsDisplay.value') === 0;

		// hatstats style = module.RatingsDisplay.value == 1
		const DISPLAY_HS = Foxtrick.Prefs.getInt('module.RatingsDisplay.value') === 1;
		const SUBSECTOR_CT = 3;

		var doMatchReport = function() {
			if (Foxtrick.Pages.Match.isPrematch(doc))
				return;

			let table = Foxtrick.Pages.Match.getRatingsTable(doc);
			if (!table || Foxtrick.Pages.Match.isWalkOver(table))
				return;

			/** @type {HTMLTableElement} */
			let averageTable = doc.querySelector('.miscRatings');
			let rows = Foxtrick.concat(table.rows, averageTable ? averageTable.rows : []);

			const AVERAGE_ROWS = ['mid', 'def', 'att', 'total'];

			Foxtrick.forEach(function(row, i, rows) {

				/**
				 * @param {HTMLTableCellElement} textTd
				 * @param {HTMLTableCellElement} valueTd
				 */
				var convertHTSums = function(textTd, valueTd) {
					// skip labels, headers, FT ratings etc
					if (!valueTd)
						return;

					// skip tactics level
					let link = textTd.querySelector('a');
					if (!link || textTd.textContent.trim() == link.textContent.trim())
						return;

					Foxtrick.addClass(valueTd, 'ft-dummy');

					let val = parseInt(valueTd.textContent, 10);

					if (DISPLAY_DENOM) {
						valueTd.textContent = Foxtrick.Math.hsToFloat(val, true).toFixed(2);
						return;
					}
					if (DISPLAY_HS) {
						if (i === 1 || averageTable && i >= rows.length - AVERAGE_ROWS.length) {
							// midfield and averages
							val *= SUBSECTOR_CT;
						}
					}
					valueTd.textContent = String(val);
				};

				let [_, homeText, awayText, homeValue, awayValue] = row.cells;
				convertHTSums(homeText, homeValue);
				convertHTSums(awayText, awayValue);
			}, rows);
		};

		// series stats
		// e.g.: /World/Series/Stats.aspx?LeagueLevelUnitID=25&TeamID=11598
		var doSeriesStats = function() {
			if (doc.querySelector('[role="alert"]'))
				return;

			let mainBody = doc.getElementById('mainBody');

			const COLUMNS = 4; // total, def, mid, att

			/**
			 * Average of the available ratings, null if there are none
			 *
			 * @param  {number[]} values
			 * @return {number}
			 */
			var getAverage = function(values) {
				if (!values.length)
					return null;

				return values.reduce((sum, val) => sum + val, 0) / values.length;
			};

			/**
			 * Like Foxtrick.Math.hsToFloat but keeps the fraction of an average
			 *
			 * @param  {number} avg
			 * @return {number}
			 */
			var averageToDenom = function(avg) {
				const SUBLEVELS = 4;
				return avg ? (avg - 1) / SUBLEVELS + 1 : 0;
			};

			var addRatingsAvgs = function() {
				let ratingsTable = mainBody.querySelector('table');
				if (!ratingsTable)
					return;

				/** @type {number[][]} */
				let ratingsMax = Array.from({ length: COLUMNS }, () => []);
				/** @type {number[][]} */
				let ratingsAvg = Array.from({ length: COLUMNS }, () => []);

				const MID_VS_ATT_DEF = 3;
				const SECTION_COUNT = 3;
				const ATT_DEF_FACTOR = SECTION_COUNT * MID_VS_ATT_DEF;
				const MID_FACTOR = ATT_DEF_FACTOR / MID_VS_ATT_DEF;

				Foxtrick.forEach(function(row) {
					Foxtrick.forEach(function(cell, j) {
						Foxtrick.addClass(cell, 'ft-dummy');

						// total weighs 9 (3 x def, 3 x mid, 3 x forward), individual cells 3
						let factor = j === 0 ? ATT_DEF_FACTOR : MID_FACTOR;

						/**
						 * @param {Element}  el
						 * @param {number[]} ratings
						 */
						let convert = function(el, ratings) {
							let val = el ? parseInt(el.textContent, 10) : NaN;
							if (isNaN(val)) {
								// no rating, does not count towards the average
								return;
							}

							ratings.push(val);

							if (DISPLAY_DENOM)
								el.textContent = Foxtrick.Math.hsToFloat(val, true).toFixed(2);
							else if (DISPLAY_HS)
								el.textContent = String(val * factor);
						};

						convert(cell.querySelector('a'), ratingsMax[j]);
						convert(cell.querySelectorAll('span')[1], ratingsAvg[j]);
					}, Foxtrick.toArray(row.cells).slice(2, 2 + COLUMNS)); // skip first two columns
				}, Foxtrick.toArray(ratingsTable.rows).slice(1)); // skip header

				let averagesMax = ratingsMax.map(getAverage);
				let averagesAvg = ratingsAvg.map(getAverage);
				if (averagesMax.concat(averagesAvg).every(avg => avg === null)) {
					Foxtrick.log('failed to parse ratings display avgs');
					return;
				}

				// add averages
				let tbody = ratingsTable.appendChild(doc.createElement('tbody'));
				Foxtrick.makeFeaturedElement(tbody, module);
				Foxtrick.addClass(tbody, 'strong');

				let row = tbody.insertRow(-1);
				row.insertCell(-1).setAttribute('style', 'visibility:hidden;');
				row.insertCell(-1).textContent = Foxtrick.L10n.getString('rating.average');

				for (let cells = 0; cells < averagesMax.length; ++cells) {
					let cell = row.insertCell(-1);

					let spanAvg = cell.appendChild(doc.createElement('span'));
					spanAvg.className = 'avgStat hidden';

					let spanMax = cell.appendChild(doc.createElement('span'));
					spanMax.className = 'maxStat';

					let factor = cells === 0 ? ATT_DEF_FACTOR : MID_FACTOR;

					/**
					 * @param  {number} avg
					 * @return {string}
					 */
					let format = function(avg) {
						if (avg === null)
							return '-';

						if (DISPLAY_DENOM)
							return averageToDenom(avg).toFixed(2);

						if (DISPLAY_HS)
							return (avg * factor).toFixed(1);

						// plain HT sums
						return avg.toFixed(2);
					};

					spanAvg.textContent = format(averagesAvg[cells]);
					spanMax.textContent = format(averagesMax[cells]);
				}
			};

			var addStarAvgs = function() {
				/** @type {number[][]} */
				let ratingsMax = Array.from({ length: COLUMNS }, () => []);
				/** @type {number[][]} */
				let ratingsAvg = Array.from({ length: COLUMNS }, () => []);
				let starsTable = mainBody.querySelectorAll('table')[1];
				if (!starsTable)
					return;

				Foxtrick.forEach(function(row) {
					Foxtrick.forEach(function(cell, j) {
						/**
						 * @param {Element}  el
						 * @param {number[]} ratings
						 */
						let collect = function(el, ratings) {
							let val = el ? parseFloat(el.textContent.replace(',', '.')) : NaN;
							if (!isNaN(val))
								ratings.push(val);
						};

						collect(cell.querySelector('a'), ratingsMax[j]);
						collect(cell.querySelectorAll('span')[1], ratingsAvg[j]);
					}, Foxtrick.toArray(row.cells).slice(2, 2 + COLUMNS)); // skip first two columns
				}, Foxtrick.toArray(starsTable.rows).slice(1)); // skip header

				let averagesMax = ratingsMax.map(getAverage);
				let averagesAvg = ratingsAvg.map(getAverage);
				if (averagesMax.concat(averagesAvg).every(avg => avg === null))
					return;

				let tbody = starsTable.appendChild(doc.createElement('tbody'));
				Foxtrick.makeFeaturedElement(tbody, module);
				Foxtrick.addClass(tbody, 'strong');

				let row = tbody.insertRow(-1);
				row.insertCell(-1).setAttribute('style', 'visibility:hidden;');
				row.insertCell(-1).textContent = Foxtrick.L10n.getString('rating.average');

				for (let cells = 0; cells < averagesMax.length; ++cells) {
					let cell = row.insertCell(-1);
					let spanAvg = cell.appendChild(doc.createElement('span'));
					spanAvg.className = 'avgStat hidden';
					let spanMax = cell.appendChild(doc.createElement('span'));
					spanMax.className = 'maxStat';
					spanAvg.textContent = averagesAvg[cells]?.toFixed(2) ?? '-';
					spanMax.textContent = averagesMax[cells]?.toFixed(2) ?? '-';
				}
			};

			addRatingsAvgs();
			addStarAvgs();
		};

		if (Foxtrick.isPage(doc, 'match'))
			doMatchReport();
		else if (Foxtrick.isPage(doc, ['statsSeries', 'statsCountry']))
			doSeriesStats();
	},
};
