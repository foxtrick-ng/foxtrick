/**
 * show-friendly-booked.js
 * Show whether a team has booked friendly on series page
 * @author ryanli, LA-MJ
 */

'use strict';

Foxtrick.modules.ShowFriendlyBooked = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.INFORMATION_AGGREGATION,
	PAGES: ['series'],
	OPTIONS: ['OnDemand'],
	CSS: Foxtrick.InternalPath + 'resources/css/show-friendly-booked.css',

	/** @param {document} doc */
	run: function(doc) {
		const module = this;
		let leagueTable = Foxtrick.Pages.Series.getTable(doc);
		if (!leagueTable)
			return;

		var show = function() {
			let rowCol = leagueTable.querySelectorAll('tr');

			// remove header row and ownerless teams
			let rows = Foxtrick.filter(function(n) {
				let isHeader = () => !!n.querySelector('th');
				let isOwnerless = () => !!n.querySelector('.shy');
				let inCup = () => !!n.querySelector('img[src*="cup"i]');

				return !isHeader() && !inCup() && !isOwnerless();
			}, rowCol);

			// see whether friendly booked
			for (let row of rows) {
				let teamCell = row.cells[3];
				let teamLink = teamCell.querySelector('a').href;
				let teamId = Foxtrick.util.id.getTeamIdFromUrl(teamLink);

				let destCell = row.cells[5];
				destCell.textContent = Foxtrick.L10n.getString('status.loading.abbr');
				destCell.title = Foxtrick.L10n.getString('status.loading');

				/** @type {CHPPParams} */
				let params = [
					['file', 'matches'],
					['version', '3.1'],
					['teamID', teamId],
				];
				Foxtrick.util.api.retrieve(doc, params, { cache: 'default' }, (xml, errorText) => {
					if (!xml || errorText) {
						destCell.textContent = Foxtrick.L10n.getString('status.error.abbr');
						destCell.title = errorText;
						Foxtrick.log(errorText);
						return;
					}

					// reset textContent and title
					destCell.textContent = '';
					destCell.removeAttribute('title');

					// first not finished friendly (upcoming or ongoing)
					let matches = xml.getElementsByTagName('Match');
					let friendly = Foxtrick.nth((match) => {
						let type = xml.num('MatchType', match);
						return xml.text('Status', match) != 'FINISHED' &&
							Foxtrick.Pages.Matches.Friendly.includes(type);
					}, matches);
					if (!friendly)
						return;

					// 4, 8: normal rules; 5, 9: cup rules
					let type = xml.num('MatchType', friendly);
					let isCupRules = type == 5 || type == 9;
					let title = Foxtrick.L10n.getString(isCupRules ? 'match.type.friendly.cup' : 'match.type.friendly');

					let link = doc.createElement('a');
					link.href = '/Club/Matches/Match.aspx?matchID=' + xml.text('MatchID', friendly) +
						'&SourceSystem=' + xml.text('SourceSystem', friendly);
					link.title = title;
					Foxtrick.makeFeaturedElement(link, module);

					let img = doc.createElement('img');
					img.src = '/Img/Icons/transparent.gif';
					img.alt = title;
					img.className = 'ft_friendly';
					link.appendChild(img);
					destCell.appendChild(link);
				});
			}
		};

		// add the stuffs
		if (Foxtrick.Prefs.isModuleOptionEnabled(module, 'OnDemand')) {
			// show on demand
			let link = Foxtrick.createFeaturedElement(doc, module, 'a');
			link.id = 'ft-show-friendlies';
			link.className = 'float_left ft-link';
			link.textContent = Foxtrick.L10n.getString(`${module.MODULE_NAME}.ShowFriendlies`);

			Foxtrick.onClick(link, function() {
				// eslint-disable-next-line no-invalid-this
				this.remove();
				try {
					show();
				}
				catch (e) {
					Foxtrick.catch(module)(e);
				}
			});

			if (Foxtrick.util.layout.isSupporter(doc)) {
				let updPnlLiveLeagueTable = Foxtrick.Pages.Series.getLiveTable(doc);
				let headerBr = updPnlLiveLeagueTable.querySelector('br');
				try {
					if (headerBr)
						Foxtrick.insertBefore(link, headerBr);
					else
						// no <br> in header, probably HGL during season break
						Foxtrick.prependChild(link, updPnlLiveLeagueTable.firstElementChild.firstElementChild);
				} catch {
					Foxtrick.log(this.MODULE_NAME+': Error inserting link into series table')
				}
			}
			else {
				let table = Foxtrick.Pages.Series.getTable(doc);
				let parent = table.parentNode;
				Foxtrick.insertBefore(link, parent);

				// style.clear needed before the table
				let clear = doc.createElement('div');
				clear.className = 'clear';
				Foxtrick.insertBefore(clear, parent);
			}
		}
		else {
			// show automatically
			show();
		}
	},
};
