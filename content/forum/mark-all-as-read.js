'use strict';
/**
 * mark-all-as-read.js
 * a button to mark threads in all forums as read
 * @author ryanli
 */

Foxtrick.modules['MarkAllAsRead'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.FORUM,
	PAGES: ['forumViewThread', 'forumOverview', 'forumDefault', 'forumWritePost'],
	CSS: Foxtrick.InternalPath + 'resources/css/mark-all-as-read.css',

	/** sessionStorage key set by MarkAllAsRead.js before the postback */
	RELOAD_KEY: 'ft-mark-all-as-read-reload',

	/**
	 * URL to load again after marking, read at document start
	 * @type {?string}
	 */
	reloadUrl: null,

	run: function(doc) {
		// after marking, HT may return a page with empty thread lists:
		// load the page the button was clicked on again with a plain GET
		var reloadUrl = this.reloadUrl;
		if (reloadUrl) {
			this.reloadUrl = null;
			doc.location.replace(reloadUrl);
			return;
		}

		var threads = doc.getElementsByClassName('threadItem');
		if (threads.length == 0)
			return; // no threads!

		var myForums = doc.getElementById('myForums');
		if (!myForums)
			return;

		var target = Foxtrick.util.layout.isStandard(doc) ?
			myForums.querySelector('.forumTabs') :
			myForums.previousElementSibling;
		if (!target)
			return;

		var threadLinks = doc.querySelectorAll('.threadItem .url a, .threadItem .urlShort a');
		var threadIds = Foxtrick.map(function(n) {
			return Foxtrick.getUrlParam(n.href, 't');
		}, threadLinks);
		var threadList = threadIds.join(',');

		var container = doc.createElement('span');
		container.className = 'ft-mark-all-as-read';
		container.title = Foxtrick.L10n.getString('MarkAllAsRead.title');
		container.dataset.threadList = threadList;

		// do not reload when writing a post: an unsent text would be lost
		if (!Foxtrick.isPage(doc, 'forumWritePost'))
			container.dataset.reload = 'true';

		container = Foxtrick.makeFeaturedElement(container, this);

		target.appendChild(container);
		Foxtrick.util.inject.jsLink(doc, Foxtrick.InternalPath + 'resources/js/MarkAllAsRead.js');
	}
};

// this file runs at document start: hide the page HT returns after marking
// until run() loads it again, so that the empty thread lists do not flash
(function() {
	if (!/(^|\.)hattrick\.org$/i.test(location.hostname))
		return;

	var module = Foxtrick.modules['MarkAllAsRead'];
	var url;
	try {
		url = sessionStorage.getItem(module.RELOAD_KEY);
		if (url)
			sessionStorage.removeItem(module.RELOAD_KEY);
	}
	catch (e) {
		return;
	}
	if (!url)
		return;

	module.reloadUrl = url;

	var root = document.documentElement;
	if (!root)
		return;

	root.style.visibility = 'hidden';

	// show the page anyway if run() does not load it again (e.g. module disabled)
	setTimeout(function() {
		root.style.visibility = '';
	}, 3000);
})();
