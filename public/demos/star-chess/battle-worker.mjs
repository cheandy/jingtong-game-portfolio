import { loadPyodide } from './python/pyodide.mjs';

async function initialize() {
  const archive = new URL('./battle-engine.zip', import.meta.url);
  const [python, response] = await Promise.all([
    loadPyodide({ indexURL: new URL('./python/', import.meta.url).href }),
    fetch(archive),
  ]);
  if (!response.ok) throw new Error('Missing battle engine');
  python.unpackArchive(await response.arrayBuffer(), 'zip', { extractDir: '/star-chess' });
  python.runPython(`
import sys, json
sys.path.insert(0, "/star-chess")
from battle import run

def resolve_battle(body):
    return json.dumps(run(json.loads(body)), ensure_ascii=False, allow_nan=False)
`);
  return python.globals.get('resolve_battle');
}

const engine = initialize();
self.onmessage = async ({ data }) => {
  try {
    const battle = await engine;
    self.postMessage({ type: 'runtime-ready' });
    self.postMessage({ type: 'battle', body: battle(data) });
  } catch {
    self.postMessage({ type: 'error' });
  }
};
