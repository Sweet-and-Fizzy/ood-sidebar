# Development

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

What has and has not been tested is in [testing.md](testing.md).
