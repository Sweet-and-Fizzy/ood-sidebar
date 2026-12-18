# ood-sidebar

A sidebar layout for the [Open OnDemand](https://openondemand.org) dashboard,
installed as a dashboard plugin. Each user can switch between the classic top
bar and the sidebar, and the site chooses the default. No Open OnDemand file
is changed; at run time the plugin adds one page (`settings/layout`) and its
own templates.

[![A 45-second tour: switching to the sidebar, the restyled Project Manager, Module Browser and System Status pages, searching, collapsing to icons, the phone menu, and dark mode](docs/tour.gif)](docs/tour.mp4)

Select the tour to watch it as a sharper video.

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

Version 0.1.0, an early release. It has been run and tested on Open OnDemand
4.2.5, on one test system. The other 4.2 releases pass the plugin's start-up
check but have not been run. 4.1 and older are not supported.
[What was tested](docs/testing.md).

## Install

On the web node, as root:

```sh
git clone https://github.com/Sweet-and-Fizzy/ood-sidebar.git
cd ood-sidebar
bin/install
```

Each dashboard picks the plugin up when that user's web server next starts
(Help > Restart Web Server). Nothing changes for anyone until they choose the
sidebar, or you make it the default.

`bin/install --dry-run` shows what would be done, and `bin/uninstall` removes
it. [Installing, upgrading, several web nodes and removing](docs/install.md).

## Configure

Optional. Copy `config/ood_sidebar.yml.example` to
`/etc/ood/config/ondemand.d/ood_sidebar.yml`, owned by root.

| Setting | Default | Meaning |
|---|---|---|
| `enabled` | `true` | `false` switches the plugin off for everyone without uninstalling. |
| `default_layout` | `navbar` | Layout for people who have not chosen: `navbar` (classic) or `sidebar`. |
| `lock` | `false` | `true` gives everyone `default_layout` and removes the switch. |
| `slash_shortcut` | `true` | Whether `/` opens the search. Ctrl+K / Cmd+K always does. |
| `footer` | `auto` | `auto` hides the stock footer but keeps one your site has customised; `show`; `hide`. |

## How people switch

On the Layout page, `<dashboard>/settings/layout`. The sidebar layout links to
it from the top bar. The classic layout has no link unless you add one, so
give people the address when you announce it. The choice is saved in the
user's own dashboard settings, so it follows them between browsers.

The Layout page is always drawn in the classic layout, so it is also the way
back if the sidebar ever misbehaves for someone.

## Good to know

- No Open OnDemand file is changed, and people on the classic layout get
  pages identical to a dashboard without the plugin.
- If the plugin does not recognise the installed layout, or drawing the
  sidebar fails, it steps aside and people get the classic layout.
- The Job Composer and the Shell are separate applications and keep their own
  classic bar.
- The text is English only.
- Nobody has yet listened to this with a screen reader. Automated checks
  find no faults in the sidebar's own parts, which is not a claim of WCAG
  conformance.

## More

| | |
|---|---|
| [Install and configure](docs/install.md) | Every install option, restarting dashboards, settings, uninstalling. |
| [How it works](docs/how-it-works.md) | The mechanism, what happens when something goes wrong, known limits. |
| [Accessibility](docs/accessibility.md) | What was checked, known gaps, and a screen-reader test script. |
| [Testing](docs/testing.md) | What was run, and what was not. |
| [Development](docs/development.md) | Repository layout and running the tests. |
| [Changelog](CHANGELOG.md) | |

## Licence

MIT. See `LICENSE`. The layout files under `test/fixtures/` are test data
from Open OnDemand (MIT) and are not installed.
