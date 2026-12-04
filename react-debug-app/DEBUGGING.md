# React Debugging Log – Task Tracker

Checkpoint: debugging a sample React application with React Developer Tools · December 4, 2026

## Checkpoint requirements

| # | Requirement | Where it is covered |
| --- | --- | --- |
| 1 | Set up a sample React app with multiple components, state and props | `src/` (6 components, state in `App`); see [Overview](#overview) |
| 2 | Install React Developer Tools | [Setup](#setup) |
| 3 | Inspect the component tree | [Overview](#overview) diagram; `report-buggy.txt` |
| 4 | Identify issues (state, props, behaviour) | [Debugging process](#debugging-process): 5 bugs |
| 5 | Diagnose and fix with DevTools | Each bug: what DevTools showed, root cause, fix |
| 6 | Document the process | This file |
| 7 | Verify the app works | [Verification](#verification): inspector rerun + 5 passing tests |

## Overview

Five bugs were found in the Task Tracker sample app and all five are fixed. After the fixes, all 5 regression tests pass and the browser console shows no warnings. Four of the bugs were visible as soon as the app was inspected. The fifth (a mutated state array) was hidden behind a missing prop and only showed up after that prop was fixed.

The app is React 18 + Vite: a to-do list where you can add, tick off, delete and filter tasks, with a completion counter. `App` owns all state (`tasks`, `filter`) and passes data and callbacks down as props to five child components: `AddTaskForm`, `FilterBar`, `TaskList` → `TaskItem`, and `Stats`.

![Component tree with bugs marked](docs/component-tree.png)

State lives only in `App`. Every bug is either a wrong value in that state or a prop that went wrong on its way down.

| # | Bug | Category | Component | What the user saw |
| --- | --- | --- | --- | --- |
| 1 | Filter state starts as `"All"` but is compared with `"all"` | Incorrect state value | `App` | Empty list on first load; no filter button highlighted |
| 2 | Parent passes `onToggle`; child reads `onToggleTask` | Missing prop | `TaskItem` | Checkboxes did nothing |
| 3 | `toggleTask` mutates the task, then calls `setTasks` with the same array | State mutation | `App` | State changed but the screen never re-rendered |
| 4 | `Stats` copies props into `useState` once | Stale derived state | `Stats` | Counter stuck at "1 of 3" forever |
| 5 | New ids come from `tasks.length + 1` | Duplicate keys | `App` → `TaskItem` | Duplicate-key error after a delete; deleting one task removed two |

## Setup

1. Run the app: `npm install`, then `npm run dev`, then open http://localhost:5173. The original buggy code is kept in `buggy-src/` for comparison.
2. Install React DevTools in one of two ways:
    - Browser extension: add "React Developer Tools" from the Chrome Web Store or Firefox Add-ons. Reload the app, open the browser's developer tools (F12), and look for the ⚛️ Components and Profiler tabs.
    - Standalone app (for Safari, React Native or embedded webviews): run `npx react-devtools`, then add `<script src="http://localhost:8097"></script>` to `index.html` above the app script.
3. In the Components tab, click a component in the tree. The right-hand pane then shows its props, hooks (state) and which component rendered it.

How this session inspected the app: the work ran in a headless environment, which cannot load a browser extension. Instead, `tools/devtools_inspect.py` (Playwright) registers a minimal `__REACT_DEVTOOLS_GLOBAL_HOOK__` before React loads. That is the same hook the DevTools extension installs. The script captures every committed fiber tree and prints each component's props and `useState` values after each user action. The values below are the same ones the Components tab shows.

## Debugging process

Each bug was found the same way: do one thing in the app, compare what the screen shows with what DevTools shows, then move up the tree to the component that owns the wrong value.

### Bug 1 – Empty list on first load (incorrect state value)

- Symptom: the page says "No tasks to show." even though three tasks exist.
- DevTools: selecting `App` shows `State[0]` with all 3 tasks, so the data is there. `State[1]` (the filter) is `"All"`. Selecting `TaskList` shows `tasks=[]`, so the data is lost in between. `FilterBar` gets `filter="All"`, while its buttons are `all / active / done`, so none is highlighted.

  ```
  <App>
    hooks: State[0]=[{id: 1, …}, {id: 2, …}, {id: 3, …}]  State[1]="All"
    <FilterBar>   props: filter="All"
    <TaskList>    props: tasks=[]
  ```
- Root cause: `useState('All')`, but the filter compares lower-case strings. Every task falls through to `return false`.
- Fix: `useState('all')`. In DevTools you can confirm this before editing the code by double-clicking the `"All"` value in the hooks pane and typing `all`. The list appears at once.

### Bug 2 – Checkboxes do nothing (missing prop)

- Symptom: clicking a checkbox has no effect and shows no error.
- DevTools: each `TaskItem` shows props `task`, `onToggle` and `onDelete`. The code reads `onToggleTask`, a prop that never arrives. Because the call was written as `onToggleTask?.(task.id)`, the optional chaining hid the error.
- Root cause: the parent and child use different names for the same prop.
- Fix: rename the prop to `onToggle` in `TaskItem` and remove the `?.` so any future mismatch fails loudly.

### Bug 3 – Toggle changes state but not the screen (state mutation)

This bug only showed up after fixing bug 2. After a click, DevTools showed `App` → `State[0]` with "Review pull request" set to `done: true`. But the checkbox, the strike-through and the counter did not change (`report-after-fix1.txt`).

- Root cause: `task.done = !task.done; setTasks(tasks)` changes the existing array and passes back the same reference. React compares state with `Object.is`, sees no change, and skips the render. DevTools reads the live object, which is why it showed the new value.
- Fix: build a new array immutably: `setTasks(prev => prev.map(t => t.id === id ? { ...t, done: !t.done } : t))`. `addTask` and `deleteTask` were also switched to the functional `prev =>` form.
- Useful setting: in DevTools Settings → General, turn on "Highlight updates when components render". With the bug, a click flashes nothing. After the fix, `App`, `TaskList` and `Stats` flash.

### Bug 4 – Counter stuck at "1 of 3" (stale derived state)

- Symptom: after adding, deleting or ticking tasks, the counter still says "1 of 3 tasks completed".
- DevTools: `Stats` receives the up-to-date `tasks` prop (4 items after the add step), but its own hooks still show `State[0]=3  State[1]=1`.
- Root cause: `useState(tasks.length)` uses the prop only as the starting value, on the first render. Later prop changes are ignored.
- Fix: drop the state and calculate on each render: `const total = tasks.length; const completed = tasks.filter(t => t.done).length;`. The hooks section of `Stats` is now empty, which is correct for a component that only displays data.

### Bug 5 – Duplicate keys after a delete

- Symptom: after deleting task 1 and adding "Book venue", the console shows "Encountered two children with the same key, `3`".
- DevTools: the tree shows two `<TaskItem key="3">` entries ("Plan sprint demo" and "Book venue"). `App` state confirms both have `id: 3`. Because `deleteTask` filters by id, deleting either one removes both.
- Root cause: `id: tasks.length + 1` reuses ids once the list gets shorter.
- Fix: `id: crypto.randomUUID()`. The tree now shows unique UUID keys and the console is clean.

## Verification

The fixed app was checked in two ways. The same inspection script was rerun on the same user actions, and Vitest regression tests were run. Each test fails on the original code and passes on the fixed code.

| Step | Before the fixes | After the fixes |
| --- | --- | --- |
| Initial load | "No tasks to show.", filter `"All"` | 3 tasks listed, filter `"all"`, "all" button highlighted |
| Tick "Review pull request" | Nothing changes, "1 of 3" | Ticked and struck through, "2 of 3" |
| Delete task 1, add 2 tasks | Two `key="3"` items, "1 of 3", console error | Unique UUID keys, "1 of 4", console clean |

| Regression test | Original code | Fixed code |
| --- | --- | --- |
| Bug 1 – all tasks shown on first load | Fail | Pass |
| Bugs 2 & 3 – checkbox toggles and re-renders | Fail | Pass |
| Bug 4 – stats follow the task list | Fail | Pass |
| Bug 5 – unique ids, independent deletes, no console errors | Fail | Pass |
| Active and done filters | Pass | Pass |

Run the tests with `npm test`. Run the inspection with `npm run dev`, then `python3 tools/devtools_inspect.py`. The full before and after output is in `report-buggy.txt` and `report-fixed.txt`.

## Lessons and DevTools techniques

The most useful habit was to follow a wrong value up the tree until it was correct, then look at the code between those two components.

- Compare props with state: when a child's props are wrong, look at its parent. When state is wrong, look at the component's own hooks (bugs 1 and 4).
- Read the actual prop names: in the props pane, `onToggle` sat next to code that read `onToggleTask`. Optional chaining such as `?.()` can hide this kind of mismatch (bug 2).
- Treat "state changed but the screen didn't" as a mutation clue. Use "Highlight updates when components render" to check whether a render happened (bug 3).
- Don't copy props into state unless you mean "initial value". If you do, name it `initialX` (bug 4).
- Check keys in the tree: DevTools shows `key` next to each element, so duplicates are easy to spot (bug 5).
- Edit values live: double-clicking a prop or state value in DevTools lets you test a fix before changing the code.
- Other features worth knowing: the search box to find a component, "Inspect the matching DOM element" (eye icon), `$r` in the console for the selected component, and the Profiler tab's "Why did this render?" (turn on recording in Settings → Profiler).
