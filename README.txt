中山國小聯絡簿與學生簽到系統 v4.1 雲端準備版

使用方式：
1. 解壓縮 zip 檔。
2. 用 Chrome 或 Edge 開啟 index.html。
3. 建議點右上角「全螢幕」，搭配教室觸控式大螢幕使用。
4. 聯絡簿會在一般分頁可見時自動嘗試保持螢幕喚醒，不必進入全螢幕才生效。
5. 若 Windows 電源政策、省電模式或瀏覽器不支援導致喚醒失敗，請到 Windows「螢幕與睡眠」和「螢幕保護程式」調整關閉螢幕與睡眠時間。
6. 按「今日聯絡簿」標題旁的「抄寫」，可單獨放大目前日期的聯絡簿，方便學生抄寫；按「返回」或 Esc 恢復完整畫面。
7. 頁面下方或系統設定的「背景與輕音樂」可切換童話花園、廣闊海洋、雲霧森林、流動潮汐、耶誕慢時光或經典靜態背景、調整視窗不透明度。五個動態主題均使用有光影、材質與景深的場景插畫，分別搭配蝴蝶花瓣、魚群氣泡、分層漂霧或潮線波光特效。動畫預設緩慢播放，抄寫時會自動暫停，也會遵循裝置的減少動態效果設定。
8. 輕音樂提供晨光鋼琴（鋼琴旋律）、晨風合奏（鋼琴、笛聲、豎琴與柔和弦樂）、花瓣豎琴（豎琴琶音），三首為不同旋律、節拍與音色的原創無人聲配樂，單獨笛聲已改為有旋律、伴奏與三段變化的合奏曲。已移除細雨、海浪與微風聲。選擇後按播放，可調整音量或停止；重開網頁不會自動播放。偏好設定僅保留在這台裝置，不會分享到家長頁。
9. 新增季節輕音樂：春日新芽（輕盈豎琴與柔笛，三拍子）、夏日微光（清澈鋼琴與輕撥弦音）、秋冬暖光（溫暖弦樂與鋼琴）。連同原本三首，共六首無人聲配樂。
10. 背景與音樂各有獨立的「隨機播放」勾選，預設關閉。背景在五種動態主題中每五分鐘隨機換景；抄寫或分頁隱藏時暫停倒數。音樂需按播放，曲終隨機換曲；取消勾選時循環單曲。隨機順序避免連續重複，每輪依序走完所有選項，停止音樂後不會自行繼續。
11. 動物動畫：森林有山羌、小鳥、梅花鹿；海洋有水母、鯨鯊、小丑魚、海龜；潮汐有招潮蟹、海鷗、水鳥、彈塗魚；花園有獨角仙、喜鵲、蜜蜂。聖誕主題有四隻卡皮巴拉，分別打盹、泡暖湯、戴聖誕帽發呆，搭配飄雪。動物沒有音效。

Firebase 雲端使用方式：
1. 到 https://console.firebase.google.com/ 建立 Firebase 專案。
2. 在 Authentication 啟用「Google」登入提供者。
3. 建立 Cloud Firestore 資料庫。
4. 將 firestore.rules 的內容貼到 Firestore Rules 並發布。
5. 在專案設定新增 Web App，複製 Firebase SDK 設定。
6. 將設定填入 firebase-config.js。
7. 重新開啟 index.html，按「教師 Google 登入」。
8. 老師登入後，資料會先存在本機，也會同步到老師帳號底下的 Firestore。
9. 按「更新家長分享」後，系統會複製家長只讀連結。

早自修專區：
- 預設關閉，可在「系統設定」開啟「顯示早自修專區」。
- 開啟後會在聯絡簿與學生簽到區中間顯示早自修交代事項。
- 早自修內容依日期儲存，可預先編輯其他日期，文字格式沿用聯絡簿格式設定。

家長分享：
- 家長連結會帶有 ?share=分享代碼。
- 老師可勾選「分享學生出席」決定家長是否看到學生出席區。
- 未勾選時，家長只會看到聯絡簿內容。
- 勾選時，家長會看到聯絡簿內容、座號簽到狀態與當日統計。
- 家長看不到學生姓名、歷史紀錄、名單設定與系統設定。
- 老師修改聯絡簿後，需再按一次「更新家長分享」，家長才會看到新版內容。
- 家長分享頁會依實際日期顯示當天聯絡簿；老師可以先編明天或之後的聯絡簿，內容會先排好，但要到該日期才會顯示在家長連結。
- 分享學生出席時，只會分享當天座號簽到狀態。

firebase-config.js 說明：
- firebaseConfig：貼上 Firebase Web App 設定。
- classConfig.classId：班級代號，英文、數字、底線或連字號，例如 class-601。
- classConfig.className：顯示給家長看的班級名稱。
- classConfig.shareId：可留空，系統會用老師帳號與班級代號產生；若要固定連結，可填自訂代碼，例如 cses-601-2026。
- classConfig.temperatureProxyUrl：Cloudflare Worker 氣溫代理網址。部署 workers/zhongshan-temp-worker.js 後，貼上 Worker 網址，例如 https://chses-zhongshan-temp.帳號.workers.dev/zhongshan-temp。

中山國小氣溫代理設定：
1. 到 https://dash.cloudflare.com/ 建立或登入 Cloudflare 帳號。
2. 進入 Workers & Pages，建立 Worker。
3. 將 workers/zhongshan-temp-worker.js 的內容貼上並部署。
4. 複製 Worker 網址，建議使用 /zhongshan-temp 路徑。
5. 將網址填入 firebase-config.js 的 classConfig.temperatureProxyUrl。
6. 重新開啟聯絡簿，頁首氣溫會讀取官方中山國小儀表板 Id=4 的氣溫值。

若使用指令部署：
1. 安裝 Node.js 後，在本資料夾執行 npx wrangler login。
2. 執行 npx wrangler deploy。
3. 將部署後顯示的 workers.dev 網址加上 /zhongshan-temp，填入 firebase-config.js。

本版修改：
- 新增教師 Google 登入入口。
- 新增 Firestore 雲端同步。
- 新增家長只讀分享連結。
- 保留本機 localStorage 備援，Firebase 尚未設定時仍可照常使用。

注意：
若只是直接開啟 index.html，Google 登入可能因瀏覽器或 Firebase 授權網域限制而無法使用。
正式使用建議部署到 HTTPS 網站，例如 Firebase Hosting、GitHub Pages 或學校網站空間。
