/**
 * l10n.js
 * Localization tools.
 *
 * @author ryan, convincedd, CatzHoek, LA-MJ
 */

'use strict';

/* global PluralForm */

/* eslint-disable */
if (!this.Foxtrick)
	// @ts-ignore
	var Foxtrick = {};
/* eslint-enable */

Foxtrick.L10n = (() => ({
	// ------------------------- function stubs ---------------------------

	/* eslint-disable no-unused-vars */

	/**
	 * @param {boolean} [reInit]
	 */
	init(reInit) {},

	/**
	 * Test if a string is localized
	 *
	 * @param  {string}  str locale key
	 * @returns {boolean}
	 */
	isStringAvailableLocal(str) { return false; },

	/**
	 * Test if a string exists
	 *
	 * @param  {string}  str locale key
	 * @returns {boolean}
	 */
	isStringAvailable(str) { return false; },

	/**
	 * Get string localization.
	 *
	 * Optionally returns the correct plural form (or last if matching fails).
	 * @throws if string is n/a
	 * @param  {string} str locale key
	 * @param  {number} [num] number to substitute in plural (optional integer)
	 * @returns {string}
	 */
	getString(str, num) { return ''; },

	/**
	 * Get string localization for a specific locale.
	 *
	 * Optionally returns the correct plural form (or last if matching fails).
	 * @throws if string is n/a
	 * @param  {string} str locale key
	 * @param  {string} locale locale code (e.g. en-GB)
	 * @param  {number} [num] number to substitute in plural (optional integer)
	 * @returns {Promise<string>}
	 */
	async getStringInLocale(str, locale, num) { return ''; },

	/* eslint-enable no-unused-vars */

}))();

Foxtrick.L10n.L10N_PATH = Foxtrick.InternalPath + 'locale/';


/**
 * List of FT locale IDs/folders.
 *
 * Names and ids are also used in:
 * a) maintainer/locale/Hattrick/Language.py
 * b) content/locale/ * /htlang.json
 *
 * {Array.<string>}
 * @type {Array} {Array.<string>}
 */
Foxtrick.L10n.locales = [
	'ar',     // 22  العربية, arabic
	'az',     // 100 Azərbaycanca, Azerbaijani
	'be',     // 84  Беларуская, Belorussian
	'bg',     // 43  Български, Bulgarian
	'bs',     // 58  Bosanski, Bosnian
	'ca',     // 66  Català, Catalan
	'cs',     // 35  Čeština, Czech
	'da',     // 8   Dansk, Danish
	'de',     // 3   Deutsch, German
	'el',     // 34  Ελληνικά, Greek
	'en-GB',  // 2   English (UK)
	'en-US',  // 151 English (US)
	'es-ES',  // 6   Español España, Spanish
	'es-CR',  // 103 Español Latinoamericano, Spanish Costa Rica/Mexico
	'es-AR',  // 51  Español Rioplatense, Spanish Argentina
	'et',     // 36  Eesti, Estonian
	'eu',     // 110 Euskara, Basque
	'fa',     // 75  فارسی, Farsi/Persian/Iranian
	'fi',     // 9   Suomi, Finnish
	'fr',     // 5   Français, French
	'fur-IT', // 113 Furlan, Friulian (Northern Italy)
	'fy-NL',  // 109 Frysk, West Frisian (Eastern Netherlands/Northern Germany)
	'gl',     // 74  Galego, Galician (Northwestern Spain)
	'he',     // 40  עברית, Hebrew
	'hr',     // 39  Hrvatski, Croatian
	'hu',     // 33  Magyar, Hungarian
	'id',     // 38  Bahasa Indonesia, Indonesian
	'is',     // 25  Íslenska, Icelandic
	'it',     // 4   Italiano, Italian
	'ja',     // 12  日本語, Japanese
	'ka',     // 90  ქართული ენა, Kartvelian/Georgian
	'ko',     // 17  한국어, Korean
	'lb',     // 111 Lëtzebuergesch, Luxembourgian
	'lt',     // 56  Lietuvių, Lithuanian
	'lv',     // 37  Latviešu, Latvian
	'mk',     // 83  Македонски, Macedonian
	'mt',     // 87  Malti
	'nl',     // 10  Nederlands, Dutch
	'nn-NO',  // 136 Norsk nynorsk, Norwegian Nynorsk
	'no',     // 7   Norsk bokmål, Norwegian (Bokmål)
	'pl',     // 13  Polski, Polish
	'pt-PT',  // 11  Português, Portuguese
	'pt-BR',  // 50  Português Brasil, Portuguese Brazilian
	'ro',     // 23  Română, Romanian
	'ru',     // 14  Русский, Russian
	'sk',     // 53  Slovenčina, Slovakian
	'sl',     // 45  Slovenščina, Slovenian
	'sq',     // 85  Albanian
	'sr',     // 32  Српски, Serbian
	'sv-SE',  // 1   Svenska, Swedish
	'tr',     // 19  Türkçe, Turkish
	'uk',     // 57  Українська, Ukrainian
	'vi',     // 55  Tiếng Việt, Vietnamese
	'vls-BE', // 65  Vlaams, Flemish (Belgian Dutch)
	'zh-CN',  // 15  中文（简体）, Chinese (Simplified)
];

