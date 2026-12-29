# 中山國小空品更新驗證

驗證日期：2026/12/29。前端快取版本：`20261228-air-quality`。
環境：Linux、Node.js 24、無頭 Chromium（1366×768）。

## 修改

- `index.html` 的 `app.js` 與 `style.css` 版本參數由 12/22 統一更新為 `20261228-air-quality`，讓瀏覽器重新取得檔案。
- 現有 Worker 與前端資料格式一致，無須改動解析及顯示邏輯。保留缺少 `airQuality` 時的「暫無資料」處理。

## 線上回應與前端對照

以 HTTP GET 檢查設定的 `/zhongshan-temp` 端點，取得 HTTP 200、JSON 與 `Access-Control-Allow-Origin: *`。
當次回傳：

```json
{
  "temperature": 17.4,
  "airQuality": {
    "pm25": 7.9,
    "level": 1,
    "observedAt": "2026/12/29 13:54"
  }
}
```

將這份實際回應透過測試攔截交給完整前端頁面，確認顯示「氣溫 17.4°C」、「空氣品質 · 良好」、綠色背景，以及提示「中山國小 PM₂.₅ 7.9 μg/m³ · 2026/12/29 13:54」。因此當次線上 Worker 已包含新版欄位；本次未執行部署。

## 驗證結果

- Chromium 確認實際載入帶有新版本參數的 JavaScript 與 CSS，頁面無未捕捉的 JavaScript 錯誤。
- 以模擬官方上游資料執行本機 Worker，再將輸出交給前端：等級 1～6 分別顯示良好、普通、偏差、不良、很差、危害，背景依序為綠、黃、橘、紅、紫、紫紅；PM₂.₅ 與觀測時間提示一致。
- Worker 可解析字串或物件形式的 `d.Data`，使用 `RtPmData` 而非城市 AQI；PM₂.₅ 為 0 仍有效，缺少氣溫時仍可回傳空品。
- 新版有效資料切換為舊版僅含 `temperature` 的回應時，氣溫保留，空品回復灰色 `data-level="0"` 與「空氣品質 · 暫無資料」，並清除先前 PM₂.₅ 提示。
- `airQuality` 缺失、null、空物件、負值、無效等級或錯誤型別，以及 HTTP 502、斷線、JSON 格式錯誤，均回復暫無資料；之後取得有效回應可恢復顯示。
- 保留前端每 10 分鐘更新與 `fetch(..., {cache:'no-store'})`；Worker 使用 `/zhongshan-temp-cache-v2`，命中快取不重抓上游，成功回應保留 600 秒邊緣快取。
- Worker 上游失敗或資料無法解析時，回傳 HTTP 502、`airQuality: null` 與 `Cache-Control: no-store`，不寫入快取；OPTIONS、405、404 檢查通過。
- `node --check app.js`、`node --check workers/zhongshan-temp-worker.js`、`git diff --check` 通過。
