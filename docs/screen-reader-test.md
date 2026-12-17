# Screen reader check (about 20 minutes)

Nobody has yet listened to the sidebar layout with a screen reader. This script
is for someone who can. Wording varies between screen readers, so judge the
meaning; write down what you actually heard for any step that differs.

Setup

- VoiceOver: macOS, Safari. Cmd+F5 starts it. "VO" below means Ctrl+Option.
- NVDA: Windows, Firefox, then steps 5 to 9 again in Chrome. NVDA+Space
  switches between browse and focus mode.
- Sign in, choose the sidebar on the Layout page (`.../settings/layout`), and
  start on the Home page in a window wider than 992 pixels.

| # | Do | You should hear | It fails if |
|---|---|---|---|
| 1 | Reload the page. | The page title. | Silence. |
| 2 | Press Tab once. | "Skip Navigation, link". | Anything else comes first. |
| 3 | Press Enter on it, then Tab. | A link in the page content. | You are in the top bar or sidebar. |
| 4 | Reload. Press Tab twice. | "Search apps and pages, button". | The search is not the second stop. |
| 5 | Keep pressing Tab into the sidebar. | "Main Menu, navigation", then links. Entering a group: its name, for example "Files, list". | No group names, or no list. |
| 6 | Move to the link for the page you are on. | "..., link, current page". | No "current page". |
| 7 | List the links (NVDA+F7; VO+U, Links). | "Log Out" and the sidebar links are in the list. | Top-bar links are missing. |
| 8 | Tab to "Help" in the top bar and press Enter, then Down arrow. | "Help, button, collapsed", then "expanded", then the first item. Escape closes it and focus returns. | No state is spoken, or focus is lost. |
| 9 | Focus "Search apps and pages" and press Enter. | "Search apps and pages, dialog", the text field, and after a moment "16 results" (the number will differ). | It is not called a dialog, or no count is spoken. |
| 10 | Press Down arrow twice. | Each result, for example "Home Directory, in Files". | Silence. (Most likely with VoiceOver; note what it said.) |
| 11 | Type zzzz. | "Nothing matches. Try the name of an app." | Nothing. |
| 12 | In browse mode, arrow up and down past the ends of the dialog. | You stay inside the dialog. | You reach the page behind it. |
| 13 | Press Tab a few times. | The text field, "Turn off the / shortcut, button", "Close search, button", and round again. | Focus leaves the dialog. |
| 14 | Press Escape. | Focus is back on "Search apps and pages, button". | Focus is lost. |
| 15 | Press Ctrl+K (Windows) or Cmd+K (Mac). | The dialog opens. Close it. | Nothing happens. |
| 16 | Tab to the last button in the sidebar and press Enter. | "Collapse sidebar, button", then "Expand sidebar". The links still read their names. | Links have no names when collapsed. |
| 17 | Open the Layout page and choose a layout. | After the page reloads: "Your layout was saved." | Only the page title. |
| 18 | Narrow the window below 768 pixels (or use a phone). Activate the menu button. | "Open the main menu, button, collapsed", then the menu opens as a dialog named "Main Menu" with a "Close the main menu" button. | No state, or no way to close without choosing a link. |
| 19 | Zoom to 200%, then 400%. Tab backwards up the page. | Nothing is cut off, and the focused control is never hidden under the top bar. | Sideways scrolling in the bars, or focus hidden. |
