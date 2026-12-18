# Testing

| Open OnDemand | State |
|---|---|
| 4.2.5 | Run and tested, on one test system. |
| 4.2.0 to 4.2.4, 4.2.6 | Not run. Their layout template is one the plugin's start-up check accepts (`bin/check-anchors`), which is necessary but does not show that every page works. |
| main branch (future 4.3) | Not run. Same check only. |
| Dark mode | Works on Open OnDemand's dark-mode branch, which is not in a release yet. Checked there with the dark theme on. |
| 4.1 and older | Not supported. The plugin switches itself off on anything older than Rails 7.2. |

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
([`screen-reader-test.md`](screen-reader-test.md) is the script for that).