/**
 * Map HT Content-Language to FT locale ID/folder.
 *
 * Data comes from language selector and meta tag.
 * Names and numeric IDs are also available in worldlanguages.xml
 *
 * {string: string}
 * @type {object} {string: string}
 */
Foxtrick.L10n.htMapping = {
	'ar':    'ar',     // 22  العربية, arabic
	'az':    'az',     // 100 Azərbaycanca, Azerbaijani
	'be':    'be',     // 84  Беларуская, Belorussian
	'bg':    'bg',     // 43  Български, Bulgarian
	'bs':    'bs',     // 58  Bosanski, Bosnian
	'ca':    'ca',     // 66  Català, Catalan
	'cs':    'cs',     // 35  Čeština, Czech
	'da':    'da',     // 8   Dansk, Danish
	'de':    'de',     // 3   Deutsch, German
	'el':    'el',     // 34  Ελληνικά, Greek
	'en':    'en-GB',  // 2   English (UK)
	'en-us': 'en-US',  // 151 English (US)
	'es':    'es-ES',  // 6   Español España, Spanish
	'es-mx': 'es-CR',  // 103 Español Latinoamericano, Spanish Costa Rica/Mexico
	'es-ar': 'es-AR',  // 51  Español Rioplatense, Spanish Argentina
	'et':    'et',     // 36  Eesti, Estonian
	'eu':    'eu',     // 110 Euskara, Basque
	'fa':    'fa',     // 75  فارسی, Farsi/Persian/Iranian
	'fi':    'fi',     // 9   Suomi, Finnish
	'fr':    'fr',     // 5   Français, French
	'it-it': 'fur-IT', // 113 Furlan, Friulian (Northern Italy)
	'fy':    'fy-NL',  // 109 Frysk, West Frisian (Eastern Netherlands/Northern Germany)
	'gl':    'gl',     // 74  Galego, Galician (Northwestern Spain)
	'he':    'he',     // 40  עברית, Hebrew
	'hr':    'hr',     // 39  Hrvatski, Croatian
	'hu':    'hu',     // 33  Magyar, Hungarian
	'id':    'id',     // 38  Bahasa Indonesia, Indonesian
	'is':    'is',     // 25  Íslenska, Icelandic
	'it':    'it',     // 4   Italiano, Italian
	'ja':    'ja',     // 12  日本語, Japanese
	'ka':    'ka',     // 90  ქართული ენა, Kartvelian/Georgian
	'ko':    'ko',     // 17  한국어, Korean
	'lb':    'lb',     // 111 Lëtzebuergesch, Luxembourgian
	'lt':    'lt',     // 56  Lietuvių, Lithuanian
	'lv':    'lv',     // 37  Latviešu, Latvian
	'mk':    'mk',     // 83  Македонски, Macedonian
	'mt':    'mt',     // 87  Malti
	'nl':    'nl',     // 10  Nederlands, Dutch
	'nn-no': 'nn-NO',  // 136 Norsk nynorsk, Norwegian Nynorsk
	'nn':    'no',     // 7   Norsk bokmål, Norwegian (Bokmål)
	'pl':    'pl',     // 13  Polski, Polish
	'pt':    'pt-PT',  // 11  Português, Portuguese
	'pt-br': 'pt-BR',  // 50  Português Brasil, Portuguese Brazilian
	'ro':    'ro',     // 23  Română, Romanian
	'ru':    'ru',     // 14  Русский, Russian
	'sk':    'sk',     // 53  Slovenčina, Slovakian
	'sl':    'sl',     // 45  Slovenščina, Slovenian
	'sq':    'sq',     // 85  Albanian
	'sr':    'sr',     // 32  Српски, Serbian
	'sv':    'sv-SE',  // 1   Svenska, Swedish
	'tr':    'tr',     // 19  Türkçe, Turkish
	'uk':    'uk',     // 57  Українська, Ukrainian
	'vi':    'vi',     // 55  Tiếng Việt, Vietnamese
	'nl-be': 'vls-BE', // 65  Vlaams, Flemish (Belgian Dutch)
	'zh':    'zh-CN',  // 15  中文（简体）, Chinese (Simplified)
};

/**
 * Language definitions from htlang.json files
 *
 * langCode->object map
 * @type {object} {string: object}
 */
Foxtrick.L10n.htLanguagesJSON = {};

/**
 * Plural form of the selected language
 *
 * @see https://developer.mozilla.org/en/Localization_and_Plurals
 * @type {number} {Integer}
 */
Foxtrick.L10n.plForm = 0;

/**
 * Plural form of the default language
 *
 * @type {number} {Integer}
 */
