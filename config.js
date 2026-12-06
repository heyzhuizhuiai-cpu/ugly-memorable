// ===== 研究者設定（上線前只需要改這個檔案）=====
const CONFIG = {
  // DataPipe 實驗 ID（pipe.jspsych.org，資料存到研究帳號的 Google 雲端硬碟）。留空＝本機測試模式，結束時下載 CSV。
  DATAPIPE_DATA_ID: "IRo4iGOyosgy",
  // 第二個 DataPipe 實驗 ID，只存 Email，與作答資料分開存放。留空＝不顯示留 Email 的頁面。
  DATAPIPE_EMAIL_ID: "jqAvijZlelTq",
  // 第三個 DataPipe 實驗 ID，存前測評分（pretest.html）。留空＝結束時下載 CSV。
  DATAPIPE_PRETEST_ID: "13OkJksnbFA7",
  // 使用 DataPipe 的平衡分派（需在 DataPipe 開啟 condition assignment，數量設為 4）。
  USE_BALANCED_ASSIGNMENT: true,

  // 一週後測驗網址（發布到 GitHub Pages 後改成自己的網址）
  T2_URL: "https://heyzhuizhuiai-cpu.github.io/ugly-memorable/t2.html",

  STUDY_MS: 4000,        // 每張海報呈現毫秒數
  DISTRACTOR_MS: 60000,  // 干擾作業長度（1 分鐘）
  RECALL_MS: 180000,     // T2 自由回憶時間上限（3 分鐘）
  // 參與者有疑問或想刪除資料時的聯絡信箱。請另外申請「研究專用」信箱，不要用個人或學校信箱。
  // 留空＝頁面上不顯示任何聯絡方式。網站上不會出現姓名、學號、學校或系所。
  CONTACT_EMAIL: "hey.zhuizhui.ai@gmail.com",

  // 展示版：true 時不儲存資料、不阻擋重複作答，結束頁提供第二次測驗的試做連結。正式施測請保持 false。
  DEMO: false,
};
const contactLine = () => CONFIG.CONTACT_EMAIL
  ? `<p class="note">有任何問題或想刪除資料，請來信：${CONFIG.CONTACT_EMAIL}</p>` : "";

// 網址加上 ?debug=1 可快速試玩：海報維持正式的 4 秒，只縮短算術與回憶時間
if (new URLSearchParams(location.search).get("debug") === "1") {
  CONFIG.DISTRACTOR_MS = 8000;
  CONFIG.RECALL_MS = 10000;
  CONFIG.DEBUG = true;
}
