# Changelog

## 0.6.3 — 2026-12-26

- 修复：支持小红书新的分享短链域名 `xhslink.cn`（之前会被当成普通网页抓取而失败）。
- 修复：小红书笔记页改用移动端 UA 抓取，避免桌面 UA 被重定向到登录页而报「打不开这篇笔记」。
- 修复：小红书打不开时的提示会区分登录跳转（提示重新分享）和 404（提示稍后再试或确认笔记是否公开）。
- 之前抓取失败的小红书链接（`xhslink.com`、`xhslink.cn` 或完整笔记链接；其中 `xhslink.cn` 之前会被当成普通网页），点「重试」会按小红书重新处理。

## 0.6.2 — 2026-10-08

- 修复：有些网络的 IPv6 线路会重置到 Spotify 等网站的连接（浏览器会自动改走 IPv4，所以浏览器能打开）。现在连接失败时会自动改用 IPv4 再试一次，网页抓取、小红书和 Spotify 都适用。

## 0.6.1 — 2026-10-08

- 支持 Spotify 播客单集链接（`open.spotify.com/episode/…`、`spotify.link` 短链）。Spotify 的音频是加密的，Reverie 会读取节目信息，到 Apple Podcasts 公开目录和节目 RSS 里找到同一期的公开音频再转录；Spotify 独家节目会提示换其他平台的链接。
- 之前被当成网页、抓取失败的 Spotify 链接，点「重试」会按播客重新处理。
- 网络错误不再只显示 `fetch failed`，会写明连不上哪个网站和原因（超时、连接被重置等）。

## 0.6.0 — 2026-10-07

- 首次开源发布。插件改名为 **Reverie**，包名由 `my-reader-dsh` 改为 `dsh-reverie`。
- 数据目录改为 `storages/reverie/`；首次启动时自动复制旧目录 `storages/my-reader/` 的数据，旧目录保留。
- 插件对话工作区改为 `~/Reverie`。
- 新增 `config.toolchain`：可以手动指定 yt-dlp、ffmpeg、mlx-whisper / faster-whisper 的路径。
- 补充版权与来源声明：`NOTICE.md`、改编文件的文件头、构建产物里的许可说明，以及自动生成的 `THIRD_PARTY_LICENSES.md`。
