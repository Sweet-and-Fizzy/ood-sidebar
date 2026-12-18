# Development

```
plugin/      installed to /etc/ood/config/plugins/ood-sidebar/
public/      installed to /var/www/ood/public/ood-sidebar/
config/      example site configuration
bin/         install, uninstall, check-anchors; dev-sync and refresh-fixtures for development
test/unit/   plain Ruby tests (no Rails needed): test/run-unit
test/e2e/    browser checks against a running test dashboard
```

## Two layers

The navigation helper, the sidebar, top-bar, link and search templates, the
stylesheet and the script are written the way Open OnDemand writes its own,
and do not depend on the rest (a unit test enforces this). The rest (the
derived layout, the settings page, configuration and installation) exists only
because this is a plugin. If the layout were ever adopted into Open OnDemand,
the first layer would move across with renaming and the second would be
replaced by a few lines in the layout template.

## The release check

`bin/check-anchors /path/to/ondemand` checks that the plugin recognises the
layout of every release from 4.2 on in a checkout of OSC/ondemand. The
workflow in `.github/workflows` runs it on every push and weekly. It checks
the layout template only, not the other parts of Open OnDemand the sidebar
uses.

## Tests

`test/run-unit` needs only Ruby.

The browser checks in `test/e2e` are written for one set-up and will need
editing for another: a local Open OnDemand 4.2 container using the demo login
(a Dex static password in `ood_portal.yml`), the demo user `jesse` with a home
directory at `/home/jesse`, and the Slurm demo clusters, as in the Open
OnDemand demo images.

```sh
cd test/e2e
npm install
npx playwright install chromium
./run shell.mjs    # one script
./all              # everything
```

| Variable | Default | Meaning |
|---|---|---|
| `OOD_SIDEBAR_CONTAINER` | `ood-sidebar-42` | The container to test. |
| `OOD_BASE` | `http://127.0.0.1:8083` | Its address. |
| `OOD_SRC` | unset | A checkout of OSC/ondemand, for the release check in `all`. |

These can go in an uncommitted `test/e2e/.env.local`.

The fault and install scripts change files inside the container, so do not
point them at one you care about.

What has and has not been tested is in [testing.md](testing.md).