Foxtrick.L10n.plFormDefault = 0;

/**
 * When true, getString will prefer keys with a '.f' suffix
 * for gender-specific localization, falling back to the base key.
 *
 * @type {boolean}
 */
Foxtrick.L10n._isHFI = false;

/**
 * Set the HFI flag based on the current page.
 *
 * Must be called before modules execute.
 *
 * @param {document} doc
 */
Foxtrick.L10n.setHFI = function(doc) {
	this._isHFI = Foxtrick.Pages.All.isHFI(doc);
};

/**
 * Generate a link from a l10n key with a link tag,
 * append it to parent and return it
 *
 * @param  {string}            str    locale key
 * @param  {Element}           parent
 * @param  {string}            url
 * @returns {HTMLAnchorElement}
 */
Foxtrick.L10n.appendLink = function(str, parent, url) {
	var doc = parent.ownerDocument;
	var text = this.getString(str);
	var parts = text.split(/<\/?a>/ig);

	parent.appendChild(doc.createTextNode(parts[0]));

	var link;

	if (parts.length > 1) {
		link = doc.createElement('a');
		link.href = url;
		link.target = '_blank';
		link.relList.add('noopener');
		link.textContent = parts[1];
		parent.appendChild(link);
	}

	if (parts.length > 2)
		parent.appendChild(doc.createTextNode(parts[2]));

	return link;
};

/**
 * @typedef HTLangPropQuery
 * @property {string} category
 * @property {string} filter
 * @property {string|number} value
 * @property {string} property
 */

/**
 * Get the value of a certain property from htlang.json.
 *
 * The query object {category, filter, value, property: string}
 * specifies search parameters:
 * string category to look in (e. g. 'levels');
 * property to look for (e. g. 'text');
 * reference (filter) property and it's value (e. g. 'value' = '6').
 *
 * Optionally lang overrides language code to look in (defaults to user).
 *
 * @param  {HTLangPropQuery} query  {category, filter, value, property: string}
 * @param  {string}          [lang] language code
 * @returns {string}                 property value
 */
Foxtrick.L10n.getHTLangProperty = function(query, lang) {
	var prop = null;

	let l = lang || Foxtrick.Prefs.getString('htLanguage');
	let json = Foxtrick.L10n.htLanguagesJSON[l].language;
	let array = json[query.category];

	if (Array.isArray(array)) {
		let value = String(query.value).trim();
		let el = Foxtrick.nth(function(e) {
			return e[query.filter] === value;

			// return new RegExp('^' + e[query.filter], 'i').test(value);
		}, array);

		if (el && typeof el === 'object' && query.property in el)
			prop = el[query.property];
	}

	return prop;
};

/**
 * Get the value of a certain property from htlang.json.
 *
 * The query object {category, filter, value, property: string}
 * specifies search parameters:
 * string category to look in (e. g. 'levels');
 * property to look for (e. g. 'text');
 * reference (filter) property and it's value (e. g. 'value' = '6').
 *
 * Optionally lang specifies language code to look in (defaults to user lang).
 *
 * If property is not found English is looked up instead.
 * If that also fails, raw value is returned.
 *
 * @param  {HTLangPropQuery} query  {category, filter, value, property: string}
 * @param  {string}          [lang] language code
 * @returns {string}                 property value
 */
Foxtrick.L10n.getLocalOrEnglish = function(query, lang) {
	let l = lang || Foxtrick.Prefs.getString('htLanguage');

	var text = this.getHTLangProperty(query, l);
	if (text === null) {
		let header = [
			'Requested',
			`${query.category}:${query.property}`,
			'with',
			`${query.filter}=${query.value}`,
		].join(' ');
		Foxtrick.log(new Error(`${header} does not exist in locale ${l}, trying en instead.`));

		text = this.getHTLangProperty(query, 'en-GB');
		if (text === null) {
			Foxtrick.log(new Error(`${header} does not exist, returning raw value.`));
			text = String(query.value);
		}
	}
	return text;
};

/**
 * Get a numeric (1-based) representation of a skill level.
 *
 * Skill level may also include sub-skill.
 *
 * @param  {string} text
 * @returns {number}
 */
Foxtrick.L10n.getLevelFromText = function(text) {
	var txt = text.trim();
	var lang = Foxtrick.Prefs.getString('htLanguage');
	if (!lang) {
		Foxtrick.log(new Error('missing lang'));
		return NaN;
	}
	var json = Foxtrick.L10n.htLanguagesJSON[lang].language;

	var levelObj = Foxtrick.nth(function(jsonLevel) {
		var levelText = Foxtrick.strToRe(jsonLevel.text);
		return new RegExp('^' + levelText, 'i').test(txt);
	}, json.levels);

	if (levelObj === null)
		return null;

	var level = parseInt(levelObj.value, 10);
	var sublevel = 0;

	var subObj = Foxtrick.nth(function(jsonSubLevel) {
		var sublevelText = Foxtrick.strToRe(jsonSubLevel.text);

		// using \)? in case LAs remove ) from sublevelText
		return new RegExp(sublevelText + '\\)?$', 'i').test(txt);
	}, json.ratingSubLevels);

	if (subObj)
		sublevel = parseFloat(subObj.value);

	return level + sublevel;
};

