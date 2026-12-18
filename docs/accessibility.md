# Accessibility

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
  [`accessibility-tree.md`](accessibility-tree.md): landmarks, names, states, the Tab order, and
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

[`screen-reader-test.md`](screen-reader-test.md) is a 20-minute script for checking this with
VoiceOver and NVDA. Results are welcome.
