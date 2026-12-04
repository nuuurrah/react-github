"""Headless stand-in for the React DevTools "Components" tab.

Registers a minimal __REACT_DEVTOOLS_GLOBAL_HOOK__ before React loads (the same
hook the DevTools extension installs), captures every committed fiber root, and
dumps each component with its props and useState values. It then runs a few user
interactions and prints the tree after each one, plus any console warnings.
Usage: python3 tools/devtools_inspect.py http://localhost:5173
"""
import sys, json
from playwright.sync_api import sync_playwright

HOOK = r"""
(() => {
  const roots = new Set();
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
    supportsFiber: true, renderers: new Map(), isDisabled: false,
    inject(r) { const id = this.renderers.size + 1; this.renderers.set(id, r); return id; },
    onCommitFiberRoot(id, root) { roots.add(root); },
    onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
  };
  const fmt = (v, d = 0) => {
    if (typeof v === 'function') return 'ƒ ' + (v.name || 'anonymous') + '()';
    if (Array.isArray(v)) return d > 1 ? '[…]' : '[' + v.map(x => fmt(x, d + 1)).join(', ') + ']';
    if (v && typeof v === 'object') return d > 1 ? '{…}' :
      '{' + Object.entries(v).map(([k, x]) => k + ': ' + fmt(x, d + 1)).join(', ') + '}';
    return JSON.stringify(v);
  };
  const hooksOf = (f) => {
    const out = []; let h = f.memoizedState;
    while (h && typeof h === 'object' && 'next' in h) {
      if (h.queue && 'lastRenderedState' in h.queue) out.push(fmt(h.memoizedState));
      h = h.next;
    }
    return out;
  };
  window.__dumpTree = () => {
    const lines = [];
    const walk = (f, depth) => {
      while (f) {
        let d = depth;
        if (typeof f.type === 'function') {
          const name = f.type.displayName || f.type.name;
          const props = Object.entries(f.memoizedProps || {})
            .filter(([k]) => k !== 'children').map(([k, v]) => `${k}=${fmt(v)}`);
          const key = f.key != null ? ` key="${f.key}"` : '';
          lines.push('  '.repeat(depth) + `<${name}${key}>`);
          if (props.length) lines.push('  '.repeat(depth + 1) + 'props: ' + props.join('  '));
          const hs = hooksOf(f);
          if (hs.length) lines.push('  '.repeat(depth + 1) + 'hooks: ' + hs.map((s, i) => `State[${i}]=${s}`).join('  '));
          d = depth + 1;
        }
        walk(f.child, d);
        f = f.sibling;
      }
    };
    for (const r of roots) walk(r.current.child, 0);
    return lines.join('\n');
  };
})();
"""

def main(url):
    with sync_playwright() as p:
        b = p.chromium.launch(); page = b.new_page()
        logs = []
        page.on('console', lambda m: logs.append(f'[{m.type}] {m.text}') if m.type in ('warning', 'error') else None)
        page.add_init_script(HOOK)
        page.goto(url); page.wait_for_selector('h1')
        def snap(label):
            print(f'\n===== {label} =====')
            print('UI list :', page.locator('ul li span').all_inner_texts() or page.locator('main p').first.inner_text())
            print('UI stats:', page.locator('.stats').inner_text())
            print(page.evaluate('__dumpTree()'))
        snap('1. Initial load')
        page.get_by_role('button', name='all', exact=True).click(); snap('2. After clicking "all" filter')
        page.get_by_label('Toggle Review pull request').click(); snap('3. After ticking "Review pull request"')
        page.get_by_label('Delete Write project brief').click()
        for t in ('Book venue', 'Send invites'):
            page.get_by_label('New task').fill(t); page.get_by_role('button', name='Add').click()
        snap('4. After deleting task 1 and adding two tasks')
        print('\n===== Console warnings/errors =====')
        print('\n'.join(dict.fromkeys(l.split('\n')[0][:300] for l in logs)) or '(none)')
        b.close()

main(sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:5173')
