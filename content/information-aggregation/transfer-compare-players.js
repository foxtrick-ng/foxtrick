/**
 * transfer-compare-players.js
 * Show some math in player transfer compare section.
 * @author bummerland, tasosventouris, LA-MJ
 */

'use strict';

/* eslint-disable complexity, indent */

Foxtrick.modules.TransferComparePlayers = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['playerDetails', 'transfersPlayer'],
	OPTIONS: ['ShowProfit'],

	CSS: Foxtrick.InternalPath + 'resources/css/transfer-compare-players.css',

	/** @param {document} doc */
	run: function(doc) {
		const module = this;
		const isDetails = Foxtrick.isPage(doc, 'playerDetails');
		const isHistory = Foxtrick.isPage(doc, 'transfersPlayer');

		const MSECS_IN_DAY = Foxtrick.util.time.MSECS_IN_DAY;
		const DAYS_IN_SEASON = Foxtrick.util.time.DAYS_IN_SEASON;

		const AGE_TITLE = Foxtrick.L10n.getString('TransferComparePlayers.transferAge');

		if (isHistory || isDetails) {
			if (!Foxtrick.Prefs.isModuleOptionEnabled('TransferComparePlayers', 'ShowProfit'))
				return;

			if (isDetails && !Foxtrick.Pages.All.isLegacy(doc)) {
				module.addPriceTooltips(doc);
				return;
			}

			/** @type {HTMLTableElement} */
			var hTable;
			if (isDetails) {
				hTable = doc.querySelector('#transferHistory > table');
				if (!hTable)
					return;
			}
			else if (isHistory) {
				hTable = doc.querySelector('#mainBody > table');
				if (!hTable)
					return;

				let headerRow = hTable.rows[0];
				if (!headerRow || headerRow.cells.length < 2)
					return;
			}

			var ct = hTable.rows.length;

			/**
			 * Add price difference to transfer rows.
			 * Uses only data present in the page table (prices and dates).
			 */
			const addDifference = () => {
				// need at least two transfers to compare
				// eslint-disable-next-line no-magic-numbers
				if (ct < 3)
					return;

				// price may be missing in some rows: use the first one with a currency
				let curr = '';
				for (let row of [...hTable.rows].slice(1)) {
					let currCell = row.cells[3];
					let currMatch = currCell && currCell.firstChild &&
						currCell.firstChild.textContent.trim().match(/\d\s*(\D+)$/);
					if (currMatch) {
						curr = currMatch[1].trim();
						break;
					}
				}
				if (!curr) {
					Foxtrick.log('TransferComparePlayers: currency not found');
					return;
				}

				if (isHistory) {
					let headerRow = hTable.rows[0];
					let diffTh = Foxtrick.createFeaturedElement(doc, module, 'th');
					diffTh.textContent = Foxtrick.L10n.getString('TransferComparePlayers.difference');
					Foxtrick.addClass(diffTh, 'center');
					headerRow.insertBefore(diffTh, headerRow.cells[4]);
				}

				for (let i = 1; i < ct; i++) {
					let transferRow = hTable.rows[i];
					let prevRow = hTable.rows[i + 1];

					// always insert the cell to keep columns aligned
					let diffCell = isHistory ?
						// eslint-disable-next-line no-magic-numbers
						transferRow.insertCell(4) :
						doc.createElement('span');

					Foxtrick.makeFeaturedElement(diffCell, module);
					if (isHistory)
						Foxtrick.addClass(diffCell, 'center');

					if (typeof prevRow == 'undefined')
						break;

					let priceCell = isHistory ? transferRow.cells[3] : [...transferRow.cells].pop();
					let prevPriceCell = isHistory ? prevRow.cells[3] : [...prevRow.cells].pop();
					if (!priceCell || !priceCell.firstChild ||
					    !prevPriceCell || !prevPriceCell.firstChild)
						continue;

					let price = Foxtrick.trimnum(priceCell.firstChild.textContent);
					let prevPrice = Foxtrick.trimnum(prevPriceCell.firstChild.textContent);
					if (!Number.isFinite(price) || !Number.isFinite(prevPrice))
						continue;

					let trDate = Foxtrick.util.time.getDateFromText(transferRow.cells[0].textContent);
					let prevDate = Foxtrick.util.time.getDateFromText(prevRow.cells[0].textContent);

					let diff = module.getDifference(price, prevPrice, trDate, prevDate, curr);
					if (!diff) {
						Foxtrick.addClass(diffCell, 'ft-player-transfer-history');
						continue;
					}

					Foxtrick.addClass(diffCell,
						'ft-player-transfer-history ' + (diff.positive ? 'positive' : 'negative'));

					let span = doc.createElement('span');
					span.textContent = diff.text;
					diffCell.appendChild(span);

					if (diff.seasonText) {
						diffCell.appendChild(doc.createElement('br'));
						let seasonSpan = doc.createElement('span');
						seasonSpan.textContent = diff.seasonText;
						diffCell.appendChild(seasonSpan);
					}

					if (isDetails) {
						priceCell.appendChild(doc.createElement('br'));
						priceCell.appendChild(diffCell);
					}
				}
			};

			addDifference();

			// player age at transfer time requires CHPP data (history page only)
			if (!isHistory || ct < 2)
				return;

			var playerId = Foxtrick.Pages.All.getId(doc);

			/** @type {CHPPParams} */
			var detailsArgs = [
				['file', 'playerdetails'],
				['version', '3.2'],
				['playerId', playerId],
			];
			Foxtrick.util.api.retrieve(doc, detailsArgs, { cache: 'session' }, (xml, errorText) => {
				if (!xml || errorText) {
					Foxtrick.log(errorText);
					return;
				}

				var age = xml.num('Age');
				var agedays = xml.num('AgeDays');
				var fetchDate = xml.date('FetchedDate');

				// add Age column only when player age data is available
				if (!Number.isFinite(age) || !Number.isFinite(agedays) || !fetchDate)
					return;

				let headerRow = hTable.rows[0];
				let ageTh = Foxtrick.createFeaturedElement(doc, module, 'th');
				ageTh.textContent = Foxtrick.L10n.getString('Age.abbr');
				ageTh.title = Foxtrick.L10n.getString('Age');
				headerRow.insertBefore(ageTh, headerRow.cells[1]);

				for (let i = 1; i < ct; i++) {
					let transferRow = hTable.rows[i];

					// always insert the cell to keep columns aligned
					let ageCell = transferRow.insertCell(1);
					ageCell.textContent = '';
					Foxtrick.makeFeaturedElement(ageCell, module);

					// README: user time only => +-1 day
					// fetchDate has no time, so ignore transfer time as well
					let dateText = transferRow.cells[0].textContent;
					let trDate = Foxtrick.util.time.getDateFromText(dateText, null, true);
					if (!trDate)
						continue;

					let days = age * DAYS_IN_SEASON + agedays;
					let diffDays = (fetchDate.getTime() - trDate.getTime()) / MSECS_IN_DAY;
					days -= Math.round(diffDays);
					let years = Foxtrick.Math.div(days, DAYS_IN_SEASON);
					days %= DAYS_IN_SEASON;

					let ageSpan = doc.createElement('span');
					ageSpan.textContent = years + '.' + days;
					ageSpan.title = AGE_TITLE;
					ageCell.appendChild(ageSpan);
				}
			});
		}
	},

	/**
	 * Transfers tab in player page (non-legacy) is loaded by partial postback.
	 * @param {document} doc
	 */
	change: function(doc) {
		if (Foxtrick.isPage(doc, 'playerDetails') && !Foxtrick.Pages.All.isLegacy(doc))
			this.addPriceTooltips(doc);
	},

	/**
	 * Price difference between a transfer and the previous one.
	 * Returns null when prices are equal.
	 * @param  {number}  price
	 * @param  {number}  prevPrice
	 * @param  {?Date}   date      transfer date
	 * @param  {?Date}   prevDate  previous transfer date
	 * @param  {string}  curr      currency symbol
	 * @return {?{positive: boolean, text: string, seasonText: string}}
	 */
	getDifference: function(price, prevPrice, date, prevDate, curr) {
		if (price == prevPrice)
			return null;

		const NBSP = ' ';
		const MSECS_IN_DAY = Foxtrick.util.time.MSECS_IN_DAY;
		const DAYS_IN_SEASON = Foxtrick.util.time.DAYS_IN_SEASON;

		let positive = price > prevPrice;
		let sign = positive ? '+' : '-';
		let val = Math.abs(price - prevPrice);

		let text = `${sign}${Foxtrick.formatNumber(val, NBSP)} ${curr}`;
		if (prevPrice > 0) {
			let pctg = Math.round(val / prevPrice * 100);
			text += ` (${sign}${pctg} %)`;
		}

		// README: user time only => +-1 day
		let daysInClub = date && prevDate ?
			(date.getTime() - prevDate.getTime()) / MSECS_IN_DAY :
			0;

		// per-season value only with valid dates and at least one day in club
		let seasonText = '';
		if (daysInClub >= 1) {
			let season = Math.round(val / daysInClub * DAYS_IN_SEASON);
			let per = Foxtrick.L10n.getString('ExtendedPlayerDetails.perseason');
			seasonText = `${sign}${Foxtrick.formatNumber(season, NBSP)} ${curr} ${per}`;
		}

		return { positive, text, seasonText };
	},

	/**
	 * Add price difference as a tooltip on each price
	 * in player page transfer table (non-legacy), mimicking HT wage hover info.
	 * @param {document} doc
	 */
	addPriceTooltips: function(doc) {
		const module = this;
		if (!Foxtrick.Prefs.isModuleOptionEnabled('TransferComparePlayers', 'ShowProfit'))
			return;

		// transfer-specific cheat reporting link (header menu has a generic one)
		const TRANSFER_LINK = 'a[href*="/Help/CheatReporting.aspx"][href*="TransferDate="]';

		let cheatLink = doc.querySelector('table ' + TRANSFER_LINK);
		let table = cheatLink && cheatLink.closest('table');
		if (!table || !table.tBodies.length)
			return;

		// already done (our own changes trigger change() again)
		if (table.querySelector('.ft-transfer-diff'))
			return;

		let label = Foxtrick.L10n.getString('TransferComparePlayers.difference');
		// skip unsuccessful transfer listings (no transfer, no cheat reporting link)
		let rows = [...table.tBodies[0].rows].filter(row => row.querySelector(TRANSFER_LINK));

		/**
		 * @param  {HTMLTableRowElement} row
		 * @return {Text}
		 */
		let getPriceNode = (row) => {
			let cell = row.cells[row.cells.length - 1];
			let node = cell && cell.firstChild;
			return node && node.nodeType == node.TEXT_NODE ? /** @type {Text} */ (node) : null;
		};

		for (let i = 0; i < rows.length - 1; i++) {
			let row = rows[i];
			let prevRow = rows[i + 1];

			let priceNode = getPriceNode(row);
			let prevPriceNode = getPriceNode(prevRow);
			if (!priceNode || !prevPriceNode || !row.cells[0] || !prevRow.cells[0])
				continue;

			let priceText = priceNode.textContent;
			let currMatch = priceText.trim().match(/\D+$/);
			if (!currMatch)
				continue;

			let curr = currMatch[0].trim();
			if (!curr)
				continue;

			let price = Foxtrick.trimnum(priceText);
			let prevPrice = Foxtrick.trimnum(prevPriceNode.textContent);
			if (!Number.isFinite(price) || !Number.isFinite(prevPrice))
				continue;

			let date = Foxtrick.util.time.getDateFromText(row.cells[0].textContent);
			let prevDate = Foxtrick.util.time.getDateFromText(prevRow.cells[0].textContent);

			let diff = module.getDifference(price, prevPrice, date, prevDate, curr);
			if (!diff)
				continue;

			// underline the whole price (amount and currency), link excluded
			let priceStr = priceText.trim();
			let start = priceText.indexOf(priceStr);

			let span = doc.createElement('span');
			span.className = 'ft-transfer-diff';
			span.textContent = priceStr;
			span.title = `${label}: ${diff.text}` + (diff.seasonText ? `\n${diff.seasonText}` : '');
			Foxtrick.makeFeaturedElement(span, module);

			let rest = doc.createTextNode(priceText.slice(start + priceStr.length));
			priceNode.textContent = priceText.slice(0, start);
			priceNode.parentNode.insertBefore(span, priceNode.nextSibling);
			span.parentNode.insertBefore(rest, span.nextSibling);
		}
	},

};
