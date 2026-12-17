# What a screen reader is given (accessibility tree), OOD 4.2.5, sidebar layout

## Landmarks on the Files page
banner
navigation "Tools"
navigation "Main Menu"
main
region "Modify files"
region "Favorites"
region "Path breadcrumbs"
region "Directory contents"

## Sidebar, as exposed
- navigation "Main Menu":
  - link "Open OnDemand":
    - /url: /pun/sys/dashboard/
    - img "Open OnDemand"
  - list:
    - listitem:
      - link "Home":
        - /url: /pun/sys/dashboard/
    - listitem:
      - list "Files":
        - listitem:
          - link "Home Directory":
            - /url: /pun/sys/dashboard/files/fs/home/jesse
    - listitem:
      - list "Jobs":
        - listitem:
          - link "Active Jobs":
            - /url: /pun/sys/dashboard/apps/show/activejobs
        - listitem:
          - link "Job Composer":
            - /url: /pun/sys/dashboard/apps/show/myjobs
        - listitem:
          - link "Project Manager":
            - /url: /pun/sys/dashboard/apps/show/projects
    - listitem:
      - list "Clusters":
        - listitem:
          - link "Module Browser":
            - /url: /pun/sys/dashboard/apps/show/module-browser
        - listitem:
          - link "HPC Cluster Shell Access":
            - /url: /pun/sys/shell/ssh/localhost
        - listitem:
          - link "Localhost Shell Access":
            - /url: /pun/sys/shell/ssh/localhost
        - listitem:
          - link "System Status":
            - /url: /pun/sys/dashboard/apps/show/system-status
    - listitem:
      - list "Interactive Apps":
        - listitem:
          - link "XFCE Desktop":
            - /url: /pun/sys/dashboard/batch_connect/sys/bc_desktop/localhost/session_contexts/new
        - listitem:
          - link "JupyterLab":
            - /url: /pun/sys/dashboard/batch_connect/sys/jupyter/session_contexts/new
        - listitem:
          - link "My Interactive Sessions":
            - /url: /pun/sys/dashboard/batch_connect/sessions
    - listitem:
      - list:
        - listitem:
          - link "All Apps":
            - /url: /pun/sys/dashboard/apps/index
  - text: OnDemand 4.2.5
  - link "Open OnDemand license":
    - /url: https://openondemand.org/licensing
    - text: License
  - link "Open OnDemand source code":
    - /url: https://github.com/OSC/ondemand
    - text: Source
  - button "Collapse sidebar" [expanded]

## Top bar, as exposed
- banner:
  - navigation "Tools":
    - button "Search apps and pages"
    - list:
      - listitem:
        - link "Layout":
          - /url: /pun/sys/dashboard/settings/layout
      - listitem:
        - button "Develop"
      - listitem:
        - button "Help"
      - listitem:
        - link "Logged in as jesse" [disabled]:
          - /url: "#"
      - listitem:
        - link "Log Out":
          - /url: /logout

## Tab order to the first stop in the page content
1. [skip] a "Skip Navigation"
2. [topbar] button "Search apps and pages" expanded=false
3. [topbar] a "Layout"
4. [topbar] button "Develop" expanded=false
5. [topbar] button "Help" expanded=false
6. [topbar] a "Logged in as jesse"
7. [topbar] a "Log Out"
8. [sidebar] a "Open OnDemand"
9. [sidebar] a "Home"
10. [sidebar] a "Home Directory"
11. [sidebar] a "Active Jobs"
12. [sidebar] a "Job Composer"
13. [sidebar] a "Project Manager"
14. [sidebar] a "Module Browser"
15. [sidebar] a "HPC Cluster Shell Access"
16. [sidebar] a "Localhost Shell Access"
17. [sidebar] a "System Status"
18. [sidebar] a "XFCE Desktop"
19. [sidebar] a "JupyterLab"
20. [sidebar] a "My Interactive Sessions"
21. [sidebar] a "All Apps"
22. [sidebar] a "Open OnDemand license"
23. [sidebar] a "Open OnDemand source code"
24. [sidebar] button "Collapse sidebar" expanded=true
25. [content] a "Open in Terminal"

