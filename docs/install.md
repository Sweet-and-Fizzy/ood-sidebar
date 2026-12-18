# Installing, configuring and removing

The short version is in the [README](../README.md). This page has the detail.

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
there whatever it is called, so do not leave a backup copy beside it.

The stylesheet and script are fetched from `<public_url>/ood-sidebar/`. If
your site changed `public_url` (or `OOD_PUBLIC_URL`), give `--public-root` the
directory that URL serves.

On SELinux systems, check the copied files have the same context as their
neighbours (`ls -Z`, `restorecon -R`). This has not been tested.

## Restart the dashboards

Each dashboard picks the plugin up when that user's web server next starts:

- A user can do it themselves with Help > Restart Web Server.
- `/opt/ood/nginx_stage/sbin/nginx_stage nginx_clean` restarts only the
  dashboards of users who have no browser connected.
- Adding `--force` restarts everyone's at once, which interrupts open shells
  and file transfers. Use a maintenance window.

The same applies after an upgrade or an uninstall: a dashboard that has not
restarted keeps the page markup it started with.

## Check it is working

Sign in as a test user, open the Layout page
(`<dashboard>/settings/layout`), and look for `ood-sidebar: 0.1.0 ready` in
that user's `/var/log/ondemand-nginx/<user>/error.log`. The same line lists
the settings in effect.

Nothing changes for anyone until they choose the sidebar, or you make it the
default.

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

All of these sit under one `ood_sidebar:` key. A missing, misspelt or
unrecognised value falls back to its default, and anything not understood is
reported in the dashboard log at start-up
(`ood-sidebar: site configuration: ...`).

`default_layout` applies to the whole site; it is not set per profile. People
can turn the `/` shortcut off for themselves, from a link in the search
dialog.

If your site sets `brand_bg_color`, the sidebar uses it as its accent colour
when it is readable both under white text and as link text on the page
background (a contrast of 4.5:1 for each), and its own teal otherwise.

## Giving people the switch

The Layout page is at `<dashboard>/settings/layout`, for example
`https://ondemand.example.edu/pun/sys/dashboard/settings/layout`. The sidebar
layout links to it from the top bar. The classic layout has no link unless you
add one: the example configuration file has a Help-menu entry you can
uncomment, with the caveats that apply.

## Uninstall

```sh
bin/uninstall
```

It refuses to remove a directory that is not this plugin. Restart the
dashboards afterwards, as for an install. Remove
`/etc/ood/config/ondemand.d/ood_sidebar.yml` too if you added it. People's
saved choice stays in their settings file and does nothing.
