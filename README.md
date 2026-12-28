# shortUrl

## 效能

`GET /:code` 的基準（2026-12-28），每次請求都查 Postgres，尚未加快取。

| 情境 | 連線數 | pool `max` | RPS | p50 | p97.5 | p99 |
| --- | --- | --- | --- | --- | --- | --- |
| 存在的短碼（302） | 50 | 5 | 5,764 | 8 ms | 9 ms | 12 ms |
| 不存在的短碼（404） | 50 | 5 | 5,711 | 8 ms | 9 ms | 12 ms |
| 存在的短碼（302） | 200 | 5 | 5,405 | 36 ms | 42 ms | 58 ms |
| 存在的短碼（302） | 50 | 20 | 6,081 | 8 ms | 10 ms | 11 ms |
| 不存在的短碼（404） | 50 | 20 | 5,951 | 8 ms | 10 ms | 12 ms |
| 存在的短碼（302） | 200 | 20 | 5,633 | 35 ms | 40 ms | 41 ms |

每種情境跑 3 次，取 RPS 居中的那一次。18 次測試都沒有逾時、連線錯誤或 5xx。

### 瓶頸

瓶頸是 server 的 Node 主執行緒，不是連線池：壓測時 server 的 CPU 約 107–118%（約用滿一顆核心），壓測工具只用約 19%。所以 pool 從 5 加到 20，RPS 只增加約 4–6%；連線數從 50 加到 200，RPS 沒有增加，p50 則從 8 ms 變成約 36 ms。

### 測試環境

- Apple M2 Pro（10 核）、16 GB RAM、macOS 15.7.9
- Node 22.23.4、Postgres 16.16、autocannon 9.0.0
- server、Postgres、autocannon 都在同一台機器，資料表不到 10 筆，數字不代表正式環境

### 重跑方式

只壓本機，不要壓正式環境。先停掉 `pnpm dev`，避免壓到 dev server。

```bash
cd server
pnpm build
node --env-file=env/local.env dist/index.js
```

另開一個終端機建立短碼，回傳的 `new_url` 就是短碼：

```bash
curl -s -X POST http://localhost:5100/api/shortUrl -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'
```

先跑 5 秒暖機（`-d 5`，不計結果），再跑三種情境：

```bash
pnpm dlx autocannon@9.0.0 -c 50 -d 20 --renderStatusCodes http://localhost:5100/<短碼>
pnpm dlx autocannon@9.0.0 -c 50 -d 20 --renderStatusCodes http://localhost:5100/notexist
pnpm dlx autocannon@9.0.0 -c 200 -d 20 --renderStatusCodes http://localhost:5100/<短碼>
```

302 和 404 會被算進 non-2xx，這是正常的；要確認的是狀態碼表裡沒有 5xx。比較 pool 大小時，修改 `server/src/db.ts` 的 `max`，重新 build 並重啟 server。
