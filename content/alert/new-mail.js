'use strict';
/**
 * new-mail.js
 * Script which makes the new mails more visible
 * @author htbaumanns, ryanli
 */

Foxtrick.modules['NewMail'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.ALERT,
	OUTSIDE_MAINBODY: true,
	PAGES: ['all'],
	OPTIONS: ['NotifyMail', 'NotifyMailSound', 'NotifyForum', 'NotifyForumSound'],
	OPTION_EDITS: true,
	OPTION_EDITS_DISABLED_LIST: [true, false, true, false],
	OPTION_EDITS_DATAURL_LOAD_BUTTONS: [false, true, false, true],
	OPTION_EDITS_DATAURL_IS_SOUND: [false, true, false, true],


	CSS: Foxtrick.InternalPath + 'resources/css/new-mail.css',

	// eslint-disable-next-line complexity
	exec: function(doc, mailCount, forumCount) {
		const MODULE = this;

		const MAIL_URL = doc.location.origin + '/MyHattrick/Inbox/';
		const FORUM_URL = doc.location.origin + '/Forum/?actionType=refresh';

		const OPEN = Foxtrick.L10n.getString('notify.open');
		const MAIL_OPTS = {
			id: 'mail',
			buttons: [{ title: OPEN }],
		};
		const FORUM_OPTS = {
			id: 'forum',
			buttons: [{ title: OPEN }],
		};

		// unread counts per menu section: { messages, inbox }
		var oldMailCount = mailCount || {};
		var oldForumCount = forumCount || 0;

		let menu = doc.getElementById('menu');
		let myHt = menu.querySelector('a[href^="/MyHattrick/"]');
		if (!myHt)
			return;

		/**
		 * Get the unread count of a menu section
		 *
		 * @param  {string} path link path
		 * @return {number}
		 */
		const getUnreadCount = (path) => {
			let badge = menu.querySelector(`a[href^="${path}"] .unread-badge`);
			let count = badge && badge.textContent.match(/\d+/);
			return count ? parseInt(count[0], 10) : 0;
		};

		// the badge of the My Club link is the sum of all sections, including
		// team-specific ones (e.g. challenges), so count the mail sections only
		const MESSAGES_PATH = '/MyHattrick/Office/Messages.aspx';
		let messages = getUnreadCount(MESSAGES_PATH);
		let inbox = getUnreadCount('/MyHattrick/Inbox/');
		let newMailCount = messages + inbox;

		let hasNewMessages = messages > (oldMailCount.messages || 0);
		let hasNewInbox = inbox > (oldMailCount.inbox || 0);

		Foxtrick.sessionSet('mailCount', { messages, inbox });
		let hasNewMail = hasNewMessages || hasNewInbox;
		if (hasNewMail && Foxtrick.Prefs.isModuleOptionEnabled('NewMail', 'NotifyMail')) {
			let mailL10n = Foxtrick.L10n.getString('notify.newMail', newMailCount);
			let mailMsg = mailL10n.replace(/%s/, newMailCount);

			// open the section with the new item
			let mailUrl = hasNewInbox ? MAIL_URL : doc.location.origin + MESSAGES_PATH;

			Foxtrick.util.notify.create(mailMsg, mailUrl, MAIL_OPTS)
				.catch(e => e.message != Foxtrick.TIMEOUT_ERROR ? Promise.reject(e) : e)
				.catch(Foxtrick.catch(MODULE));
		}

		// play sound if enabled, independently of the notification
		if (hasNewMail && Foxtrick.Prefs.isModuleOptionEnabled('NewMail', 'NotifyMailSound')) {
			let sound = Foxtrick.Prefs.getString('module.NewMail.NotifyMailSound_text');
			if (sound)
				Foxtrick.playSound(sound);
		}

		// new forum message
		var newForumCount = 0;

		let forum = menu.querySelector('a[href^="/Forum/"]');

		if (forum && forum.textContent.indexOf('(') > -1) {
			// has new message, no span this time, we need to add it
			newForumCount = Number(forum.textContent.match(/\d+/)[0]);
		}
		else {
			// no new forum messages
			newForumCount = 0;
		}

		Foxtrick.sessionSet('forumCount', newForumCount);
		if (Foxtrick.Prefs.isModuleOptionEnabled('NewMail', 'NotifyForum')
			&& newForumCount > oldForumCount) {

			let forumL10n = Foxtrick.L10n.getString('notify.newMail', newForumCount);
			let forumMsg = forumL10n.replace(/%s/, newForumCount);

			Foxtrick.util.notify.create(forumMsg, FORUM_URL, FORUM_OPTS)
				.catch(e => e.message != Foxtrick.TIMEOUT_ERROR ? Promise.reject(e) : e)
				.catch(Foxtrick.catch(MODULE));

			// play sound if enabled
			if (Foxtrick.Prefs.isModuleOptionEnabled('NewMail', 'NotifyForumSound')) {
				let sound = Foxtrick.Prefs.getString('module.NewMail.NotifyForumSound_text');
				Foxtrick.playSound(sound);
			}
		}
		// Foxtrick.log('oldCount', oldCount)
		// Foxtrick.log('newCount', newForumCount, newMailCount)
	},

	run: function(doc) {
		const MODULE = this;

		Promise.all([Foxtrick.session.get('mailCount'), Foxtrick.session.get('forumCount')])
			.then(function(args) {
				args.unshift(doc);
				MODULE.exec.apply(MODULE, args);
			})
			.catch(Foxtrick.catch(MODULE));

	},
};
