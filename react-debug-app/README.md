# Task Tracker: React DevTools debugging exercise

A small React 18 + Vite app that originally had five bugs. They were found with React DevTools-style
inspection and then fixed.

- `src/` is the fixed app. `buggy-src/` is the original code with the bugs, kept for comparison.
- `src/App.test.jsx` has regression tests, one per bug.
- `tools/devtools_inspect.py` is a headless stand-in for the DevTools Components tab. It registers
  `__REACT_DEVTOOLS_GLOBAL_HOOK__` and prints the props and state of every component after each user action.
- `DEBUGGING.md` is the full debugging log (the submission write-up).
- `report-buggy.txt`, `report-after-fix1.txt` and `report-fixed.txt` are the inspector's output.

```bash
npm install
npm run dev                            # http://localhost:5173 (open React DevTools > Components)
npm test                               # 5 regression tests
python3 tools/devtools_inspect.py      # needs: pip install playwright && playwright install chromium
```

| # | Bug | Fix |
|---|-----|-----|
| 1 | `useState('All')` vs lower-case filter values, so the list is empty | `useState('all')` |
| 2 | `TaskItem` reads `onToggleTask`, but the parent passes `onToggle` | rename the prop and remove the silent `?.()` |
| 3 | `toggleTask` mutates the array and calls `setTasks` with the same reference, so nothing re-renders | immutable `prev.map(...)` |
| 4 | `Stats` copies props into `useState`, so the counter goes stale | calculate it on each render |
| 5 | `id: tasks.length + 1` creates duplicate ids and keys after a delete | `crypto.randomUUID()` |
