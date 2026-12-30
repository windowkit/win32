'use strict';

// setCursorImage: what Windows has for the window's cursor after it — the
// size, the hot spot and a pixel read back from the cursor itself — and
// setCursor taking it away again.

const assert = require('node:assert');
const win32 = require('../index.js');

const events = [];
win32.start((e) => events.push(e));

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function until(pred, what, ms = 4000) {
  const started = Date.now();
  while (!pred()) {
    if (Date.now() - started > ms) throw new Error(`timed out waiting for ${what}`);
    await sleep(20);
  }
}

async function main() {
  const id = win32.createWindow({ title: 'cursor', width: 200, height: 150 });
  await until(() => events.some((e) => e.type === 'window-ready'), 'window-ready');

  assert.equal(win32.windowCursor(id), null, 'a new window has the arrow');
  assert.throws(() => win32.setCursorImage(id, new Uint8Array(4), 4, 4, 0, 0), RangeError);
  assert.throws(() => win32.setCursorImage(id, null, 4, 4), TypeError);

  // 32x32, the first pixel half-transparent orange
  const rgba = new Uint8Array(32 * 32 * 4).fill(255);
  rgba.set([255, 128, 0, 128]);
  win32.setCursorImage(id, rgba, 32, 32, 16, 8);
  await until(() => win32.windowCursor(id), 'the picture');
  assert.deepStrictEqual(win32.windowCursor(id), {
    width: 32,
    height: 32,
    hotX: 16,
    hotY: 8,
    pixel: [255, 128, 0, 128],
  });

  // a hot spot outside the picture is brought inside it
  win32.setCursorImage(id, new Uint8ClampedArray(8 * 8 * 4), 8, 8, 40, -3);
  await until(() => win32.windowCursor(id)?.width === 8, 'the second picture');
  const clear = win32.windowCursor(id);
  assert.deepStrictEqual([clear.hotX, clear.hotY], [7, 0]);

  win32.setCursor(id, 'text');
  await until(() => win32.windowCursor(id) === null, 'the system cursor back');

  win32.setCursorImage(id, rgba, 32, 32, 0, 0);
  await until(() => win32.windowCursor(id), 'a picture to destroy with the window');
  win32.destroyWindow(id);
  console.log('cursor    : ok');
}

main().then(
  () => {
    win32.stop();
    process.exit(0);
  },
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
