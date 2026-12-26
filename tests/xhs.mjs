/*! SPDX-License-Identifier: GPL-3.0-only | Reverie (dsh-reverie) — Copyright (C) 2026 Ag (https://github.com/Gniy7Ga)
 * New file by aturzone, 2026-12-26; GPL-3.0-only. */
// Offline loopback test for Xiaohongshu note fetching (no external network).
import assert from 'node:assert/strict';
import http from 'node:http';
import { extractSocial } from '../src/host/social.js';
import { BROWSER_UA } from '../src/host/net.js';

const EXPECTED_MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
const NOTE_ID = '6411cf99000000001300b6d9';
const state = { note: { noteDetailMap: { [NOTE_ID]: { note: {
  noteId: NOTE_ID, type: 'video', title: '周末去哪儿', desc: '第一行[笑哭R]\n第二行 #旅行[话题]# #攻略[话题]#', time: 1700000000000,
  user: { nickname: '小明' }, imageList: [{ urlDefault: 'http://sns-webpic-qc.xhscdn.com/a.jpg' }],
  video: { capa: { duration: 33 }, media: { stream: { h264: [{ masterUrl: 'http://sns-video-bd.xhscdn.com/v.mp4' }], h265: [] } } },
  extra: null } } } } };
const NOTE_HTML = `<html><body><script>window.__INITIAL_STATE__=${JSON.stringify(state).replace('"extra":null', '"extra":undefined')}</script></body></html>`;

const requests = [];
let server;
let port;

await new Promise((resolve, reject) => {
  server = http.createServer((req, res) => {
    const ua = req.headers['user-agent'] ?? '';
    requests.push({ path: req.url, ua, cookie: req.headers.cookie, authorization: req.headers.authorization });
    if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
    if (req.url === '/o/short') { res.writeHead(302, { location: `/explore/${NOTE_ID}?xsec_token=test` }); res.end(); return; }
    if (req.url === `/explore/${NOTE_ID}?xsec_token=test`) {
      if (ua === EXPECTED_MOBILE_UA) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(NOTE_HTML); return; }
      res.writeHead(302, { location: '/login?redirectPath=test' }); res.end(); return;
    }
    if (req.url === '/dead') { res.writeHead(302, { location: `/404?error_msg=${encodeURIComponent('当前笔记暂时无法浏览')}` }); res.end(); return; }
    if (req.url === '/404' || req.url.startsWith('/404?')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<html><body>not found</body></html>'); return; }
    if (req.url === '/login' || req.url.startsWith('/login?')) { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end('<html><body>login</body></html>'); return; }
    res.writeHead(404); res.end();
  });
  server.requestTimeout = 3000;
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
port = server.address().port;

try {
  // Error guidance: /404 is not a token problem; /login keeps the re-share advice.
  await assert.rejects(
    extractSocial({ platform: 'xiaohongshu', url: `http://127.0.0.1:${port}/dead` }, AbortSignal.timeout(5000)),
    (error) => error.message === '小红书打不开这篇笔记（当前笔记暂时无法浏览）。请稍后再试，或确认笔记是否仍然公开可见',
  );
  await assert.rejects(
    extractSocial({ platform: 'xiaohongshu', url: `http://127.0.0.1:${port}/login` }, AbortSignal.timeout(5000)),
    (error) => error.message.includes('请从 App 里点「分享 → 复制链接」') && !error.message.includes('请稍后再试'),
  );

  // Mobile UA: /o/short -> /explore/<id> -> 200 note HTML; every hop uses the mobile UA and no credentials.
  requests.length = 0;
  const page = await extractSocial({ platform: 'xiaohongshu', url: `http://127.0.0.1:${port}/o/short` }, AbortSignal.timeout(5000));
  assert.equal(page.title, '周末去哪儿');
  assert.equal(page.siteName, '小明');
  assert.deepEqual(page.blocks.map((block) => block.text ?? block.src), ['周末去哪儿', '第一行', '第二行 #旅行 #攻略', 'https://sns-webpic-qc.xhscdn.com/a.jpg']);
  assert.deepEqual(page.video, { url: 'https://sns-video-bd.xhscdn.com/v.mp4', duration: 33 });
  assert.deepEqual(requests.map((request) => request.path), ['/o/short', `/explore/${NOTE_ID}?xsec_token=test`]);
  assert.ok(requests.every((request) => request.ua === EXPECTED_MOBILE_UA), 'every hop uses the mobile UA');
  assert.ok(requests.every((request) => !request.cookie && !request.authorization), 'no cookies or authorization headers');

  // Fixture discrimination sanity check (after the assertions it must not satisfy).
  const desktop = await fetch(`http://127.0.0.1:${port}/explore/${NOTE_ID}?xsec_token=test`, { headers: { 'user-agent': BROWSER_UA }, redirect: 'follow' });
  assert.match(desktop.url, /\/login\?redirectPath=test$/);
  const mobile = await fetch(`http://127.0.0.1:${port}/explore/${NOTE_ID}?xsec_token=test`, { headers: { 'user-agent': EXPECTED_MOBILE_UA } });
  assert.equal(mobile.status, 200);
  assert.match(await mobile.text(), /__INITIAL_STATE__/);
  console.log('ok: xhs tests passed');
} finally {
  const closed = new Promise((resolve) => server.close(resolve));
  server.closeAllConnections?.();
  await closed;
}