## Order of regions
skip > topbar > sidebar > content

## Search button, as exposed
- button "Search apps and pages"

## Search dialog, as opened
- dialog "Search apps and pages":
  - text: Search apps and pages
  - combobox "Search apps and pages" [expanded]
  - button "Close search"
  - listbox "Search apps and pages":
    - option "Home" [selected]
    - option "Home Directory , in Files"
    - option "Active Jobs , in Jobs"
    - option "Job Composer , in Jobs"
    - option "Project Manager , in Jobs"
    - option "Module Browser , in Clusters"
    - option "HPC Cluster Shell Access , in Clusters"
    - option "Localhost Shell Access , in Clusters"
    - option "System Status , in Clusters"
    - option "XFCE Desktop , in Interactive Apps"
    - option "JupyterLab , in Interactive Apps"
    - option "My Interactive Sessions , in Interactive Apps"
    - option "All Apps"
    - option "Restart Web Server , in Develop"
    - option "Developer Documentation , in Develop"
    - option "My Sandbox Apps (Development) , in Develop"
  - status: 16 results
  - text: Up and down arrows to move, Enter to open, Esc to close
  - button "Turn off the / shortcut"

## After typing "jobs"
{
 "status": "3 results",
 "active": "Active Jobs, in Jobs",
 "selected": "true",
 "expanded": "true",
 "controls": true
}

## Page behind the open dialog
{"modal":"true","inert":[true,true]}

## Sidebar collapsed to icons, as exposed
- navigation "Main Menu":
  - link "Open OnDemand":
    - /url: /pun/sys/dashboard/
    - img "Open OnDemand"
  - list:
    - listitem:
      - link "Home":
        - /url: /pun/sys/dashboard/
    - listitem:
      - list "Files":
        - listitem:
          - link "Home Directory":
            - /url: /pun/sys/dashboard/files/fs/home/jesse
    - listitem:
      - list "Jobs":
        - listitem:
          - link "Active Jobs":
            - /url: /pun/sys/dashboard/apps/show/activejobs
        - listitem:
          - link "Job Composer":
            - /url: /pun/sys/dashboard/apps/show/myjobs
        - listitem:
          - link "Project Manager":
            - /url: /pun/sys/dashboard/apps/show/projects
    - listitem:
      - list "Clusters":
        - listitem:
          - link "Module Browser":
            - /url: /pun/sys/dashboard/apps/show/module-browser
        - listitem:
          - link "HPC Cluster Shell Access":
            - /url: /pun/sys/shell/ssh/localhost
        - listitem:
          - link "Localhost Shell Access":
            - /url: /pun/sys/shell/ssh/localhost
        - listitem:
          - link "System Status":
            - /url: /pun/sys/dashboard/apps/show/system-status
    - listitem:
      - list "Interactive Apps":
        - listitem:
          - link "XFCE Desktop":
            - /url: /pun/sys/dashboard/batch_connect/sys/bc_desktop/localhost/session_contexts/new
        - listitem:
          - link "JupyterLab":
            - /url: /pun/sys/dashboard/batch_connect/sys/jupyter/session_contexts/new
        - listitem:
          - link "My Interactive Sessions":
            - /url: /pun/sys/dashboard/batch_connect/sessions
    - listitem:
      - list:
        - listitem:
          - link "All Apps":
            - /url: /pun/sys/dashboard/apps/index
  - button "Expand sidebar"

## Phone: menu button
- button "Open the main menu"

## Phone: menu opened
{"expanded":"true","focusIn":true,"visible":"visible"}

## Layout page, as exposed
- main:
  - heading "Layout" [level=1]
  - status: Your layout was saved.
  - paragraph: Choose how the dashboard's menus are arranged. Your choice is saved to your account and applies wherever you sign in.
  - list:
    - listitem:
      - button "Use the classic top bar"
    - listitem:
      - button "Use the sidebar" [disabled]
  - paragraph: You are using the sidebar.
