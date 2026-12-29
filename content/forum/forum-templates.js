'use strict';
/**
 * forum-templates.js
 * Foxtrick forum template handling service
 * @author Mod-PaV, convincedd
 */

Foxtrick.modules['ForumTemplates'] = {
	MODULE_CATEGORY: Foxtrick.moduleCategories.FORUM,
	PAGES: ['forumWritePost', 'messageWritePost', 'htPress', 'forumModWritePost'],
	OPTIONS: ['DefaultShow'],

	CSS: Foxtrick.InternalPath + 'resources/css/forum-templates.css',

	run: function(doc) {
		var MAIN = Foxtrick.getMainIDPrefix();
		var PAGES = {
			forumWritePost: {
				templatesDivId: 'post_templates',
				templatesPrefList: 'post_templates',
				newMsgWindow: MAIN + 'ucHattrickMLEditor_txtBody',
			},
			forumModWritePost: {
				templatesDivId: 'post_mod_templates',
				templatesPrefList: 'post_mod_templates',
				newMsgWindow: MAIN + 'ucHattrickMLEditor_txtBody',
			},
			messageWritePost: {
				templatesDivId: 'mail_templates',
				templatesPrefList: 'mail_templates',
				newMsgWindow: MAIN + 'ucEditorMain_txtBody',
			},
			htPress: {
				// For Staff! Users have another  MESSAGE_WINDOW ID !
				newMsgWindow: MAIN + 'txtComment',
				templatesDivId: 'htpress_templates',
				templatesPrefList: 'htpress_templates',
			}
		};
		var PAGE;
		for (var p in PAGES) {
			if (Foxtrick.isPage(doc, p)) {
				PAGE = PAGES[p];
				break;
			}
		}
		var templatesDivId = PAGE.templatesDivId;
		var templatesPrefList = PAGE.templatesPrefList;
		// var newMsgWindow = PAGE.newMsgWindow;

		/**
		 * Save the whole template list in the given order.
		 *
		 * Prefs.setString unescapes backslash sequences (\n, \", \\ ...),
		 * so backslashes are doubled to keep template texts unchanged.
		 *
		 * @param {string[]} templates
		 */
		var saveTemplates = function(templates) {
			var escaped = Foxtrick.map(function(template) {
				return template.replace(/\\/g, '\\\\');
			}, templates);
			Foxtrick.Prefs.populateList(templatesPrefList, escaped);
		};

		var addNewTemplate = function() {
			var msg_window = doc.getElementById('mainBody').getElementsByTagName('textarea')[0];
			var text = msg_window.value;
			var inputTitle = doc.getElementById('ForumTemplatesInputTitleId');

			var title = inputTitle.value;
			var template = '[title=' + title + ']' + text;
			var templates = Foxtrick.Prefs.getList(templatesPrefList);

			if (!title.trim()) {
				Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.make.error'));
				inputTitle.focus();
				return;
			}

			if (title.search(/\[|\]/) != -1)
				Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.templateTitle.error'));
			else if (!Foxtrick.has(templates, template)) {
				templates.push(template);
				saveTemplates(templates);
				appendTemplate(template);
			}
			else
				Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.make.error'));

			var inputTitleDiv = doc.getElementById('ForumTemplatesinputTitleDivId');
			inputTitleDiv.parentNode.removeChild(inputTitleDiv);
		};

		var addNewTitle = function() {
			var msg_window = doc.getElementById('mainBody').getElementsByTagName('textarea')[0];
			var text = msg_window.value;
			if (text == '') {
				Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.make.error'));
				return;
			}
			showTitleInput(text.substr(0, 20), addNewTemplate);
		};

		/**
		 * Show the template title row above the message window.
		 *
		 * The row is rebuilt each time, so OK always runs the given action.
		 *
		 * @param {string}   value initial title
		 * @param {function} onOk
		 */
		var showTitleInput = function(value, onOk) {
			try {
				var msg_window = doc.getElementById('mainBody').getElementsByTagName('textarea')[0];
				var inputTitleDiv = doc.getElementById('ForumTemplatesinputTitleDivId');
				if (inputTitleDiv)
					inputTitleDiv.parentNode.removeChild(inputTitleDiv);

				inputTitleDiv = doc.createElement('div');
				inputTitleDiv.setAttribute('id', 'ForumTemplatesinputTitleDivId');
				inputTitleDiv.setAttribute('style', 'padding-top:5px;');

				var TitleDesc = doc.createTextNode(Foxtrick.L10n
				                                   .getString('ForumTemplates.templateTitle'));
				inputTitleDiv.appendChild(TitleDesc);

				var inputTitle = doc.createElement('input');
				inputTitle.setAttribute('id', 'ForumTemplatesInputTitleId');
				inputTitle.setAttribute('value', '');
				inputTitle.setAttribute('type', 'text');
				inputTitle.setAttribute('maxlength', '200');
				inputTitle.setAttribute('size', '20');
				inputTitle.setAttribute('tabIndex', '3');
				inputTitle.setAttribute('style', 'margin-left:5px;margin-right:5px;');
				inputTitleDiv.appendChild(inputTitle);

				// Enter would click the first submit button of the HT form,
				// redirect to FT button instead
				Foxtrick.listen(inputTitle, 'keypress', function(ev) {
					if (ev.key == 'Enter') {
						ev.preventDefault();
						button_ok.click();
					}
				});

				var button_ok = doc.createElement('input');
				button_ok.setAttribute('value', Foxtrick.L10n.getString('button.ok'));
				button_ok.setAttribute('id', 'ForumTemplatesOKId');
				button_ok.setAttribute('type', 'button');
				Foxtrick.onClick(button_ok, onOk);
				button_ok.setAttribute('tabindex', '5');
				inputTitleDiv.appendChild(button_ok);

				var button_cancel = doc.createElement('input');
				button_cancel.setAttribute('value', Foxtrick.L10n.getString('button.cancel'));
				button_cancel.setAttribute('id', 'ForumTemplatesCancelId');
				button_cancel.setAttribute('type', 'button');
				Foxtrick.onClick(button_cancel, CancelTitle);
				//button_cancel.setAttribute('tabindex', '');
				inputTitleDiv.appendChild(button_cancel);

				msg_window.parentNode.insertBefore(inputTitleDiv, msg_window);
				inputTitle.value = value;
				inputTitle.focus();
			}
			catch (e) {
				Foxtrick.log(e);
			}
		};
		var CancelTitle = function() {
			var inputTitleDiv = doc.getElementById('ForumTemplatesinputTitleDivId');
			inputTitleDiv.parentNode.removeChild(inputTitleDiv);
		};
		var ShowTemplates = function() {
			var div = doc.getElementById(templatesDivId);
			Foxtrick.toggleClass(div, 'hidden');
			var div = doc.getElementById('showTemplateId');
			Foxtrick.toggleClass(div, 'hidden');
			var div = doc.getElementById('hideTemplateId');
			Foxtrick.toggleClass(div, 'hidden');
		};
		var HideTemplates = function() {
			var div = doc.getElementById(templatesDivId);
			Foxtrick.toggleClass(div, 'hidden');
			var div = doc.getElementById('showTemplateId');
			Foxtrick.toggleClass(div, 'hidden');
			var div = doc.getElementById('hideTemplateId');
			Foxtrick.toggleClass(div, 'hidden');
		};
		var removeTemplate = function(ev) {
			if (Foxtrick.confirmDialog(Foxtrick.L10n.getString('ForumTemplates.delete.ask'))) {
				var templates = Foxtrick.Prefs.getList(templatesPrefList);
				saveTemplates(Foxtrick.filter(function(template) {
					return template != ev.target.msg;
				}, templates));
				ev.target.parentNode.parentNode.removeChild(ev.target.parentNode);
			}
		};
		var renameTemplate = function(ev) {
			var container = ev.target.parentNode;
			var oldTemplate = container.msg;
			var text = oldTemplate.replace(/\[title=[^\]]*\]/, '');
			var oldTitle = oldTemplate.match(/\[title=([^\]]+)\]/);
			oldTitle = oldTitle ? oldTitle[1] : '';

			showTitleInput(oldTitle, function() {
				var inputTitle = doc.getElementById('ForumTemplatesInputTitleId');
				var title = inputTitle.value;
				var template = '[title=' + title + ']' + text;
				var templates = Foxtrick.Prefs.getList(templatesPrefList);
				var index = templates.indexOf(oldTemplate);

				if (title.search(/\[|\]/) != -1) {
					Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.templateTitle.error'));
					return;
				}

				if (!title.trim()) {
					Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.make.error'));
					inputTitle.focus();
					return;
				}

				if (template != oldTemplate && index != -1) {
					if (Foxtrick.has(templates, template)) {
						Foxtrick.alert(Foxtrick.L10n.getString('ForumTemplates.make.error'));
						return;
					}
					templates[index] = template;
					saveTemplates(templates);

					var renamed = appendTemplate(template, container.parentNode);
					container.parentNode.insertBefore(renamed, container);
					container.parentNode.removeChild(container);
				}
				CancelTitle();
			});
		};
		var fillMsgWindow = function(ev) {
			var msg_window = doc.getElementById('mainBody').getElementsByTagName('textarea')[0];
			Foxtrick.insertAtCursor(msg_window, ev.target.msg);
		};
		/** @type {HTMLElement} */
		var dragged = null;
		var DRAG_TYPE = 'application/x-foxtrick-template';

		var dragStart = function(ev) {
			dragged = this;
			Foxtrick.addClass(dragged, 'ft-forum-template-dragged');
			ev.dataTransfer.effectAllowed = 'move';

			// Firefox starts dragging only with some data set;
			// a custom type keeps the template text out of the textarea
			ev.dataTransfer.setData(DRAG_TYPE, '');
		};
		var isDropTarget = function(target) {
			return dragged && target != dragged && target.parentNode == dragged.parentNode;
		};
		var dragOver = function(ev) {
			if (!isDropTarget(this))
				return;

			ev.dataTransfer.dropEffect = 'move';
			Foxtrick.addClass(this, 'ft-forum-template-drop');
			return false;
		};
		var dragLeave = function() {
			Foxtrick.removeClass(this, 'ft-forum-template-drop');
		};
		var drop = function() {
			if (!isDropTarget(this))
				return;

			var parent = this.parentNode;
			var containers = [...parent.querySelectorAll('.ft-forum-template-container')];
			if (containers.indexOf(dragged) < containers.indexOf(this))
				parent.insertBefore(dragged, this.nextSibling);
			else
				parent.insertBefore(dragged, this);

			saveOrder(parent);
			return false;
		};
		var saveOrder = function(parent) {
			var containers = [...parent.querySelectorAll('.ft-forum-template-container')];
			saveTemplates(Foxtrick.map(function(container) {
				return container.msg;
			}, containers));
		};
		// dropping on the free space of the templates block moves the template to the end
		var dragOverEnd = function(ev) {
			if (!dragged || ev.target != this || dragged.parentNode != this)
				return;

			ev.dataTransfer.dropEffect = 'move';
			return false;
		};
		var dropAtEnd = function(ev) {
			if (!dragged || ev.target != this || dragged.parentNode != this)
				return;

			this.appendChild(dragged);
			saveOrder(this);
			return false;
		};
		var dragEnd = function() {
			for (let el of doc.querySelectorAll('.ft-forum-template-drop'))
				Foxtrick.removeClass(el, 'ft-forum-template-drop');

			if (dragged)
				Foxtrick.removeClass(dragged, 'ft-forum-template-dragged');

			dragged = null;
		};

		var appendTemplate = function(text, where) {
			if (arguments.length < 2) {
				var where = doc.getElementById(templatesDivId);
			}
			if (!where)
				return;

			var fulltext = text;
			var title = text.match(/\[title=([^\]]*)\]/);
			if (!title)
				title = text;
			else {
				text = text.replace(/\[title=[^\]]*\]/, '');

				// templates saved without a title show their text instead
				title = title[1].trim() ? title[1] : text;
			}

			var container = doc.createElement('span');
			container.className = 'ft-forum-template-container';
			container.msg = fulltext;
			container.draggable = true;
			Foxtrick.listen(container, 'dragstart', dragStart);
			Foxtrick.listen(container, 'dragover', dragOver);
			Foxtrick.listen(container, 'dragleave', dragLeave);
			Foxtrick.listen(container, 'drop', drop);
			Foxtrick.listen(container, 'dragend', dragEnd);
			var handle = doc.createElement('span');
			handle.className = 'ft-forum-template-handle';
			container.appendChild(handle);
			where.appendChild(container);
			var renamer = doc.createElement('span');
			renamer.className = 'ft-forum-template-renamer ft_actionicon';
			renamer.textContent = '\u270E';
			renamer.title = Foxtrick.L10n.getString('ForumTemplates.rename');
			Foxtrick.onClick(renamer, renameTemplate);
			container.appendChild(renamer);
			var name = doc.createElement('a');
			name.className = 'ft-link ft-forum-template-name';
			name.msg = text;
			name.title = name.textContent = title;
			Foxtrick.onClick(name, fillMsgWindow);
			container.appendChild(name);
			var remover = doc.createElement('span');
			remover.className = 'ft-forum-template-remover ft_actionicon foxtrickRemove';
			remover.msg = fulltext;
			remover.title = Foxtrick.L10n.getString('ForumTemplates.delete');
			Foxtrick.onClick(remover, removeTemplate);
			container.appendChild(remover);

			return container;
		};

		var sControlsID = 'foxtrick_forumtemplates_controls_div';
		if (doc.getElementById(sControlsID))
			return;

		// display templates above the message window
		// var msg_window = doc.getElementById(newMsgWindow);

		var msgWindow = doc.querySelector('#mainBody textarea');
		if (!msgWindow)
			return; // ie mailbox overview

		var templatesDiv = Foxtrick.createFeaturedElement(doc, this, 'div');
		templatesDiv.setAttribute('class', 'folderItem ft-forum-templates');
		templatesDiv.setAttribute('style', 'padding-top:5px;');
		templatesDiv.id = templatesDivId;

		msgWindow.parentNode.insertBefore(templatesDiv, msgWindow);
		Foxtrick.listen(templatesDiv, 'dragover', dragOverEnd);
		Foxtrick.listen(templatesDiv, 'drop', dropAtEnd);

		var templates = Foxtrick.Prefs.getList(templatesPrefList);

		for (var i = 0; i < templates.length; ++i)
			appendTemplate(templates[i], templatesDiv);

		// display add new template button
		var controls_div = Foxtrick.createFeaturedElement(doc, this, 'div');
		controls_div.id = sControlsID;
		controls_div.style.paddingTop = '5px';
		var new_button = doc.createElement('a');
		new_button.id = 'addTemplateId';
		new_button.className = 'ft-link';
		new_button.setAttribute('style', 'margin-right:10px;');

		// tabindex is intended to be lower than ddlRecipient, which is 6 atm
		new_button.setAttribute('tabindex', '3');
		new_button.setAttribute('role', 'button');
		new_button.textContent = Foxtrick.L10n.getString('ForumTemplates.make');
		Foxtrick.onClick(new_button, addNewTitle);
		controls_div.appendChild(new_button);

		if (!Foxtrick.Prefs.isModuleOptionEnabled('ForumTemplates', 'DefaultShow')) {
			Foxtrick.addClass(templatesDiv, 'hidden');

			var show_button = doc.createElement('a');
			show_button.id = 'showTemplateId';
			show_button.className = 'ft-link';
			show_button.setAttribute('style', 'margin-right:10px;');
			//show_button.setAttribute('tabIndex', '3');
			show_button.textContent = Foxtrick.L10n.getString('ForumTemplates.show');
			Foxtrick.onClick(show_button, ShowTemplates);
			controls_div.appendChild(show_button);

			var hide_button = doc.createElement('a');
			hide_button.id = 'hideTemplateId';
			hide_button.className = 'hidden ft-link';
			hide_button.setAttribute('style', 'margin-right:10px;');
			//hide_button.setAttribute('tabIndex', '3');
			hide_button.textContent = Foxtrick.L10n.getString('ForumTemplates.hide');
			Foxtrick.onClick(hide_button, HideTemplates);
			controls_div.appendChild(hide_button);
		}

		msgWindow.parentNode.insertBefore(controls_div, msgWindow);
	},

	change: function(doc) {
		this.run(doc);
	}
};
