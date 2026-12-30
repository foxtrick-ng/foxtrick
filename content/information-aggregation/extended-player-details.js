/**
 * ExtendedPlayerDetails
 * @desc displays wage without 20% bonus and time since player joined a team.
 * @author spambot, ryanli, LA-MJ
 */

'use strict';

Foxtrick.modules['ExtendedPlayerDetails'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['playerDetails'],
	RADIO_OPTIONS: ['SWD', 'SW', 'SD', 'WD', 'D'],
	OPTIONS: ['Language'],

	run: function(doc) {
		var module = this;
		module.injuryAge(doc);

		if (Foxtrick.Pages.Player.wasFired(doc))
			return;

		this.playerJoined(doc).catch(Foxtrick.catch(module));

		// experiment: add language
		if (!Foxtrick.Prefs.isModuleOptionEnabled('ExtendedPlayerDetails', 'Language'))
			return;

		let id = Foxtrick.Pages.Player.getId(doc);
		let targetNode = doc.querySelector('#mainBody .byline');
		if (!targetNode)
			return;

		Foxtrick.Pages.Player.getPlayer(doc, id, (player) => {
			if (!player || !player.playerLanguage)
				return;

			let language = doc.createElement('em');
			Foxtrick.addClass(language, 'shy');
			language.setAttribute('style', 'font-weight:normal; margin-left:5px;');
			language.textContent = player.playerLanguage;
			if (player.playerLanguageID)
				language.setAttribute('PlayerLanguageID', player.playerLanguageID);

			let langPara = Foxtrick.createFeaturedElement(doc, module, 'p');
			langPara.appendChild(language);
			targetNode.appendChild(langPara);
		});
	},

	// Player in team since...
	playerJoined: async function(doc) {
		var module = this;
		var HTDateFormat = Foxtrick.modules.HTDateFormat;
		let processed = doc.querySelectorAll('.ft-since');
		if (processed.length > 0)
			return;

		var table = doc.querySelector('.ownerAndStatusPlayerInfo table') ||
			doc.querySelector('.playerInfo table');
		if (!Foxtrick.util.id.findTeamId(table)) {
			// player has no team
			return;
		}

		let htDate = Foxtrick.util.time.getDate(doc);
		if (!htDate) {
			Foxtrick.log('User time missing');
			return;
		}

		var joinedEl = table.querySelector('.shy');
		if (!joinedEl)
			return;

		let dateObj = Foxtrick.util.time.getDateFromText(joinedEl.textContent);
		if (!dateObj) {
			Foxtrick.log('Could no parse .shy time');
			return;
		}
		let seasonWeek = Foxtrick.util.time.gregorianToHT(dateObj);

		let diff = htDate.getTime() - dateObj.getTime();
		let sec = Math.floor(diff / Foxtrick.util.time.MSECS_IN_SEC);
		let joinedSpan = await Foxtrick.util.time.timeDiffToSpan(doc, sec, { useDHM: false });

		Foxtrick.addClass(joinedEl, 'smallText ft-since');
		joinedEl.textContent = joinedEl.textContent.replace(')', '');

		if (Foxtrick.Prefs.isModuleEnabled(HTDateFormat)) {
			let dateSpan = Foxtrick.createFeaturedElement(doc, HTDateFormat, 'span');
			dateSpan.textContent = `(${seasonWeek.week}/${seasonWeek.season}), `;
			joinedEl.appendChild(dateSpan);
		}
		joinedEl.appendChild(joinedSpan);
		joinedEl.appendChild(doc.createTextNode(')'));

		Foxtrick.makeFeaturedElement(joinedEl, module);
	},

	/** @param {document} doc */
	change: function(doc) {
		this.injuryAge(doc);
	},

	/**
	 * Add player age column to injury history table
	 * @param {document} doc
	 */
	injuryAge: function(doc) {
		const module = this;
		const DAYS_IN_YEAR = 112;

		let table = /** @type {HTMLTableElement} */ (doc.getElementById('injuryHistory'));
		// change() fires on every DOM mutation: handle the table only once,
		// so that no duplicate CHPP requests are sent while waiting for the response
		if (!table || table.dataset.ftInjuryAge)
			return;

		let id = parseInt(Foxtrick.getUrlParam(doc.URL, 'playerId'), 10);
		let htDate = Foxtrick.util.time.getDate(doc);
		if (!id || !htDate)
			return;

		table.dataset.ftInjuryAge = '1';

		// exact age (years + days) is needed to compute the age at injury date
		/** @type {CHPPParams} */
		let args = [['file', 'playerdetails'], ['version', '3.3'], ['playerId', id]];
		Foxtrick.util.api.retrieve(doc, args, { cache: 'session' }, (xml, errorText) => {
			if (!xml || errorText) {
				Foxtrick.log(errorText);
				return;
			}
			if (table.querySelector('.ft-injury-age'))
				return;

			let { MSECS_IN_DAY } = Foxtrick.util.time;
			let now = new Date(htDate.getFullYear(), htDate.getMonth(), htDate.getDate());
			let ageDays = xml.num('Age') * DAYS_IN_YEAR + xml.num('AgeDays');

			let headRow = table.tHead && table.tHead.rows[0];
			if (headRow && headRow.cells.length > 1) {
				let th = doc.createElement('th');
				th.textContent = Foxtrick.L10n.getString('Age');
				Foxtrick.makeFeaturedElement(th, module);
				Foxtrick.addClass(th, 'ft-injury-age');
				headRow.insertBefore(th, headRow.cells[1]);
			}

			for (let row of table.tBodies[0].rows) {
				let dateCell = row.cells[0];
				let td = doc.createElement('td');
				Foxtrick.addClass(td, 'left ft-injury-age');
				Foxtrick.makeFeaturedElement(td, module);

				let dateText = dateCell && dateCell.firstChild ? dateCell.firstChild.textContent.trim() : '';
				let date = dateText ? Foxtrick.util.time.getDateFromText(dateText) : null;
				if (date) {
					let daysAgo = Math.round((now.getTime() - date.getTime()) / MSECS_IN_DAY);
					td.textContent = String(Math.floor((ageDays - daysAgo) / DAYS_IN_YEAR));
				}
				row.insertBefore(td, row.cells[1]);
			}
		});
	},
};