/**
 * Get a (trimmed) string representation of a 1-based level.
 *
 * Takes an integer, e.g. 7->solid.
 *
 * @param  {number} value {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getTextByLevel = function(value) {
	var query = {
		category: 'levels',
		property: 'text',
		filter: 'value',
		value: value,
	};
	return this.getLocalOrEnglish(query);
};

/**
 * Get a (trimmed) string representation of a specific 1-based level.
 *
 * type could be levels, for normal skills,
 * or agreeability, honesty, and aggressiveness.
 *
 * Takes an integer, e.g. 1->controversial (agreeability).
 *
 * @param  {string} type {levels|agreeability|honesty|aggressiveness}
 * @param  {number} val  {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getLevelByTypeAndValue = function(type, val) {
	var numVal = parseInt(String(val), 10) || 0;

	var cappedVal = Math.min(numVal, 20); // cap divine
	var query = {
		category: type,
		property: 'text',
		filter: 'value',
		value: cappedVal,
	};
	var l10n = this.getLocalOrEnglish(query);

	if (l10n && numVal > cappedVal)
		l10n += Foxtrick.format(' (+{})', [numVal - cappedVal]);

	return l10n;
};

/**
 * Get a string representation of a sublevel.
 *
 * Takes a string, e.g. 0->(very low); 0.75->(very high).
 *
 * NOTE: returned string is trimmed and parenthesized
 *
 * @param  {string} val
 * @returns {string}
 */
