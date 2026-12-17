# Changelog

## 0.1.0

First release, for Open OnDemand 4.2.

- An opt-in sidebar layout for the dashboard, chosen per user on a Layout
  page and saved with their other dashboard settings. The classic top bar
  stays the default and is unchanged for everyone who does not switch.
- A search dialog for apps and pages (Ctrl+K, Cmd+K or /), a sidebar that
  collapses to icons, and a slide-in menu on phones.
- Site settings in `ondemand.d`: turn the plugin off, make the sidebar the
  default, or lock the choice.
- Restyled Files, System Status, Module Browser and Project Manager pages
  for people using the sidebar.
- Follows the host's dark mode where the host has one.
- If the plugin cannot read the host's layout safely, it switches itself off
  and everyone gets the classic layout.
