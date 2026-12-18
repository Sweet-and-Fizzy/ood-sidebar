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

To confirm it is working, sign in as a test user, open the Layout page
(`<dashboard>/settings/layout`), and look for `ood-sidebar: 0.1.0 ready` in that user's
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

## Uninstall

```sh
bin/uninstall
```

It refuses to remove a directory that is not this plugin. Restart the
dashboards afterwards, as for an install. Remove
`/etc/ood/config/ondemand.d/ood_sidebar.yml` too if you added it. People's
saved choice stays in their settings file and does nothing.
