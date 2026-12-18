# How it works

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

## When something goes wrong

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