Foxtrick.modules['ExtendedPlayerDetailsWage'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['playerDetails'],
	OPTIONS: ['WageWithoutBonus', 'SeasonWage'],

	run: function(doc) {
		var module = this;
		const NBSP = '\u00a0';

		if (Foxtrick.Pages.Player.wasFired(doc))
			return;

		Foxtrick.util.currency.detect(doc).then(function({ symbol }) {
			let done = doc.querySelector('#ft_bonuswage, #ft_seasonwage');
			if (done)
				return;

			let wageObj = Foxtrick.Pages.Player.getWage(doc);
			if (!wageObj)
				return;

			var { total, bonus, base } = wageObj;
			var wageCell = Foxtrick.Pages.Player.getWageCell(doc);

			let wageStr = Foxtrick.formatNumber(total, NBSP);
			let symbolReStr = Foxtrick.strToRe(symbol);

			var currencyStr = wageStr + NBSP + symbol;
			var currencyRe = new RegExp(wageStr + NBSP + symbolReStr);

			if (!currencyRe.test(wageCell.textContent)) {
				// bad currency
				Foxtrick.log(symbol, 'NOT FOUND');
				Foxtrick.util.currency.reset();
				Foxtrick.util.currency.displaySelector(doc, { reason: 'symbol' });
				return;
			}

			var wageWOBonus = Foxtrick.Prefs.isModuleOptionEnabled(module, 'WageWithoutBonus');
			var seasonWage = Foxtrick.Prefs.isModuleOptionEnabled(module, 'SeasonWage');

			let wageString = wageCell.textContent;

			/** @type {HTMLSpanElement} */
			let wageSpan;
			if ((wageSpan = wageCell.querySelector('span[title]'))) {
				// 3+ digits: skip the bonus percentage, currency is optional
				let amountRe = new RegExp(`\\d(?:[\\s.,]?\\d){2,}(?:\\s*${symbolReStr})?`);
				if (/\[.+\]/.test(wageSpan.title)) // ht localisation bug?
					amountRe = /\[.+\]/;

				wageString = wageSpan.title.replace(amountRe, () => currencyStr);
			}

			// wageFull is undefined if there is no amount in the tooltip
			var [wagePre, wageFull] = wageString.split(currencyRe);

			if (wageWOBonus || seasonWage)
				Foxtrick.removeClass(wageCell, 'nowrap');

			let hasBonus = !!bonus;
			if (hasBonus && wageWOBonus) {
				//TODO: this exact code is repeated in HtmsPoints - unify
				const locale = Foxtrick.Prefs.getString('htLanguage');
				const ignoreLocales = ['az'];
				if (!ignoreLocales.includes(locale)) {
					//add nowrap to skills rows
					const skillSelector = `tr[id^=${Foxtrick.getMainIDPrefix()}ucPlayerSkills_]`;
					const skillRows = doc.querySelectorAll(skillSelector);
					skillRows.forEach( node => {
						if (node.firstElementChild?.nodeName?.toLowerCase() === 'td')
							Foxtrick.addClass(node.firstElementChild, 'nowrap')
					});
				}

				if (wageFull === undefined)
					wageCell.appendChild(doc.createTextNode(' ')); // keep HT text
				else if (wagePre.trim() !== '')
					wageCell.textContent = `${wagePre.trimEnd()}${NBSP}${currencyStr} `;
				else
					wageCell.textContent = `${currencyStr} `;

				let wageBaseStr = Foxtrick.formatNumber(base, NBSP);
				let baseSpan = doc.createElement('span');
				baseSpan.id = 'ft_bonuswage';
				baseSpan.setAttribute('style', 'unicode-bidi: isolate; color:#666666;');
				baseSpan.textContent = `(${wageBaseStr}${NBSP}${symbol})`;
				Foxtrick.makeFeaturedElement(baseSpan, module);

				wageCell.appendChild(baseSpan);
				if (wageFull)
					wageCell.appendChild(doc.createTextNode(wageFull));
			}

			if (seasonWage) {
				let wageSeason = total * Foxtrick.util.time.WEEKS_IN_SEASON;
				let wageSeasonStr = Foxtrick.formatNumber(wageSeason, NBSP);
				let perseason = Foxtrick.L10n.getString('ExtendedPlayerDetails.perseason');

				let spanSeason = doc.createElement('span');
				spanSeason.id = 'ft_seasonwage';
				spanSeason.textContent = wageSeasonStr + NBSP + symbol + perseason;
				Foxtrick.makeFeaturedElement(spanSeason, module);

				wageCell.appendChild(doc.createElement('br'));
				wageCell.appendChild(spanSeason);
			}

		}, function(reason) {
			Foxtrick.log('WARNING: currency.detect aborted:', reason);
		}).catch(Foxtrick.catch(module));

	},
};
