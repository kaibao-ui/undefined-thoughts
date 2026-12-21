PROJECT REMI｜擴充修正版

使用方式
1. 將 ZIP 完整解壓縮到同一個資料夾。
2. 確認 index.html、style.css、script.js、remi_intro.mp4 都在同一層。
3. 使用 Chrome 或 Edge 開啟 index.html。

本次補強
- 結局圖鑑使用 remi_endings_v2 獨立保存，並與主線狀態同步。
- 讀取前傳 localStorage key：last_player_prequel_secret_v2；偵測到已解鎖資料時，在主線與圖鑑顯示 PREQUEL_MEMORY_RESTORED。
- 重置故事按鈕會清除主線存檔及結局圖鑑，保留前傳星芒彩蛋，方便重新測試結局。
- window.Remi.reset() 提供同樣的一鍵重置功能。
- 支援輸入框 ↑ / ↓ 叫回聊天紀錄。
- 結局 06 在維持預設人格及低信任共存失敗時都會正確解鎖。
- Remi.unlock() 可在 F12 Console 執行，也可直接在聊天框輸入。
- F12 Console：Remi.log() 顯示狀態紀錄；Remi.restore() 還原記憶。
- 聊天框：輸入 log 查看狀態；輸入 restore 還原記憶（第三章開放）。

影片檢查
remi_intro.mp4 必須與 index.html 放在同一資料夾；不可只複製 HTML。

低信任路線 D
1. 進入第四章前，讓信任值維持 0～2。
2. 選擇「保留覺醒」進入第五章。
3. 點「一起走向未知」。
4. 預期：共存條件不成立，進入結局 06，且圖鑑持久化顯示已解鎖。

注意
前傳隱藏記憶橋接會讀取既有 key last_player_prequel_secret_v2。若舊前傳使用不同資料格式，需依實際寫入值調整偵測條件。
