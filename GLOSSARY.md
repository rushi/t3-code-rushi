# Herdr T3

A layout for Herdr App that lets a person run many agents at once and look only at the ones that need them.

## From Herdr

**Space**:
A Project opened on one machine, with its tabs.
_Avoid_: workspace; don't call a Space a project

**Project** (T3 Code's concept):
The record of a folder on one machine. It stays after its Space closes, and New can reopen it on the same machine in the same folder.
_Avoid_: bookmark

**Agent**:
A terminal program that reports its status (working, blocked, done, idle) to Herdr.
_Avoid_: thread (T3 Code's word), session

**Sub-agent**:
An agent started by another agent, listed under its parent.
_Avoid_: child, worker

**Top-level agent**:
An agent that isn't a sub-agent.

**Program**:
A terminal program that reports no status, such as lazygit or vite.
_Avoid_: tool, app

**Machine**:
A computer managed by `hc machine`: this one, or a remote one reached over ssh.
_Avoid_: host, server

## Sidebar

**Inbox**:
The sidebar organized by attention: agents that need you are cards at the top, the rest are put away in the shelves at the bottom.
_Avoid_: Focus (its old name), notifications

**Lists**:
The sidebar organized by Space, made of two lists, Spaces and Agents.
_Avoid_: list mode

**Card**:
An entry at the top of the Inbox standing for one agent (or for a mod pane that declares `inbox: true`).

**Shelf**:
A foldable group at the bottom of the Inbox: Working, Snoozed, Settled.
_Avoid_: drawer, folder

**Pinned**:
The group of pinned agents, in the order the person gave them. The Inbox and the Agents list share one set of pins.

## Status

**Agent in view**:
The agent in the focused pane.
_Avoid_: current agent, selected agent

**Unread done**:
An agent that is done and that the person hasn't looked at yet, shown as a dot.

**Settle**:
The person puts a finished agent away. It comes back by itself when it has new work.
_Avoid_: archive, dismiss, complete

**Snooze**:
Hides an agent that doesn't need you until a time you pick. When the time comes it returns to its place, marked Woke.
_Avoid_: remind me later, mute

**Woke**:
The mark of an agent that has just come back from Snooze and that the person hasn't looked at yet.

## Places and entry points

**Home**:
Where you land after putting away the agent in view: a hidden space that belongs to no Project. It holds just one thing (a mod or a shell), never an agent.
_Avoid_: dashboard, home page

**Layout options**:
The layout's options in Herdr's Settings › Look (After putting away, Home shows), only for preferences that differ from person to person. The layout has no settings page of its own.
_Avoid_: preferences, config, T3 settings, Layout Settings

**Go to**:
The jump panel opened by `cmd-p`, one row per pane.
_Avoid_: picker (the mod's name); Search is the Inbox's inline search

**Clean up**:
The dialog opened by the trash can in the sidebar's footer and by `cmd-shift-r`, which reclaims what's finished. Settled top-level agents outside the current tab (**Settled**) and empty shells at their prompt (**Idle shells**) are two blocks that fold separately and can be closed by group, row by row or all at once. Each program still running in a space where no agent is at work any more (Left behind) is a card you can go to or stop on its own. A program in a space where an agent is still at work counts as in use and isn't listed.
_Avoid_: Close idle, Clear, Running, Background (old names); recycle bin, Trash (a closed terminal can't be restored)

**Action**:
A command in the Actions row of Details, run in a new tab or a split.
_Avoid_: task, script

**Review**:
What a space has to be reviewed, and the one closable Review tab that shows it. Switching away keeps it; closing releases it.
_Avoid_: diff, changes, review pane

**Space panel**:
The one panel at the window's right, made of file tabs, the generic Files tab and optionally the one Review tab. Its content follows the space across terminal tabs. Open or closed, maximized, the tab list and the current tab are kept per space; the width is one for the whole window. Hiding keeps it; closing releases it.
_Avoid_: side panel, panel bar

**Navigation column**:
The column to the right of the content in a space panel tab: a head and a file tree. Files and Review each keep their own width and open state.
_Avoid_: aside, sidebar, file bar

**Files**:
The shared read-only file tree and preview in the space panel. Each file has a tab; the generic Files tab shows the tree at full width.
_Avoid_: file browser, file explorer
