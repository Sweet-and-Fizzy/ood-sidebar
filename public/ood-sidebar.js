// ood-sidebar: behaviour for the sidebar layout of the Open OnDemand dashboard.
// Loaded in <head> on pages that have the sidebar. Plain script, no dependencies
// beyond the Bootstrap the dashboard already loads.
(function () {
  'use strict';

  // ---- Sidebar width: full, or an icon rail -------------------------------
  // On screens between 768 and 992 pixels wide the rail is the default, so the
  // page keeps room for its content. The choice is remembered per width band.
  var root = document.documentElement;
  var narrow = window.matchMedia('(min-width: 768px) and (max-width: 991.98px)');
  var KEYS = { wide: 'ood-sidebar-rail', narrow: 'ood-sidebar-rail-narrow' };
  var SLASH_KEY = 'ood-sidebar-slash';

  function stored(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function railWanted() {
    var value = stored(narrow.matches ? KEYS.narrow : KEYS.wide);
    return value === null ? narrow.matches : value === '1';
  }
  function showRail(on) {
    root.classList.toggle('ws-rail', on);
    var button = document.getElementById('ws_collapse');
    if (!button) return;
    var label = on ? button.dataset.expandLabel : button.dataset.collapseLabel;
    button.setAttribute('aria-expanded', on ? 'false' : 'true');
    button.title = label;
    var text = button.querySelector('.ws-label');
    if (text) text.textContent = label;
  }
  function chooseRail(on) {
    try { window.localStorage.setItem(narrow.matches ? KEYS.narrow : KEYS.wide, on ? '1' : '0'); } catch (e) { /* private mode */ }
    showRail(on);
  }

  // Applied before the page is drawn, so the sidebar does not jump.
  showRail(railWanted());
  if (narrow.addEventListener) narrow.addEventListener('change', function () { showRail(railWanted()); });

  // ---- Search and run ------------------------------------------------------
  // The list is built from the links already on the page. Choosing an entry
  // activates the original link, so it behaves exactly as it does in its menu.
  function paletteItems() {
    var seen = new Set();
    var items = [];
    // The sidebar's entries first, then the top bar's menus, whatever their order on the page.
    var links = Array.prototype.slice.call(document.querySelectorAll('#ws_nav_list a[href]'))
      .concat(Array.prototype.slice.call(document.querySelectorAll('.ws-top .dropdown-menu a.dropdown-item[href]')));
    links.forEach(function (a) {
      if (a.getAttribute('href') === '#') return;
      var title = (a.getAttribute('title') || a.textContent).trim();
      var key = title + '|' + a.href;
      if (!title || seen.has(key)) return;
      seen.add(key);
      var where = '';
      var section = a.closest('.ws-nav-section');
      var menu = a.closest('.dropdown');
      if (section) {
        var label = section.querySelector('.ws-nav-label');
        where = label ? label.textContent.trim() : '';
      } else if (menu) {
        var toggle = menu.querySelector('.dropdown-toggle');
        where = toggle ? (toggle.getAttribute('title') || toggle.textContent).trim() : '';
      }
      items.push({ title: title, where: where, link: a, icon: a.querySelector('.ws-icon, i, img') });
    });
    return items;
  }

  function initPalette() {
    var palette = document.getElementById('ws_palette');
    var input = document.getElementById('ws_pal_input');
    var list = document.getElementById('ws_pal_list');
    var status = document.getElementById('ws_pal_status');
    var opener = document.getElementById('ws_search_btn');
    if (!palette || !input || !list) return;
    var items = [];
    var shown = [];
    var index = 0;
    var returnTo = null;
    var announceTimer = null;
    var none = document.getElementById('ws_pal_none');
    var closer = document.getElementById('ws_pal_close');
    var slashToggle = document.getElementById('ws_pal_slash');

    function mark() {
      var current = null;
      Array.prototype.forEach.call(list.children, function (li, n) {
        if (li.getAttribute('role') !== 'option') return;
        li.setAttribute('aria-selected', n === index ? 'true' : 'false');
        if (n === index) current = li;
      });
      if (current) {
        input.setAttribute('aria-activedescendant', current.id);
        current.scrollIntoView({ block: 'nearest' });
      } else {
        input.removeAttribute('aria-activedescendant');
      }
    }

    function fill() {
      var q = input.value.trim().toLowerCase();
      shown = items.filter(function (i) { return !q || (i.title + ' ' + i.where).toLowerCase().indexOf(q) !== -1; });
      index = Math.min(index, Math.max(shown.length - 1, 0));
      var rows = shown.map(function (item, n) {
        var li = document.createElement('li');
        li.id = 'ws_pal_opt_' + n;
        li.setAttribute('role', 'option');
        if (item.icon) {
          var icon = item.icon.cloneNode(true);
          icon.setAttribute('aria-hidden', 'true');
          icon.classList.add('ws-icon');
          li.append(icon);
        }
        var name = document.createElement('span');
        name.textContent = item.title;
        li.append(name);
        if (item.where) {
          var joiner = document.createElement('span');
          joiner.className = 'visually-hidden';
          joiner.textContent = ', ' + (palette.dataset.in || '') + ' ';
          var where = document.createElement('small');
          where.textContent = item.where;
          li.append(joiner, where);
        }
        li.addEventListener('click', function () { go(n); });
        return li;
      });
      list.replaceChildren.apply(list, rows);
      // With nothing to list, say so outside the list and report it closed.
      if (none) none.hidden = rows.length > 0;
      list.hidden = rows.length === 0;
      input.setAttribute('aria-expanded', rows.length ? 'true' : 'false');
      var counted = shown.length === 1 ? palette.dataset.countOne : (palette.dataset.count || '').replace('%{count}', shown.length);
      announce(shown.length ? (counted || '') : (palette.dataset.none || ''));
      mark();
    }

    // A dialog the page already has open (Bootstrap's, the Files page's, or
    // the phone menu) keeps the keyboard.
    function blocked() {
      return !!document.querySelector('.modal.show, [class*="offcanvas"].show, .swal2-container');
    }

    // The count is spoken once typing pauses, and not repeated when unchanged.
    function announce(text) {
      window.clearTimeout(announceTimer);
      announceTimer = window.setTimeout(function () {
        if (status && status.textContent !== text) status.textContent = text;
      }, 300);
    }

    // While the dialog is open the rest of the page is out of reach of the
    // keyboard, the pointer and a screen reader's reading cursor.
    function setBackground(inert) {
      Array.prototype.forEach.call(document.body.children, function (el) {
        if (el === palette || /^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) return;
        if (inert && !el.hasAttribute('inert')) { el.setAttribute('inert', ''); el.dataset.wsInert = '1'; }
        if (!inert && el.dataset.wsInert) { el.removeAttribute('inert'); delete el.dataset.wsInert; }
      });
    }

    // The "/" shortcut: on when the site allows it and this person has not turned it off.
    function slashOn() {
      return document.body.dataset.wsSlash === 'true' && stored(SLASH_KEY) !== 'off';
    }
    function showSlash() {
      var on = slashOn();
      if (slashToggle) slashToggle.textContent = on ? slashToggle.dataset.offLabel : slashToggle.dataset.onLabel;
      document.querySelectorAll('.ws-slash-hint').forEach(function (hint) { hint.hidden = !on; });
    }

    function open() {
      if (!palette.hidden) return;
      // A dialog the page already has open keeps the keyboard.
      if (blocked()) return;
      returnTo = document.activeElement;
      items = paletteItems();
      input.value = '';
      index = 0;
      palette.hidden = false;
      setBackground(true);
      if (opener) opener.setAttribute('aria-expanded', 'true');
      fill();
      input.focus();
    }

    function close(restore) {
      if (palette.hidden) return;
      palette.hidden = true;
      setBackground(false);
      if (opener) opener.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      if (restore !== false) {
        var target = returnTo && document.contains(returnTo) && returnTo !== document.body ? returnTo : opener;
        if (target) target.focus();
      }
      returnTo = null;
    }

    function go(n) {
      var item = shown[n];
      if (!item) return;
      close(true);
      item.link.click();
    }

    if (opener) {
      opener.setAttribute('aria-expanded', 'false');
      opener.addEventListener('click', open);
    }
    input.addEventListener('input', function () { index = 0; fill(); });
    if (closer) closer.addEventListener('click', function () { close(true); });
    if (slashToggle) {
      slashToggle.addEventListener('click', function () {
        try { window.localStorage.setItem(SLASH_KEY, slashOn() ? 'off' : 'on'); } catch (e) { /* private mode */ }
        showSlash();
      });
    }
    showSlash();
    palette.addEventListener('mousedown', function (event) { if (event.target === palette) close(true); });

    document.addEventListener('keydown', function (event) {
      // Text being composed (Chinese, Japanese, Korean input) is not a command.
      if (event.isComposing || event.keyCode === 229) return;
      var target = (event.composedPath && event.composedPath()[0]) || event.target;
      var typing = !target.tagName || /^(input|textarea|select)$/i.test(target.tagName) || target.isContentEditable;
      if (palette.hidden) {
        // A page that already used this key (an editor, a terminal) keeps it.
        if (event.defaultPrevented) return;
        var slash = event.key === '/' && !typing && !event.ctrlKey && !event.metaKey && !event.altKey &&
          slashOn();
        var k = (event.key || '').toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey;
        // On a Mac, Ctrl+K in a text field deletes to the end of the line. Leave it; Cmd+K still opens the search.
        if (k && typing && !event.metaKey && /Mac|iP(hone|ad)/.test(navigator.platform || '')) k = false;
        if ((slash || k) && !blocked()) {
          event.preventDefault();
          open();
        }
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        close(true);
      } else if (event.key === 'Tab') {
        // Keep focus inside the dialog: cycle through its controls.
        event.preventDefault();
        var stops = Array.prototype.filter.call(palette.querySelectorAll('input, button'), function (el) { return !el.hidden && el.offsetParent !== null; });
        var at = stops.indexOf(document.activeElement);
        var next = stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length] || input;
        next.focus();
      } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!shown.length) return;
        index = (index + (event.key === 'ArrowDown' ? 1 : -1) + shown.length) % shown.length;
        mark();
      } else if (event.key === 'Enter') {
        // On one of the dialog's buttons, Enter presses that button.
        if (target.tagName === 'BUTTON') return;
        event.preventDefault();
        go(index);
      }
    });
  }

  // ---- Pages the plugin cannot change on the server ------------------------
  // In Open OnDemand itself these would be written in the page templates. A
  // plugin leaves those templates alone and adjusts the page here instead.

  // Message of the day: shown as a notice panel.
  function initMotd() {
    document.querySelectorAll('#main_container .motd').forEach(function (motd) {
      if (motd.closest('.ws-notice')) return;
      var panel = document.createElement('section');
      panel.className = 'ws-panel ws-notice';
      motd.parentNode.insertBefore(panel, motd);
      panel.append(motd);
    });
  }

  // Module Browser: a list-and-details view. One module is open at a time,
  // starting with the first, and its details sit beside the list.
  function initModules() {
    var list = document.getElementById('module_list');
    if (!list) return;
    var cards = list.querySelectorAll('.module-card');
    cards.forEach(function (card, n) {
      var panel = card.querySelector(':scope > .collapse');
      var button = card.querySelector(':scope > .btn');
      if (!panel || !button) return;
      panel.setAttribute('data-bs-parent', '#module_list');
      var box = panel.querySelector(':scope > .border');
      if (box && !box.querySelector('.ws-module-name')) {
        var name = document.createElement('h2');
        name.className = 'ws-module-name';
        name.textContent = card.dataset.name || button.textContent.trim();
        box.prepend(name);
      }
      if (n === 0) {
        panel.classList.add('show');
        button.setAttribute('aria-expanded', 'true');
      }
    });
    if (cards.length && !list.querySelector('.ws-module-empty')) {
      var empty = document.createElement('li');
      empty.className = 'ws-module-empty';
      empty.setAttribute('aria-hidden', 'true');
      var words = document.querySelector('[data-module-empty]');
      empty.textContent = words ? words.dataset.moduleEmpty : '';
      list.append(empty);
    }
    // Opening a module closes the one already open, which can move the page.
    // Keep the clicked tile where it was on screen so its details open in view.
    list.addEventListener('show.bs.collapse', function (event) {
      var tile = event.target.previousElementSibling;
      if (!tile) return;
      var before = tile.getBoundingClientRect().top;
      window.requestAnimationFrame(function () {
        var moved = tile.getBoundingClientRect().top - before;
        if (moved) window.scrollBy({ top: moved, behavior: 'instant' });
      });
    });
  }

  // ---- The top bar, for screen readers --------------------------------------
  // Open OnDemand marks its bar as a menu bar, which promises arrow-key
  // movement the bar does not have, and hides its links from a screen reader's
  // list of links. Here they are plain links, and each menu opener is a button.
  function initTopbar() {
    var bar = document.querySelector('.ws-top ul.navbar-nav[role="menubar"]');
    if (bar) {
      bar.removeAttribute('role');
      Array.prototype.forEach.call(bar.children, function (li) {
        if (li.getAttribute('role') === 'none') li.removeAttribute('role');
        Array.prototype.forEach.call(li.children, function (el) {
          if (el.getAttribute('role') !== 'menuitem') return;
          if (el.classList.contains('dropdown-toggle')) el.setAttribute('role', 'button'); else el.removeAttribute('role');
          if (el.classList.contains('disabled')) el.setAttribute('aria-disabled', 'true');
        });
      });
    }
    // The skip link's target must be able to take focus, or some screen
    // readers stay where they were.
    var main = document.getElementById('main_container');
    if (main && !main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
    // The phone menu button reports whether its menu is open.
    var side = document.getElementById('ws_side');
    var menu = document.querySelector('.ws-menu-btn');
    if (side && menu) {
      side.addEventListener('show.bs.offcanvas', function () { menu.setAttribute('aria-expanded', 'true'); });
      side.addEventListener('hidden.bs.offcanvas', function () { menu.setAttribute('aria-expanded', 'false'); });
    }
  }

  // ---- Names for the icon-only sidebar ---------------------------------------
  // Collapsed to icons, a link shows its name beside it on hover and on
  // keyboard focus. Screen readers already have the name, so this is for sight.
  function initRailNames() {
    var side = document.getElementById('ws_side');
    if (!side) return;
    var tip = document.createElement('div');
    tip.className = 'ws-tip';
    tip.setAttribute('aria-hidden', 'true');
    tip.hidden = true;
    document.body.append(tip);
    function show(event) {
      var el = event.target.closest && event.target.closest('#ws_side a[title], #ws_collapse');
      if (!el || !root.classList.contains('ws-rail') || !window.matchMedia('(min-width: 768px)').matches) return;
      var text = el.getAttribute('title');
      if (!text) return;
      var box = el.getBoundingClientRect();
      tip.textContent = text;
      tip.hidden = false;
      tip.style.setProperty('top', (box.top + box.height / 2) + 'px');
      tip.style.setProperty('left', (box.right + 8) + 'px');
    }
    function hide() { tip.hidden = true; }
    side.addEventListener('mouseover', show);
    side.addEventListener('focusin', show);
    side.addEventListener('mouseout', hide);
    side.addEventListener('focusout', hide);
    side.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') hide(); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (!document.body.classList.contains('ws')) return;
    initTopbar();
    initRailNames();
    var button = document.getElementById('ws_collapse');
    if (button) {
      showRail(root.classList.contains('ws-rail'));
      button.addEventListener('click', function () { chooseRail(!root.classList.contains('ws-rail')); });
    }
    initPalette();
    initMotd();
    initModules();
  });
}());