Foxtrick.L10n.getSublevelByValue = function(val) {
	var query = {
		category: 'ratingSubLevels',
		property: 'text',
		filter: 'value',
		value: val,
	};
	var text = this.getLocalOrEnglish(query);

	if (!text.match(/\(/)) {
		// some LAs (wrongfully) add parenthesis here. For others we need our own
		text = '(' + text + ')';
	}

	return text;
};

/**
 * Get a (trimmed) string representation of a numeric (1-based) skill level.
 *
 * Skill level may also include sub-skill.
 *
 * @param  {number} val
 * @returns {string}
 */
Foxtrick.L10n.getFullLevelByValue = function(val) {
	const thresholds = ['0', '0.25', '0.5', '0.75'];
	const ct = thresholds.length;

	let main = Math.floor(val);
	let sub = val - main;

	let subParts = Math.floor(sub * ct);

	// subStr is just a representation
	// actually sublevels are rounded up
	// hence these calculations do not reflect reality
	// subStr should be 0.25 higher in all cases
	let subStr = thresholds[subParts];

	let mainL10n = this.getLevelByTypeAndValue('levels', main);
	let subL10n = this.getSublevelByValue(subStr);
	return mainL10n + ' ' + subL10n;
};

/**
 * Get a (trimmed) string representation of a tactic
 *
 * @param  {number} id {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getTacticById = function(id) {
	var tactics = [
		'normal',     // 0
		'pressing',   // 1
		'ca',         // 2
		'aim',        // 3
		'aow',        // 4
		'',           // 5 (N/A)
		'',           // 6 (N/A)
		'creatively', // 7
		'longshots',  // 8
	];

	var query = {
		category: 'tactics',
		property: 'value',
		filter: 'type',
		value: tactics[id],
	};
	return this.getLocalOrEnglish(query);
};

/**
 * Get position abbreviation from position.
 *
 * Both strings localized.
 *
 * @param  {string} pos
 * @returns {string}
 */
Foxtrick.L10n.getShortPosition = function(pos) {
	var defaultAbbr = function(pos) {
		var space = pos.indexOf(' ');
		if (space == -1)
			return pos.slice(0, 2);

		return pos.slice(0, 1) + pos.slice(space + 1, space + 2);
	};

	var shortPos = '';
	try {
		var query = {
			category: 'positions',
			property: 'type',
			filter: 'value',
			value: pos,
		};
		var type = this.getHTLangProperty(query);

		// Temporary fallback until CHPP translations are updated for HFI
		if (type === null) {
			Foxtrick.log(`Unable to determine abbreviation for position ${pos}`);
			return pos;
		}

		shortPos = Foxtrick.L10n.getString('match.pos.' + type + '.abbr');
	}
	catch (e) {
		Foxtrick.log(e);
	}

	return shortPos || defaultAbbr(pos);
};

/**
 * Get l10n spec abbreviation from English spec
 *
 * @param  {string} spec
 * @returns {string}
 */
Foxtrick.L10n.getShortSpecialtyFromEnglish = function(spec) {
	return Foxtrick.L10n.getString('specialty.' + spec + '.abbr');
};

/**
 * Translate spec
 *
 * @param  {string} spec
 * @returns {string}
 */
Foxtrick.L10n.getEnglishSpecialty = function(spec) {
	if (!spec)
		return '';

	try {
		var query = {
			category: 'specialties',
			property: 'type',
			filter: 'value',
			value: spec,
		};
		return this.getHTLangProperty(query);
	}
	catch (e) {
		Foxtrick.log(e);
		return null;
	}
};

/**
 * Map spec code to English spec
 *
 * @param  {number} number {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getEnglishSpecialtyFromNumber = function(number) {
	var specs = [
		'',
		'Technical',
		'Quick',
		'Powerful',
		'Unpredictable',
		'Head',
		'Resilient',
		'Fool',
		'Support',
	];
	var spec = specs[number];

	return spec || '';
};

/**
 * Map spec code to l10n spec (trimmed)
 *
 * @param  {number} number {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getSpecialtyFromNumber = function(number) {
	var spec = this.getEnglishSpecialtyFromNumber(number);
	var query = {
		category: 'specialties',
		property: 'value',
		filter: 'type',
		value: spec,
	};

	return this.getHTLangProperty(query) || spec;
};

/**
 * Map l10n spec to spec code
 *
 * @param  {string} specialty
 * @returns {number}            {Integer}
 */
Foxtrick.L10n.getNumberFromSpecialty = function(specialty) {
	var engSpec = this.getEnglishSpecialty(specialty);

	var specs = [
		'',
		'Technical',
		'Quick',
		'Powerful',
		'Unpredictable',
		'Head',
		'Resilient',
		'Fool',
		'Support',
	];
	var idx = Foxtrick.indexOf(specs, engSpec);
	if (idx === -1)
		return 0;

	return idx;
};

/**
 * Map English category abbr to category id
 *
 * @param  {string} cat
 * @returns {number}     {Integer}
 */
Foxtrick.L10n.getCategoryId = function(cat) {
	// TODO: extract to util
	var categories = [null, 'GK', 'WB', 'CD', 'W', 'IM', 'FW', 'S', 'R', 'E1', 'E2', 'T1', 'T2', 'C'];

	var idx = Foxtrick.indexOf(categories, cat);
	if (idx < 1)
		return 0;

	return idx;
};

/**
 * Map category id to English category abbr
 *
 * @param  {number} id {Integer}
 * @returns {string}
 */
Foxtrick.L10n.getCategoryById = function(id) {
	// TODO: extract to util
	var categories = [null, 'GK', 'WB', 'CD', 'W', 'IM', 'FW', 'S', 'R', 'E1', 'E2', 'T1', 'T2', 'C'];
	return categories[id] || null;
};

/**
 * Map position id to position type
 *
 * @param  {number} id {Integer}
 * @returns {PositionType}
 */
Foxtrick.L10n.getPositionTypeById = function(id) {
	var type = null;

	var idToPosition = {
		100: 'Keeper',
		101: 'WingBack',
		102: 'CentralDefender',
		103: 'CentralDefender',
		104: 'CentralDefender',
		105: 'WingBack',
		106: 'Winger',
		107: 'InnerMidfield',
		108: 'InnerMidfield',
		109: 'InnerMidfield',
		110: 'Winger',
		111: 'Forward',
		112: 'Forward',
		113: 'Forward',
		114: 'Substitution (Keeper)',
		115: 'Substitution (Defender)',
		116: 'InnerMidfield',
		117: 'Substitution (Winger)',
		118: 'Substitution (Forward)',
		17: 'Set pieces',
		18: 'Captain',
		19: 'Replaced Player #1',
		20: 'Replaced Player #2',
		21: 'Replaced Player #3',
	};
	if (id in idToPosition)
		type = idToPosition[id];

	return type;
};

/**
 * Map position type to l10n position
 *
 * @param  {string} val
 * @returns {string}
 */
Foxtrick.L10n.getPositionByType = function(val) {
	var query = {
		category: 'positions',
		property: 'value',
		filter: 'type',
		value: val,
	};
	return this.getLocalOrEnglish(query);
};

/**
 * @typedef {'Keeper'|'WingBack'|'CentralDefender'|'InnerMidfield'|'Winger'|'Forward'} PositionType
 */

/**
 * Map l10n position to position type
 *
 * @param  {string} pos
 * @returns {PositionType}
 */
Foxtrick.L10n.getPositionType = function(pos) {
	var query = {
		category: 'positions',
		property: 'type',
		filter: 'value',
		value: pos,
	};

	return /** @type {PositionType} */ (this.getHTLangProperty(query));
};

/**
 * Get country name (trimmed) for display purposes.
 *
 * Honors language settings in CountryList.
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @returns {string}
 */
Foxtrick.L10n.getCountryName = function(leagueId) {
	/**
	 * @param  {number} n
	 * @returns {string}
	 */
	var method = n => this.getCountryNameLocal(n);

	if (Foxtrick.Prefs.isModuleEnabled('CountryList')) {
		// migrate the removed UseEnglish option to the naming radio
		const OLD_PREF = 'module.CountryList.UseEnglish.enabled';
		const ENGLISH = 1, LOCAL = 2;
		if (Foxtrick.Prefs.getBool(OLD_PREF)) {
			Foxtrick.Prefs.setModuleValue('CountryList', ENGLISH);
			Foxtrick.Prefs.deleteValue(OLD_PREF);
		}

		let mode = Foxtrick.Prefs.getModuleValue('CountryList');
		if (mode === ENGLISH)
			method = n => this.getCountryNameEnglish(n);
		else if (mode === LOCAL)
			method = n => this.getCountryNameLocal(n);
		else // LeagueName is English in worlddetails, native names are in Country
			method = n => this.getCountryNameCountry(n);
	}

	return method(leagueId);
};

/**
 * Get English country name (trimmed).
 *
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @returns {string}
 */
Foxtrick.L10n.getCountryNameEnglish = function(leagueId) {
	return this._getCountryName(leagueId, 'EnglishName');
};

/**
 * Get native country name (trimmed).
 *
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @returns {string}
 */
Foxtrick.L10n.getCountryNameNative = function(leagueId) {
	return this._getCountryName(leagueId, 'LeagueName');
};

/**
 * Get country name from Country object.
 *
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @returns {string}
 */
Foxtrick.L10n.getCountryNameCountry = function(leagueId) {
	return this._getCountryName(leagueId, 'CountryName');
};

/**
 * Get short country name.
 *
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @returns {string}
 */
Foxtrick.L10n.getCountryNameShort = function(leagueId) {
	return this._getCountryName(leagueId, 'ShortName');
};

/**
 * @param {number} leagueId
 * @param {string} propertyName
 * @returns {string} countryName
 */
Foxtrick.L10n._getCountryName = function(leagueId, propertyName) {
	let ret;
	try {
		let league = Foxtrick.XMLData.League[leagueId];
		if (!league)
			throw new Error(`LeagueId '${leagueId}' not found`);

		if (propertyName === 'CountryName')
			ret = league.Country.CountryName;
		else
			ret = league[propertyName];
	} catch (e) {
		const msg = `_getCountryName ${propertyName}`;
		let err = new Error(msg, { cause: e})
		//@ts-expect-error
		err.leagueId = leagueId;
		Foxtrick.log(`${msg} ${leagueId}`, err)
	}
	if(!ret)
		ret = 'New Moon';
	return ret;
}


/**
 * Get localized country name (trimmed).
 * Returns 'New Moon' if the method fails.
 *
 * @param  {number} leagueId
 * @param  {string} [lang]   language (optional)
 * @returns {string}
 */
Foxtrick.L10n.getCountryNameLocal = function(leagueId, lang) {
	var ret = 'New Moon';
	try {
		let l10n = lang || Foxtrick.Prefs.getString('htLanguage');
		if (!l10n)
			throw new Error('missing lang');

		var json = Foxtrick.L10n.htLanguagesJSON[l10n].language;
		if (leagueId in json.leagueNames)
			ret = json.leagueNames[leagueId];
		else
			throw new Error('no leagueId in json.leagueNames');
	}
	catch (e) {
		Foxtrick.log('getCountryNameLocal:', lang, leagueId, e);
	}

	return ret;
};

/**
 * Load worldlanguages.json
 *
 * @returns {Promise<object|null>}
 */
Foxtrick.L10n._loadWorldLanguages = async function() {
	try {
		const url = Foxtrick.InternalPath + 'data/worldlanguages.json';
		const jsonText = await Foxtrick.util.load.internal(url);
		if (!jsonText)
			throw new Error('missing worldlanguages.json');

		Foxtrick.XMLData.worldLanguagesJSON = JSON.parse(jsonText);
		return Foxtrick.XMLData.worldLanguagesJSON;
	} catch (e) {
		Foxtrick.log(new Error(`Error loading worldlanguages.json - ${e.message}`));
		return null;
	}
};

/**
 * Get LanguageID -> locale mapping.
 *
 * @this {Foxtrick.L10n}
 * @returns {Promise<object>}
 */
Foxtrick.L10n.getLanguageIdToLocale = async function() {
	if (this._languageIdToLocale)
		return this._languageIdToLocale;

	this._languageIdToLocale = {};
	try {
		if (!Foxtrick.XMLData.worldLanguagesJSON)
			await this._loadWorldLanguages();

		const list = Foxtrick.XMLData.worldLanguagesJSON?.HattrickData?.LanguageList;
		if (!Array.isArray(list))
			throw new Error('invalid worldlanguages.json');

		for (let lang of list) {
			let languageId = String((lang && lang.LanguageID) || '').trim();
			let locale = String((lang && lang.Locale) || '').trim();
			if (languageId && locale)
				this._languageIdToLocale[languageId] = locale;
		}
	} catch (e) {
		Foxtrick.log(new Error(`Error getLanguageIdToLocale() - ${e.message}`));
	}

	return this._languageIdToLocale;
};

/**
 * Get locale for a given league id.
 *
 * @param  {number} leagueId
 * @returns {Promise<string|null>}
 */
Foxtrick.L10n.getLocaleByLeagueId = async function(leagueId) {
	try {
		let id = parseInt(String(leagueId), 10);
		if (!id)
			throw new Error('missing leagueId');

		const languageIdToLocale = await this.getLanguageIdToLocale();

		let league = Foxtrick.XMLData.League?.[id];
		if (!league?.LanguageId)
			throw new Error(`missing League or LanguageId in XMLData for leagueId ${leagueId}`);

		let languageId = String(league.LanguageId).trim();
		let locale = languageIdToLocale?.[languageId];
		if (!locale)
			throw new Error(`missing locale for languageId ${languageId}`);

		return locale;
	} catch (e) {
		Foxtrick.log(new Error(`Error getLocaleByLeagueId('${leagueId}') - ${e.message}`));
		return null;
	}
};

(function() {

	// -------------------- Sandboxed-specific getters/setters ----------------------
	if (Foxtrick.arch === 'Sandboxed') {

		var FoxtrickL10nChrome = {
			// string collection of localizations and screen-shot links
			propertiesDefault: null,
			properties: null,
			propertiesByLocale: null,
			screenshotsDefault: null,
			screenshots: null,
			plFormByLocale: null,

			init: async function() {
				const L10N_BUNDLE_PATH = Foxtrick.InternalPath + 'foxtrick.properties';

				// var SS_BUNDLE_PATH = Foxtrick.InternalPath + 'foxtrick.screenshots';
				const L10N_PATH = Foxtrick.L10n.L10N_PATH;

				// get htlang.json for each locale
				if (!/\/preferences\.html$/.test(window.location.pathname)) {
					// don't run in prefs
					// unnecessary and hurts performance
					for (let locale of Foxtrick.L10n.locales) {
						const url = L10N_PATH + locale + '/htlang.json';
						const text = await Foxtrick.util.load.internal(url);
						this.htLanguagesJSON[locale] = JSON.parse(text);
					}
				}

				const propsDefault = await Foxtrick.util.load.internal(L10N_BUNDLE_PATH);
				this.propertiesDefault = this.__parse(propsDefault);

				// this.screenshotsDefault = Foxtrick.util.load.sync(SS_BUNDLE_PATH);
				try {
					const rule = this._getString(this.propertiesDefault, 'pluralFormRuleID');
					this.plFormDefault = parseInt(rule.match(/\d+/), 10);
				} catch { /* ignore */ }

				const localeCode = Foxtrick.Prefs.getString('htLanguage');

				const l10nBundlePath = L10N_PATH + localeCode + '/foxtrick.properties';
				try {
					const props = await Foxtrick.util.load.internal(l10nBundlePath);
					if (props === null) {
						Foxtrick.log('Use default properties for locale', localeCode);
						this.properties = this.propertiesDefault;
					} else {
						this.properties = this.__parse(props);
					}
				}
				catch {
					Foxtrick.log('Use default properties for locale', localeCode);
					this.properties = this.propertiesDefault;
				}

				try {
					const localRule = this._getString(this.properties, 'pluralFormRuleID');
					this.plForm = parseInt(localRule.match(/\d+/), 10);
				} catch { /* ignore */ }

				this.propertiesByLocale = {};
				this.plFormByLocale = {};
				if (localeCode) {
					this.propertiesByLocale[localeCode] = this.properties;
					this.plFormByLocale[localeCode] = this.plForm;
				}

				// var ssBundlePath = L10N_PATH + localeCode + '/foxtrick.screenshots';
				// try {
				// 	this.screenshots = Foxtrick.util.load.sync(ssBundlePath);
				// 	if (this.screenshots === null) {
				// 		Foxtrick.log('Use default screenshots for locale', localeCode);
				// 		this.screenshots = this.screenshotsDefault;
				// 	}
				// }
				// catch (ee) {
				// 	Foxtrick.log('Use default screenshots for locale', localeCode);
				// 	this.screenshots = this.screenshotsDefault;
				// }
			},

			__parse: function(props) {
				const L10N_RE = /^(.+?)=(.*)$/mg;
				var ret = {};

				let prop;
				while ((prop = L10N_RE.exec(props)))
					ret[prop[1]] = prop[2];

				return ret;
			},

			_getString: function(properties, str) {
				if (this._isHFI) {
					let fKey = str + '.f';
					if (fKey in properties)
						return properties[fKey];
				}

				if (str in properties)
					return properties[str];

				return null;
			},

			_formatLocalizedValue: function(value, num, plForm) {
				// replace escaped characters just like Gecko does
				value = value.replace(/^\\ /, ' ')
					.replace(/\\n/g, '\n')
					.replace(/\\:/g, ':')
					.replace(/\\=/g, '=')
					.replace(/\\#/g, '#')
					.replace(/\\!/g, '!');

				// get plurals
				if (typeof num === 'undefined')
					return value;

				// @ts-ignore
				var [get] = PluralForm.makeGetter(plForm);
				try {
					return get(num, value);
				} catch {
					return value.replace(/.+;/g, '');
				}
			},

			getString: function(str, num) {
				try {
					if (Foxtrick.Prefs.getBool('translationKeys'))
						return str;

					var plForm = this.plForm;
					var value = this._getString(this.properties, str);

					if (value === null) {
						value = this._getString(this.propertiesDefault, str);
						plForm = this.plFormDefault;
					}

					if (value === null)
						throw new Error('no such l10n ID');

					return this._formatLocalizedValue(value, num, plForm);
				} catch (e) {
					Foxtrick.log(new Error(`Error getString('${str}', ${num}) - ${e.message}`));
					return str.slice(str.lastIndexOf('.') + 1);
				}
			},

			getStringInLocale: async function(str, locale, num) {
				try {
					if (Foxtrick.Prefs.getBool('translationKeys'))
						return str;

					const localeCode = String(locale || '').trim();
					if (!localeCode)
						throw new Error('missing locale');

					if (!this.propertiesByLocale)
						this.propertiesByLocale = {};
					if (!this.plFormByLocale)
						this.plFormByLocale = {};

					if (!this.propertiesByLocale[localeCode]) {
						const currentLocale = Foxtrick.Prefs.getString('htLanguage');
						if (this.properties && localeCode === currentLocale) {
							this.propertiesByLocale[localeCode] = this.properties;
							this.plFormByLocale[localeCode] = this.plForm;
						} else if (Foxtrick.context === 'content') {
							const localeResponse = await new Promise((resolve, reject) => {
								Foxtrick.SB.ext.sendRequest(
									{ req: 'getLocaleProperties', locale: localeCode },
									(response) => {
										if (!response)
											return reject(new Error('Empty response'));
										if ('error' in response)
											return reject(new Error(response.error));

										resolve(response);
									}
								);
							});
							this.propertiesByLocale[localeCode] = localeResponse.properties;
							this.plFormByLocale[localeCode] = localeResponse.plForm;
						} else {
							const l10nBundlePath = Foxtrick.L10n.L10N_PATH + localeCode + '/foxtrick.properties';
							const props = await Foxtrick.util.load.internal(l10nBundlePath);
							let properties = this.propertiesDefault;
							let plForm = this.plFormDefault;

							if (props !== null) {
								properties = this.__parse(props);
								try {
									let localRule = this._getString(properties, 'pluralFormRuleID');
									if (localRule)
										plForm = parseInt(localRule.match(/\d+/), 10);
								} catch { /* ignore */ }
							}

							this.propertiesByLocale[localeCode] = properties;
							this.plFormByLocale[localeCode] = plForm;
						}
					}

					let properties = this.propertiesByLocale[localeCode] || this.propertiesDefault;
					let plForm = this.plFormByLocale[localeCode] || this.plFormDefault;

					var value = this._getString(properties, str);
					if (value === null) {
						value = this._getString(this.propertiesDefault, str);
						plForm = this.plFormDefault;
					}

					if (value === null)
						throw new Error('no such l10n ID');

					return this._formatLocalizedValue(value, num, plForm);
				}
				catch (e) {
					Foxtrick.log(new Error(`Error getStringInLocale('${str}', '${locale}, ${num}') - ${e.message}`));
					return str.slice(str.lastIndexOf('.') + 1);
				}
			},

			isStringAvailable: function(str) {
				let key = this._isHFI ? str + '.f' : str;
				return key in Foxtrick.L10n.properties ||
					key in Foxtrick.L10n.propertiesDefault ||
					str in Foxtrick.L10n.properties ||
					str in Foxtrick.L10n.propertiesDefault;
			},

			isStringAvailableLocal: function(str) {
				let key = this._isHFI ? str + '.f' : str;
				return key in Foxtrick.L10n.properties ||
					str in Foxtrick.L10n.properties;
			},

			getScreenshot: function(str) {
				try {
					const stringRE = new RegExp('^' + str + '=(.+)$', 'im');

					if (Foxtrick.L10n.screenshots && stringRE.test(Foxtrick.L10n.screenshots))
						return Foxtrick.L10n.screenshots.match(stringRE)[1];
					else if (stringRE.test(Foxtrick.L10n.screenshotsDefault))
						return Foxtrick.L10n.screenshotsDefault.match(stringRE)[1];

					return '';
				}
				catch {
					Foxtrick.log(new Error(`Error getScreenshot('${str}')`));
					return '';
				}
			},
		};

		Object.assign(Foxtrick.L10n, FoxtrickL10nChrome);

	}

})();
