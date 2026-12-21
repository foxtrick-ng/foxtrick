'use strict';
/**
 * custom-medals.js
 * Replaces medals with old Hattrick medals
 * Intention is to have this module expanded later to allow more medal sets
 * @author larsw84, LA-MJ
 */

Foxtrick.modules['CustomMedals'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.PRESENTATION,
	PAGES: ['teamPage', 'history', 'national'],

	// trophy classes that have an image in the old medal set
	KNOWN_CLASSES: [
		'trophyCupC',
		'trophyCupNationalA',
		'trophyCupNationalB1',
		'trophyCupNationalB2',
		'trophyCupNationalB3',
		'trophyLeagueCup1',
		'trophyMasters1',
		'trophyMastersTopScorer',
		'trophySeries1',
		'trophySeries1_s',
		'trophySeries2',
		'trophySeries3',
		'trophySeries4',
		'trophySeries5',
		'trophySeries6',
		'trophySeries7',
		'trophySeries8',
		'trophySeries9',
		'trophySeries10',
		'trophySeries11',
		'trophySeries12',
		'trophyU20WorldCup1',
		'trophyU20WorldCup2',
		'trophyU20WorldCup3',
		'trophyWorldCup1',
		'trophyWorldCup2',
		'trophyWorldCup3',
	],

	run: function(doc) {
		var module = this;
		var officalTrophiesNodes = doc.getElementsByClassName('officalTrophies');
		if (officalTrophiesNodes.length) {
			var swedenRe = /trophySeries(\d+)_s/i;
			var template = 'background:url("{}/{}.gif") 50% no-repeat;' +
				'padding:0;height:30px;width:30px;';

			var customMedals = 'oldhtmedals';
			var path = Foxtrick.ResourcePath + 'resources/img/custommedals/' + customMedals;
			template = Foxtrick.format(template, [path]);

			var images = officalTrophiesNodes[0].getElementsByTagName('img');
			for (var i = 0; i < images.length; i++) {
				var img = images[i];
				var imgClass = img.className;

				// Sweden fix
				var s_num = imgClass.match(swedenRe);
				if (s_num) {
					var num = parseInt(s_num[1], 10) - 1;
					if (num === 0)
						imgClass = 'trophySeries1';
					else if (num === 1)
						imgClass = 'trophySeries1_s';
					else
						imgClass = 'trophySeries' + num;
				}

				// keep the current HT style for trophies without an old image
				if (Foxtrick.has(module.KNOWN_CLASSES, imgClass)) {
					var style = Foxtrick.format(template, [imgClass]);
					img.setAttribute('style', style);
				}
			}
		}
	}
};
