// 刺激材料與共用試驗。四種條件：
// c0 好看・平穩  c1 好看・衝突  c2 不好看・平穩  c3 不好看・衝突
const N_SETS = 16;   // 學習用海報組數（每組 4 個版本；每種條件 4 組）
const N_FOILS = 16;  // 新圖（F01–F08 立即測驗，F09–F16 一週後測驗）

const condInfo = (cond) => ({
  cond,
  aesthetics: cond < 2 ? "high" : "low",
  conflict: cond % 2 === 1 ? "high" : "low",
});

const pad = (n) => String(n).padStart(2, "0");

// 拉丁方：同一組海報在 4 份清單中輪替版本，每人每組只看一個版本
function studyItems(list) {
  return Array.from({ length: N_SETS }, (_, s) => {
    const cond = (s + list) % 4;
    return { item: `S${pad(s + 1)}`, src: `stimuli/S${pad(s + 1)}_c${cond}.svg`, old: true,
             half: s < N_SETS / 2 ? "immediate" : "week", ...condInfo(cond) };
  });
}

function foilItems(half) {
  return Array.from({ length: N_FOILS }, (_, f) => ({
    item: `F${pad(f + 1)}`, src: `stimuli/F${pad(f + 1)}.svg`, old: false,
    half: f < N_FOILS / 2 ? "immediate" : "week", ...condInfo(f % 4),
  })).filter((x) => x.half === half);
}

const RECOG_CHOICES = ["確定看過", "可能看過", "可能沒看過", "確定沒看過"];

function recognitionTrials(jsPsych, items, phase) {
  return jsPsych.randomization.shuffle(items).map((it) => ({
    type: jsPsychImageButtonResponse,
    stimulus: it.src,
    render_on_canvas: false,
    prompt: phase === "T2" ? "<p>這張海報，你在一週前的測驗中看過嗎？</p>" : "<p>這張海報，你在第一階段看過嗎？</p>",
    choices: RECOG_CHOICES,
    button_layout: "grid",
    grid_columns: 2,
    data: { task: "recognition", phase, ...it },
    on_finish: (d) => {
      d.said_old = d.response < 2;
      d.confidence = [2, 1, 1, 2][d.response]; // 2＝確定、1＝可能
      d.correct = d.said_old === d.old;
    },
  }));
}

// 兩兩比較（PK）附加題：放在短延遲辨識之後，只用已測過的 S01–S08（T2 的 S09–S16 不可再曝光）。
// 四種條件兩兩配對共 6 組；每種條件出現 3 次，輪流使用該條件的 2 張海報；左右位置隨機。
const PK_PAIRS = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];

function pkTrials(jsPsych, study) {
  const tested = study.filter((x) => x.half === "immediate");
  const byCond = [0, 1, 2, 3].map((c) => jsPsych.randomization.shuffle(tested.filter((x) => x.cond === c)));
  const used = [0, 0, 0, 0];
  const next = (c) => byCond[c][used[c]++ % byCond[c].length];
  return jsPsych.randomization.shuffle(PK_PAIRS).map((pair, i) => {
    const [left, right] = jsPsych.randomization.shuffle(pair.map(next));
    return {
      type: jsPsychHtmlButtonResponse,
      stimulus: "<p class='pk-q'>哪一張讓你印象比較深刻？</p>",
      choices: [left.src, right.src],
      button_html: (src) => `<button class="pk-btn"><img src="${src}" alt=""></button>`,
      data: {
        task: "pk", pk_index: i + 1, pair: `c${pair[0]}-c${pair[1]}`,
        left_item: left.item, left_cond: left.cond, right_item: right.item, right_cond: right.cond,
      },
      on_finish: (d) => {
        const chosen = d.response === 0 ? left : right;
        Object.assign(d, { chosen_side: d.response === 0 ? "left" : "right", chosen_item: chosen.item,
                           chosen_cond: chosen.cond, chosen_aesthetics: chosen.aesthetics, chosen_conflict: chosen.conflict });
      },
    };
  });
}

function saveTrial(jsPsych, filename) {
  if (CONFIG.DEMO) {
    return { type: jsPsychCallFunction, func: () => {} };  // 展示版：不儲存、不下載任何資料
  }
  if (!CONFIG.DATAPIPE_DATA_ID) {
    return { type: jsPsychCallFunction, func: () => CONFIG.DEBUG
      ? (window.lastCsv = jsPsych.data.get().csv())          // 試玩模式：不下載
      : jsPsych.data.get().localSave("csv", filename) };    // 本機測試：下載 CSV
  }
  return {
    type: jsPsychPipe,
    action: "save",
    experiment_id: CONFIG.DATAPIPE_DATA_ID,
    filename,
    data_string: () => jsPsych.data.get().csv(),
    wait_message: "<p>資料儲存中，請勿關閉頁面…</p>",
  };
}

// 防止同一裝置重複作答：完成紀錄存在瀏覽器 localStorage。
// 清除瀏覽資料、無痕模式或換裝置仍可能再做一次，分析時另以作答時間與 prior_incomplete_attempt 欄位檢查。
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 無法儲存時不影響作答 */ } },
};

function blockedPage(jsPsych, title) {
  return jsPsych.run([{ type: jsPsychHtmlButtonResponse, choices: [],
    stimulus: `<div class="page"><h1>${title}</h1><p>謝謝你的參與！為了讓資料準確，每個人只需要做一次，你可以關閉這個頁面。</p>${contactLine()}</div>` }]);
}

const demoBanner = () => CONFIG.DEMO
  ? '<p class="demo">展示版：不會蒐集或傳送任何作答資料，可以重複試做。</p>' : "";

const page = (html, button = "下一步") => ({
  type: jsPsychHtmlButtonResponse,
  stimulus: `<div class="page">${html}</div>`,
  choices: [button],
});

function deviceInfo() {
  return {
    screen_w: screen.width, screen_h: screen.height,
    mobile: /Mobi|Android|iPhone/i.test(navigator.userAgent),
  };
}
