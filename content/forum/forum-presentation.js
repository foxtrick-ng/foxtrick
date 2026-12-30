/**
 * Forum Presentation Fixes
 * @author spambot, ljushaff
 */

'use strict';

Foxtrick.modules.ForumPresentation = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.FORUM,
	PAGES: [
		'forum', 'forumViewThread', 'forumOverview', 'forumDefault', 'forumWritePost',
		'forumModWritePost',
	],

	OPTIONS: [
		'Forum_Spoiler_reveal',
		'Forum_NewPostsInBracket',
		'Forum_Link_Grey_Icons',
		'moved_avatarinfo_fix',
	],
	OPTIONS_CSS: [
		Foxtrick.InternalPath + 'resources/css/fixes/Forum_Spoiler_reveal.css',
		Foxtrick.InternalPath + 'resources/css/fixes/Forum_NewPostsInBracket.css',
		Foxtrick.InternalPath + 'resources/css/fixes/Forum_Link_Grey_Icons.css',
		Foxtrick.InternalPath + 'resources/css/fixes/moved_avatarinfo_fix.css',
	],

	/**
	 * Migrate post header options moved to ForumAlterHeaderLine (#153).
	 *
	 * Runs only while this module is enabled, i.e. for users
	 * whose old options were actually in effect.
	 */
	init: function() {
		const TARGET = 'ForumAlterHeaderLine';
		const MOVED_OPTIONS = ['HideFlagsInForumHeader', 'HideLeagueInForumHeader'];

		/** @type {string[]} */
		let enabledOptions = [];
		for (let opt of MOVED_OPTIONS) {
			let oldKey = 'module.ForumPresentation.' + opt + '.enabled';
			if (!Foxtrick.Prefs.hasUserValue(oldKey))
				continue;

			if (Foxtrick.Prefs.getBool(oldKey))
				enabledOptions.push(opt);

			Foxtrick.Prefs.deleteValue(oldKey);
		}

		if (!enabledOptions.length)
			return;

		if (!Foxtrick.Prefs.isModuleEnabled(TARGET)) {
			// keep forum layout unchanged: only the moved options become active
			Foxtrick.Prefs.setModuleEnableState(TARGET, true);
			for (let opt of Foxtrick.modules[TARGET].OPTIONS)
				Foxtrick.Prefs.setBool('module.' + TARGET + '.' + opt + '.enabled', false);
		}

		for (let opt of enabledOptions)
			Foxtrick.Prefs.setBool('module.' + TARGET + '.' + opt + '.enabled', true);
	},

	/** @param {document} doc */
	run: function(doc) {
		const module = this;
		if (!Foxtrick.Prefs.isModuleOptionEnabled(module, 'Forum_NewPostsInBracket'))
			return;

		/** @type {NodeListOf<HTMLElement>} */
		let elements = doc.querySelectorAll('.threadInfo');
		for (let element of elements) {
			Foxtrick.makeFeaturedElement(element, module);
			for (let text of Foxtrick.getTextNodes(element))
				if (text.parentElement == element)
					element.removeChild(text);
		}

		// fplThreadInfo should be added to but that's dynamic in default -> more tricky
	},
};
