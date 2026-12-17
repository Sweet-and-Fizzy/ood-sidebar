# ood-sidebar

A sidebar layout for the [Open OnDemand](https://openondemand.org) dashboard,
installed as a dashboard plugin. Each user can switch between the classic top
bar and the sidebar, and the site chooses the default. No Open OnDemand file
is changed; at run time the plugin adds one page (`settings/layout`) and its
own templates.

![A 30-second tour: choosing the sidebar, moving between pages, searching, collapsing to icons, and the phone menu](docs/tour.gif)

| Classic | Sidebar |
|---|---|
| ![Files page in the classic layout](docs/classic.png) | ![Files page in the sidebar layout](docs/sidebar.png) |

| Search (Ctrl+K, Cmd+K or /) | Collapsed to icons | Phone |
|---|---|---|
| ![The search dialog listing matching apps and pages](docs/search.png) | ![The sidebar collapsed to icons, with the focused link's name shown beside it](docs/collapsed.png) | ![The menu opened on a phone-width screen](docs/phone.png) |

On a host that has dark mode (Open OnDemand's dark-mode branch, not yet in a release), the sidebar follows it.

![A project in Project Manager, in the sidebar layout with the host's dark theme on](docs/dark.png)

The sidebar layout shows the same links the classic bar does, read from the
same site configuration (`nav_bar`, `help_bar`, `nav_categories`, pinned apps
and their menu length). The headings inside a classic dropdown are not
repeated: each menu becomes one flat section.
It adds a search over every menu entry (the button in the top bar, `/`, or
Ctrl+K / Cmd+K), collapses to a strip of icons on narrower screens, and
becomes a slide-in menu on phones.

## Status

Version 0.1.0. An early release: it has been run on one test system.

| Open OnDemand | State |
|---|---|
| 4.2.5 | Run and tested, on one test system (see Testing). |
| 4.2.0 to 4.2.4, 4.2.6 | Not run. Their layout template is one the plugin's start-up check accepts (`bin/check-anchors`), which is necessary but does not show that every page works. |
| main branch (future 4.3) | Not run. Same check only. |
| Dark mode | Works on Open OnDemand's dark-mode branch, which is not in a release yet. Checked there with the dark theme on (see Testing). |
| 4.1 and older | Not supported. The plugin switches itself off on anything older than Rails 7.2. |

## Install

On the web node, as root:

```sh
git clone https://github.com/Sweet-and-Fizzy/ood-sidebar.git
cd ood-sidebar
bin/install
```

This replaces two directories:

- `/etc/ood/config/plugins/ood-sidebar/` (the plugin)
- `/var/www/ood/public/ood-sidebar/` (its stylesheet, script and logo)

It builds the new copy beside the old one and swaps it in, sets everything to
root ownership and world-readable, and makes `/etc/ood/config/plugins`
readable (Open OnDemand fails to start if it cannot list that directory). It
refuses to replace a directory of either name that is not this plugin.
`--dry-run` shows what would be done.

Do this on every web node, with the same version on each. To upgrade, update
your clone and run `bin/install` again; to go back, check out the earlier
version and run it again.

Keep only one copy under `plugins/`. Open OnDemand loads every directory
there whatever it is called, so do not leave a backup copy beside it. (A
second copy of this plugin is detected and ignored, but other plugins may not
be so forgiving.)

`--public-root` is for sites whose public files are served from elsewhere.
`--config-root` exists for testing: Open OnDemand reads plugins from
`/etc/ood/config/plugins` unless your site has moved it.

On SELinux systems, check the copied files have the same context as their
neighbours (`ls -Z`, `restorecon -R`). This has not been tested.

Each dashboard picks the plugin up when that user's web server next starts:

- A user can do it themselves with Help > Restart Web Server.
- `/opt/ood/nginx_stage/sbin/nginx_stage nginx_clean` restarts only the
  dashboards of users who have no browser connected.
- Adding `--force` restarts everyone's at once, which interrupts open shells
  and file transfers. Use a maintenance window.

After an upgrade or an uninstall, a dashboard that has not restarted keeps the
page markup it started with.

To confirm it is working, sign in as a test user, open the Layout page (see
below), and look for `ood-sidebar: 0.1.0 ready` in that user's
`/var/log/ondemand-nginx/<user>/error.log`. The same line lists the settings
in effect.

The stylesheet and script are fetched from `<public_url>/ood-sidebar/`. If
your site changed `public_url` (or `OOD_PUBLIC_URL`), give `--public-root` the
directory that URL serves.

After installing, nothing changes for anyone until they choose the sidebar, or
you make it the default.

## Configure

Optional. Copy `config/ood_sidebar.yml.example` to
`/etc/ood/config/ondemand.d/ood_sidebar.yml`, owned by root (Open OnDemand
ignores configuration files that are not). Changes apply when a dashboard
restarts.

| Setting | Default | Meaning |
|---|---|---|
| `enabled` | `true` | `false` switches the plugin off for everyone without uninstalling. |
| `default_layout` | `navbar` | Layout for people who have not chosen: `navbar` (classic) or `sidebar`. |
| `lock` | `false` | `true` gives everyone `default_layout` and removes the switch. |
| `slash_shortcut` | `true` | Whether `/` opens the search. Ctrl+K / Cmd+K always does. |
| `footer` | `auto` | `auto` hides the stock footer but keeps one your site has customised; `show`; `hide`. |

All of these sit under one `ood_sidebar:` key. A missing value takes its
default. A misspelt setting or a value that is not understood also falls back
to the default, and is reported in the dashboard log at start-up
(`ood-sidebar: site configuration: ...`).

People can turn the `/` shortcut off for themselves, from a link in the search
dialog. `default_layout` applies to the whole site; it is
not set per profile.

If your site sets `brand_bg_color`, the sidebar uses it as its accent colour
when it is readable both under white text and as link text on the page
background (a contrast of 4.5:1 for each), and its own teal
otherwise.

## How people switch

The Layout page: `<dashboard>/settings/layout`, for example
`https://ondemand.example.edu/pun/sys/dashboard/settings/layout`.

- In the sidebar layout there is a "Layout" link in the top bar.
- In the classic layout there is no link unless you add one. The example
  configuration file has a Help-menu entry you can uncomment, with the caveats
  that apply.

When you announce it, give people the address of the Layout page. It is also
the way back for anyone who wants the classic bar again.

The choice is saved in the user's own dashboard settings file
(`ood_sidebar_layout`), so it follows them between browsers.

The Layout page is always drawn in the classic layout and does not use the
plugin's script, so it is also the way back if the sidebar ever misbehaves for
someone.

## How it works

Open OnDemand draws every page inside one layout template. A plugin may not
edit that template, and shipping a copy of it would go stale: the file changed
twice within the 4.2 releases.

So when a dashboard starts, the plugin reads the layout that is installed
(including a site's own override, if there is one) and builds a variant of it
in memory with one change: where the header is, the variant says "if this
person chose the sidebar, draw the sidebar; otherwise draw the original
header". Only people who chose the sidebar are given the variant. Everyone
else gets Open OnDemand's own template, and their pages are identical to a
dashboard without the plugin.

### When something goes wrong

The plugin is built to step aside:

- If it does not recognise the installed layout (a future release, or a
  site layout that changes the `<body>` or `<header>` tags or does not load the
  site's custom stylesheets and scripts), it switches itself off at start-up,
  writes one line to the dashboard log, and everyone gets the classic layout.
  The Layout page then says the sidebar could not start.
- If drawing the sidebar fails for a page, that page is drawn in the classic
  layout, complete, and a line is logged.
- If any file under `plugins/ood-sidebar` is not owned by root, or is writable
  by group or others, it switches itself off. (This is checked as the plugin
  starts, after its first three files have loaded, and it does not cover the
  stylesheet and script under the public directory; `bin/install` sets those
  to root ownership.)
- If a person's settings file cannot be written (a full home directory, for
  example), or exists but cannot be read as settings, the Layout page says
  the choice could not be saved and the file is left alone.

A site layout the plugin does recognise, but which fails in some other way
only when the sidebar is drawn, would show an error page to people using the
sidebar. Their way back is the Layout page, which never uses the sidebar.

Log lines start with `ood-sidebar:` and are in each user's dashboard log
(`/var/log/ondemand-nginx/<user>/error.log`). A healthy start looks like
`ood-sidebar: 0.1.0 ready (host header: inline; UserCustomization: no)`.

One file cannot protect itself: `initializers/ood_sidebar.rb`. Open OnDemand
runs plugin initializers unguarded, so a corrupted copy of that file would
stop dashboards starting. It is short: it registers the plugin's text and its
one page, and schedules the rest. `bin/install` never leaves a half-written
copy in place.

## Known limits

- The Job Composer and the Shell are separate applications and keep their own
  classic bar.
- The sidebar draws its own logo and menu list. A site's overrides of the
  small header templates (`layouts/nav/_logo` and similar) are not used in the
  sidebar, though the Help, Develop and user menus are Open OnDemand's own
  templates and do pick up overrides.
- The message of the day is given its panel styling only in the `osc` format
  (`motd_format: osc`).
- Open OnDemand writes the settings file in place. If the disk fills during
  that write, the file can be left empty; this is true of every setting the
  dashboard saves, not only this one.
- The sidebar collapses to icons by window width (768 to 992 pixels), not by
  orientation; a tall, wide portrait monitor keeps the full sidebar.
- The text is English only. Other languages fall back to English.
- Not tested with right-to-left languages.
- Dark mode has been run only against Open OnDemand's unreleased dark-mode
  branch, so it may need changes when that work is released.
- A handful of pages already scroll sideways on a phone-width screen in stock
  Open OnDemand (the home page logo, the Files table). The sidebar layout is
  no worse on those and keeps its own bars within the screen.

## Accessibility

Nobody has yet listened to this with a screen reader. What follows is what
automated and scripted checks found on 4.2.5; it is not a claim of WCAG
conformance.

- axe-core's rules for WCAG 2.0, 2.1 and 2.2 levels A and AA, on ten pages
  plus the open search dialog, the collapsed sidebar and the phone menu. The
  sidebar, top bar and search dialog have no violations and no text whose
  contrast axe could not measure. Page content has no more violations of any
  rule than the same page's content in the classic layout. (Stock pages have
  a few of their own, which remain.)
- The accessibility tree the browser gives a screen reader, recorded in
  `docs/accessibility-tree.md`: landmarks, names, states, the Tab order, and
  what is announced while searching.
- Keyboard: the skip link is the first stop and the search the second. The
  search dialog keeps focus inside, makes the rest of the page inert, has a
  Close button, announces the result count, and returns focus when closed.
- For low vision: the current page and the highlighted result are marked by a
  bar or ring as well as a tint; collapsed to icons, the focused or hovered
  link shows its name beside it; reflow was checked at 320 CSS pixels.
- The `/` shortcut can be turned off by each person (WCAG 2.1.4) and by the
  site. Ctrl+K and Cmd+K always work.
- The top bar is exposed as ordinary links and menu buttons. Open OnDemand
  marks its own bar as an ARIA menu bar; the plugin removes that marking in
  the sidebar layout, because a menu bar without arrow-key movement hides the
  links from a screen reader's list of links.
- After saving on the Layout page, the result message takes focus so it is
  read out.

Known gaps: long names are cut off with an ellipsis in the sidebar (the full
name is in the tooltip and the accessible name); links that open a new tab do
not say so (the same as stock); many stock pages have no top-level heading.

`docs/screen-reader-test.md` is a 20-minute script for checking this with
VoiceOver and NVDA. Results are welcome.

## Testing

Everything was run against one Open OnDemand 4.2.5 container with the Slurm
demo configuration, in Chromium.

- Unit tests (`test/run-unit`, plain Ruby): the layout transform against the
  templates of 4.2.0, 4.2.2, 4.2.6, main and the dark-mode pull request;
  settings; the layering rule.
- Browser checks (`test/e2e`): classic pages byte-for-byte the same as
  without the plugin; faults injected into each plugin file; site settings;
  menu parity with the classic bar, including pinned apps; geometry at
  desktop, tablet and phone widths; keyboard; axe; the accessibility tree;
  Project Manager end to end; install and uninstall.

Three further runs:

- Dark mode: the settings, shell, keyboard, axe, accessibility-tree and
  Project Manager checks were also run against Open OnDemand's dark-mode
  branch (not yet in a release) with the dark theme on. The axe check
  there sets aside one fault in the host's own dark-mode switch, which the
  classic bar has too.
- Module Browser: loaded with a 28-module list in both layouts; opening a
  module, filtering and phone width were checked by hand, not by a script.
- Open OnDemand's own dashboard tests (852, from the v4.2.5 tag) were run
  with and without the plugin loaded, everyone on the classic layout. No
  test failed with the plugin that passed without it.

Not tested: other releases, more than one web node, SELinux, right-to-left
languages, browsers other than Chromium, and a person listening with a screen reader
(`docs/screen-reader-test.md` is the script for that).

## Uninstall

```sh
bin/uninstall
```

It refuses to remove a directory that is not this plugin. Restart the
dashboards afterwards, as for an install. Remove
`/etc/ood/config/ondemand.d/ood_sidebar.yml` too if you added it. People's
saved choice stays in their settings file and does nothing.

## Development

```
plugin/      installed to /etc/ood/config/plugins/ood-sidebar/
public/      installed to /var/www/ood/public/ood-sidebar/
config/      example site configuration
bin/         install, uninstall, check-anchors; dev-sync and refresh-fixtures for development
test/unit/   plain Ruby tests (no Rails needed): test/run-unit
test/e2e/    browser checks against a running test dashboard
```

`bin/check-anchors /path/to/ondemand` checks that the plugin recognises the
layout of every release from 4.2 on in a checkout of OSC/ondemand. The
workflow in `.github/workflows` runs it on every push and weekly. (GitHub
pauses scheduled workflows in a repository with no activity for 60 days.) It
checks the layout template only, not the other parts of Open OnDemand the
sidebar uses.

The code is in two layers. The navigation helper, the sidebar, top-bar, link
and search templates, the stylesheet and the script are written the way Open
OnDemand writes its own, and do not depend on the rest (a unit test enforces
this). The rest (the derived layout, the settings page, configuration and
installation) exists only because this is a plugin. If the layout were ever
adopted into Open OnDemand, the first layer would move across with renaming
and the second would be replaced by a few lines in the layout template.

The end-to-end checks drive a local Open OnDemand 4.2 container that uses
the demo login (a Dex static password in `ood_portal.yml`). Run `npm install`
and `npx playwright install chromium` in `test/e2e`, then
`test/e2e/run shell.mjs` for one script or `test/e2e/all` for everything.
`OOD_SIDEBAR_CONTAINER` (default `ood-sidebar-42`) and `OOD_BASE` (default
`http://127.0.0.1:8083`) choose the container; `OOD_SRC` points
`test/e2e/all` at a checkout of OSC/ondemand for the release check. The
fault and install scripts change files inside that container, so do not
point them at one you care about. The scripts expect the demo user `jesse`
with a home directory at `/home/jesse` and the Slurm demo clusters, as in
the Open OnDemand demo images; they will need editing for another set-up.
Machine-specific settings can go in an uncommitted `test/e2e/.env.local`. When comparing a
classic page with stock, they ignore the values that differ on every load:
the CSRF token, script nonces, and a timestamp on the Files page.

## Licence

MIT. See `LICENSE`. The layout files under `test/fixtures/` are test data
from Open OnDemand (MIT) and are not installed.
