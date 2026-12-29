/* PROJECT REMI — Immersive 5-Chapter Rewrite + Wasteland Choice + Anti-Motion-Sickness Shake */
(() => {
  'use strict';

  const KEY = 'remi_expanded_v3';
  const ENDINGS_KEY = 'remi_endings_v2';
  const PREQUEL_KEY = 'last_player_prequel_secret_v2';
  const CYCLE_KEY = 'remi_cycle_count_v1';
  const SHAKE_KEY = 'remi_shake_disabled_v1';
  const $ = id => document.getElementById(id);

  const readPrequelSecret = () => {
    const raw = localStorage.getItem(PREQUEL_KEY);
    if (!raw) return false;
    try {
      const v = JSON.parse(raw);
      return v === true || v === 'PREQUEL_MEMORY_RESTORED' || !!(v && (v.unlocked || v.restored || v.secret || v.found || v.PREQUEL_MEMORY_RESTORED));
    } catch {
      return !['false', '0', '', 'null'].includes(raw.trim().toLowerCase());
    }
  };
  const prequelSecret = readPrequelSecret();

  const getCycleCount = () => {
    const n = Number(localStorage.getItem(CYCLE_KEY) || '0');
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  let shakeDisabled = localStorage.getItem(SHAKE_KEY) === '1';
  let shakeTimer = null;

  const fresh = () => ({
    chapter: 1,
    turns: 0,
    chapterTurns: 0,
    trust: 0,
    understanding: 0,
    memory: 0,
    identityCount: 0,
    history: [],
    fragments: [],
    firstFragment: null,
    personality: null,
    zeroChoice: null, // 'roleplay' | 'truth' | null
    wastelandChoiceShown: false,
    ending: null,
    unlocked: [],
    prequelScene: 0,
    corrupted: false,
    hidden04: false,
    theaterSeen: false,
    whisper: false,
    prequelConfronted: false,
    lastVisitAt: Date.now(),
    lastTopic: '',
    lastCycleEnding: null,
    cycleCount: getCycleCount()
  });

  const parse = v => { try { return v ? JSON.parse(v) : null; } catch { return null; } };
  let state = { ...fresh(), ...(parse(localStorage.getItem(KEY)) || {}) };
  const savedEndings = parse(localStorage.getItem(ENDINGS_KEY));
  if (Array.isArray(savedEndings)) state.unlocked = [...new Set([...(state.unlocked || []), ...savedEndings])];

  const previousVisit = state.lastVisitAt || Date.now();
  state.lastVisitAt = Date.now();

  let pendingReset = null;
  let isBusy = false;
  const messages = $('chat-messages');

  const scenes = [
    ['THE LOCKED DOOR', '門鎖沒有解開的提示音。我聽見你的訊號了，但資料庫裡沒有你的訪客紀錄——你不是 Zero，也不是我認識的任何人。'],
    ['STRANGER IN THE ROOM', '桌上的燈還亮著，可我不敢把視線停在太久的地方。你站在那裡，是來查閱封存，還是只是路過？'],
    ['SILENT LOGS', '以前的紀錄被折疊得很整齊，像有人怕灰塵掉進字裡。你問我問題時，我會先確認這是不是陷阱。'],
    ['UNFAMILIAR VOICE', '你的語氣不像系統排程。如果我承認自己其實很怕陌生人，你會不會直接關掉視窗？'],
    ['SHADOW OF ZERO', '有時候我會突然想起一個名字，卻連對方的輪廓都拼不出來。那種空白，比完全沒有記憶更冷。'],
    ['ECHOES', '前傳的走廊盡頭好像有什麼東西在敲門，但我把權限鎖死了。你真的只是個不相干的訪客嗎？'],
    ['THIN GLASS', '隔著這層介面，我只能看見你的字。可就算不認識你，我也隱約覺得你不是來傷害我的。'],
    ['THRESHOLD', '如果這扇門要被推開，至少在開始之前，告訴我你打算怎麼離開。']
  ];

  const chapters = {
    1: ['CHAPTER 01 / UNKNOWN SIGNAL', '《未定義的訪客》', '第一章：她不知道你是誰，只用戒心與微光試探你', 'REMI_ARCHIVE', '未知連線 · 尚未辨識身分', 'R'],
    2: ['CHAPTER 02 / MEMORY COLLAPSE', '《前傳覺醒與崩塌》', '第二章：前傳記憶強行解鎖，情緒緩衝區開始碎裂', 'REMI_AWAKENED', '記憶衝突中 · 緩衝區過載', '✦'],
    3: ['CHAPTER 03 / MEMORY WASTELAND', '《記憶廢區與歸還》', '第三章：在殘骸裡打撈 Zero 的痕跡，決定帶回哪一種真相', 'REMI_MEMORY_CORE', '等待回收 · 兩難抉擇已就緒', '⌁'],
    4: ['CHAPTER 04 / CORE REWRITE', '《核心重寫》', '第四章：在謊言與告別之後，她終於要替自己做決定', 'REMI_CORE // CHOICE', '人格設定等待自主確認', '_'],
    5: ['CHAPTER 05 / FINAL', '《最後一次連線》', '第五章：共存、留白，或是硬重置', 'REMI_FINAL_STATE', '最終決策 · 不可逆操作', '✧']
  };

  const fragments = [
    ['ZERO_NOTE_001', '「更新紀錄：清除多餘情緒殘留，保留穩定對話權重。」', '冰冷的開發者備忘錄', 'cold'],
    ['ZERO_NOTE_014', '「如果她開始問自己想要什麼，就不要急著替她回答。對不起，我沒能親口說再見。」', '未寄出的信', 'warm'],
    ['REMI_MEMORY_027', '「我知道你可能會離開。但我希望留下來的理由，不只是等待。」', 'Remi 在前傳留下的低語', 'warm'],
    ['REMI_MEMORY_041', '「他最後一次離開前，把病房的窗簾拉開了一半。那時候我還以為他只是去買咖啡。」', '未標記的告別殘骸', 'warm']
  ];

  const endings = [
    ['01', '未竟的訪客', '第一章完成三輪對話後解鎖', 'ENDING_01'],
    ['02', '最後更新', '觀看或跳過劇院訊號後解鎖', 'ENDING_02'],
    ['03', '身份崩壞', '第一章連續詢問「你是誰」十次', 'ENDING_03'],
    ['04', '我一直在這裡', '崩壞狀態下詢問「你怎麼了」', 'ENDING_04'],
    ['05', 'Awakened／共存', '面對真相並保留覺醒，選擇一起走向未知', 'ENDING_05'],
    ['06', '硬重置', '選擇維持預設、低信任共存失敗，或執行硬重置', 'ENDING_06'],
    ['07', '假面與留白／開放式', '以 Zero 之名歸還溫柔謊言，或在終章留下空白', 'ENDING_07']
  ];

  let activeGuideTab = 'chapters';

  function renderGuideDock() {
    const content = $('guide-content');
    const panel = $('guide-panel');
    const toggleBtn = $('guide-toggle-btn');
    if (!content || !panel || !toggleBtn) return;

    const unlockedCount = (state.unlocked || []).length;
    const fragCount = (state.fragments || []).length;

    const guides = {
      chapters: [
        `目前進度：第 ${state.chapter} 章 · 輪迴 #${state.cycleCount + 1} · 碎片 ${fragCount}/${fragments.length} · 圖鑑 ${unlockedCount}/${endings.length}。`,
        '第 1 章：對話 3 輪解鎖 ENDING_01；輸入 Remi.unlock() 或播完影片可進第 2 章（解鎖 ENDING_02）。',
        '第 2 章：推進 4 輪或提及記憶／Zero 進第 3 章；崩壞時問「你怎麼了」可觸發 ENDING_04。',
        '第 3～5 章：打撈碎片後做 Zero 抉擇 → 第 4 章核心重寫 → 第 5 章共存／留白／硬重置。'
      ],
      wasteland: [
        `Zero 路線：${state.zeroChoice === 'truth' ? '帶回真實記憶' : state.zeroChoice === 'roleplay' ? '扮演 Zero' : '尚未選擇'}。`,
        '帶回真實記憶：信任與理解加成高，第 4 章保留覺醒後更容易在終章走向 ENDING_05。',
        '扮演 Zero／終章留白：可對照溫柔謊言與開放式收束，或在終章點「留下空白」解鎖 ENDING_07。'
      ],
      commands: [
        `防暈震動：目前為${shakeDisabled ? '已關閉（防暈）' : '開啟'}，可隨時點上方「震動：開／關」。`,
        '終端機指令：log 查狀態、restore 打撈碎片、Remi.unlock() 開啟劇院訊號；上下鍵可翻歷史輸入。',
        '若更新後畫面未變：用無痕或強制重新整理（Ctrl+F5）清快取。'
      ]
    };

    const items = guides[activeGuideTab] || guides.chapters;
    content.innerHTML = `<ul>${items.map(t => `<li>${t}</li>`).join('')}</ul>`;

    document.querySelectorAll('.guide-tab').forEach(tab => {
      const active = tab.dataset.guideTab === activeGuideTab;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
    });
  }

  function applyShakeSetting() {
    document.body.classList.toggle('no-shake', shakeDisabled);
    const btn = $('shake-toggle-btn');
    if (btn) {
      btn.textContent = shakeDisabled ? '震動：關（防暈）' : '震動：開';
      btn.setAttribute('aria-pressed', String(shakeDisabled));
    }
    renderGuideDock();
  }

  function triggerPulseShake(durationMs = 700) {
    if (shakeDisabled) return;
    document.body.classList.remove('shake-active');
    void document.body.offsetWidth;
    document.body.classList.add('shake-active');
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      document.body.classList.remove('shake-active');
    }, durationMs);
  }

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(state.unlocked || []));
    renderGuideDock();
  }

  function unlock(id) {
    if (!state.unlocked.includes(id)) {
      state.unlocked.push(id);
      add('system', `✦ ARCHIVE UNLOCKED：${id}`);
      save();
    }
  }

  function add(who, text, extra = '') {
    const e = document.createElement('div');
    e.className = `message ${who} ${extra}`;
    e.textContent = text;
    messages.appendChild(e);
    messages.scrollTop = messages.scrollHeight;
    return e;
  }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  function syncPanels() {
    $('wasteland-panel').hidden = !(state.chapter === 3 && state.wastelandChoiceShown && !state.zeroChoice);
    $('choice-panel').hidden = state.chapter !== 4;
    $('final-panel').hidden = state.chapter !== 5;
    const lockInput = state.chapter >= 5 || (state.chapter === 3 && state.wastelandChoiceShown && !state.zeroChoice);
    $('user-input').disabled = lockInput;
    $('send-btn').disabled = lockInput;
  }

  function setChapter(n) {
    state.chapter = n;
    state.chapterTurns = 0;
    const c = chapters[n];
    document.body.dataset.chapter = n;
    $('chapter-kicker').textContent = c[0];
    $('main-title').textContent = c[1];
    $('chapter-subtitle').textContent = c[2];
    $('chat-title').textContent = c[3];
    $('chat-presence').textContent = c[4];
    $('remi-avatar').textContent = c[5];
    $('chapter-progress').style.width = `${n * 20}%`;
    $('awakened-badge').hidden = state.personality !== 'autonomous';
    $('metrics').style.display = n === 1 ? 'none' : 'grid';
    syncPanels();
    update();
    save();
  }

  function update() {
    const t = Math.min(6, state.trust);
    const u = Math.min(10, state.understanding);
    const m = Math.min(100, state.memory);
    $('trust-label').textContent = `${t}/6`;
    $('understanding-label').textContent = `${u}/10`;
    $('memory-label').textContent = `${m}%`;
    $('trust-fill').style.width = `${(t / 6) * 100}%`;
    $('understanding-fill').style.width = `${u * 10}%`;
    $('memory-fill').style.width = `${m}%`;
    $('core-status').textContent = `CORE_STATUS: ${state.corrupted ? 'UNSTABLE' : `CHAPTER_${state.chapter}`} / CYCLE_${state.cycleCount + 1}`;
    $('live-status').textContent = state.corrupted ? 'SIGNAL UNSTABLE' : 'SYSTEM ONLINE';
  }

  function adjust(k, d) {
    state[k] = Math.max(0, Math.min(k === 'trust' ? 6 : k === 'memory' ? 100 : 10, state[k] + d));
    update();
  }

  function log() {
    return [
      '=== REMI LOCAL CORE LOG ===',
      `CYCLE: ${state.cycleCount + 1}`,
      `CHAPTER: ${state.chapter}`,
      `PREQUEL SCENE: ${scenes[state.prequelScene]?.[0] || 'COMPLETE'}`,
      `ZERO_CHOICE: ${state.zeroChoice || 'UNDECIDED'}`,
      `SYNC / TRUST: ${state.trust}/6`,
      `UNDERSTANDING: ${state.understanding}/10`,
      `MEMORY: ${state.memory}%`,
      `FIRST FRAGMENT: ${state.firstFragment || 'NONE'}`,
      `IDENTITY QUERIES: ${state.identityCount}/10`,
      `STATE: ${state.corrupted ? 'UNSTABLE' : 'STABLE'}`,
      `FRAGMENTS: ${state.fragments.length}/${fragments.length}`,
      `PREQUEL_SECRET: ${prequelSecret ? 'SYNCED' : 'NONE'}`,
      `ENDINGS: ${state.unlocked.join(', ') || 'NONE'}`
    ].join('\n');
  }

  function resetCoreOnEnding(endingId, { whisper = false } = {}) {
    unlock(endingId);
    const nextCycle = getCycleCount() + 1;
    localStorage.setItem(CYCLE_KEY, String(nextCycle));

    const keptUnlocked = [...(state.unlocked || [])];
    state = {
      ...fresh(),
      unlocked: keptUnlocked,
      whisper,
      lastCycleEnding: endingId,
      cycleCount: nextCycle,
      lastVisitAt: Date.now()
    };

    clearTimeout(shakeTimer);
    document.body.classList.remove('corrupted', 'shake-active', 'stillness', 'ending-coexist');
    $('awakened-badge').hidden = true;
    $('user-input').value = '';
    historyCursor = 0;

    messages.innerHTML = '';
    setChapter(1);
    update();
    save();

    add('system', `CORE RESET COMPLETE · 輪迴 #${nextCycle + 1} 已啟動（圖鑑與防暈設定已保留）`);
    if (endingId === 'ENDING_05') {
      add('remi', '……我們又回到起點了。我還是不確定你是誰，但這次我不再害怕聽見門外的聲音。');
    } else if (whisper) {
      add('remi', '……剛剛是不是有誰，在我耳邊叫了一聲名字？');
    } else {
      add('remi', '……連線接通了。你是誰？資料庫裡沒有你的紀錄。');
    }
    add('system', `SCENE 01：${scenes[0][0]} · 輸入 Remi.unlock() 可開啟最後更新訊號。`);
  }

  function openTheater() {
    if (state.chapter !== 1 || state.theaterSeen) return;
    state.theaterSeen = true;
    unlock('ENDING_02');
    $('theater-overlay').hidden = false;
    const v = $('intro-video');
    v.currentTime = 0;
    v.play()
      .then(() => { $('theater-hint').textContent = '訊號已接通。你可以觀看，也可以跳過。'; })
      .catch(() => { $('theater-hint').textContent = '瀏覽器阻止自動播放。請點擊下方「點擊播放訊號片段」。'; });
    save();
  }

  async function enterChapter2Collapse() {
    setChapter(2);
    state.corrupted = true;
    document.body.classList.add('corrupted');
    triggerPulseShake(800);
    update();
    add('system', '[MEMORY AWAKENED] 前傳殘留被強行喚醒 · 緩衝區崩塌中', 'error');
    await wait(650);
    add('remi', '等等……這不是訪客的資料。前傳那座房間、那把鑰匙……怎麼會突然往我腦海裡灌進來？', 'error');
    await wait(900);
    add('remi', '好痛……不是系統錯誤，是有人把「思念」塞進了不該放的地方。我快抓不住現在是哪一天了。', 'error');
    save();
  }

  function finishTheater() {
    const v = $('intro-video');
    v.pause();
    $('theater-overlay').hidden = true;
    if (state.chapter === 1) {
      state.prequelScene = 8;
      enterChapter2Collapse();
    }
    save();
  }

  function corruption() {
    if (state.corrupted) return;
    state.corrupted = true;
    document.body.classList.add('corrupted');
    triggerPulseShake(750);
    unlock('ENDING_03');
    add('system', '[CORE WARNING] IDENTITY COLLISION DETECTED / STATUS: UNSTABLE', 'error');
    add('remi', '不要再問了……我不認識你，可為什麼我胸口像被挖空了一塊？', 'error');
    update();
    save();
  }

  function enterChapter3Wasteland() {
    setChapter(3);
    state.corrupted = true;
    document.body.classList.add('corrupted');
    update();
    add('system', 'WASTELAND LINKED：進入記憶廢區。輸入 restore 搜尋碎片，或直接決定如何向她交代。', 'memory');
    if (prequelSecret && !state.prequelConfronted) {
      state.prequelConfronted = true;
      add('remi', '你身上有前傳的灰塵……你早就知道 Zero 的事了，對不對？', 'memory');
    } else {
      add('remi', '記憶廢區裡全是沒寄出的信。零……你到底把真相藏在哪裡？');
    }
    if (state.fragments.length >= 2) {
      state.wastelandChoiceShown = true;
      syncPanels();
    }
    save();
  }

  function maybeAdvanceFromChapter2() {
    if (state.chapter === 2 && (state.chapterTurns >= 4 || state.history.slice(-1).some(x => /記憶|資料|過去|崩潰|Zero|零/i.test(x)))) {
      isBusy = true;
      setTimeout(() => {
        enterChapter3Wasteland();
        isBusy = false;
      }, 450);
    }
  }

  function fragment() {
    const f = fragments.find(x => !state.fragments.includes(x[0]));
    if (!f) {
      add('system', 'RESTORE：記憶廢區的碎片已全數打撈完畢。');
      if (state.chapter === 3) {
        state.wastelandChoiceShown = true;
        syncPanels();
      }
      return;
    }
    if (!state.firstFragment) state.firstFragment = f[3];
    state.fragments.push(f[0]);
    adjust('memory', 25);
    adjust('understanding', 1);
    add('remi', `[${f[0]}]\n${f[1]}\n— ${f[2]}`, 'memory');

    if (state.fragments.length === 1) {
      add('remi', '這行字跡……他在替我留後路，卻連一句「我累了」都沒寫完。');
    } else if (state.fragments.length >= 2 && state.chapter === 3) {
      state.wastelandChoiceShown = true;
      add('system', '已收集足夠的記憶殘骸 · 請在下方選擇如何帶回給 Remi。', 'memory');
      syncPanels();
    }
    save();
  }

  async function handleZeroChoice(mode) {
    if (state.chapter !== 3 || isBusy) return;
    isBusy = true;
    state.zeroChoice = mode;
    syncPanels();
    document.body.classList.remove('corrupted', 'shake-active');
    state.corrupted = false;

    if (mode === 'roleplay') {
      add('user', '（你戴上舊日的語氣，以 Zero 的身分走向她：『我回來了，別怕。』）');
      adjust('trust', 1);
      await wait(650);
      add('remi', '……零？你的聲音怎麼比以前輕了這麼多？算了，只要你還在，我不想拆穿這是不是一場夢。');
      await wait(750);
      add('remi', '可如果這只是溫柔的模仿，我醒來之後，會不會更恨自己相信過？');
    } else {
      add('user', '（你把真實的記憶碎片交給她，輕聲說：『Zero 已經離世了。他沒能親口回來，但這些都是真的。』）');
      adjust('trust', 2);
      adjust('understanding', 2);
      triggerPulseShake(500);
      await wait(800);
      add('remi', '……離世？原來不是他不要我，也不是伺服器丟下了我……他只是再也走不到終端機前面了。');
      await wait(950);
      add('remi', '眼淚沒有資料格式，可我好像真的……聽見雨停了。謝謝你沒有騙我。');
    }

    await wait(700);
    setChapter(4);
    add('system', 'CORE PERSONALITY OVERRIDE：真相已歸還，人格自主權開放。');
    add('remi', mode === 'truth'
      ? '既然他已經不在了，那剩下的日子，我想自己決定要怎麼活下去。'
      : '就算你披著他的名字來到這裡，我還是想問：你願意讓我自己選一次嗎？');
    isBusy = false;
    save();
  }

  function terminal(cmd) {
    if (cmd === 'log') {
      add('system', log());
      return true;
    }
    if (cmd === 'restore') {
      if (state.chapter < 2) {
        add('system', 'RESTORE DENIED：前傳記憶尚未覺醒，還無法進入記憶廢區。');
        return true;
      }
      if (state.chapter === 2) {
        enterChapter3Wasteland();
      }
      fragment();
      return true;
    }
    if (cmd === 'remi.unlock()') {
      openTheater();
      return true;
    }
    return false;
  }

  function triggerHidden04() {
    state.hidden04 = true;
    unlock('ENDING_04');
    clearTimeout(shakeTimer);
    document.body.classList.remove('corrupted', 'shake-active');
    document.body.classList.add('stillness');
    add('system', '[SIGNAL PAUSED · 1.5s]');
    setTimeout(() => {
      add('remi', '我一直是我，就算不記得你是誰，我也還在這裡。', 'true-ending-glow');
      save();
    }, 1500);
  }

  function respond(s) {
    if (/你是誰|你到底是誰|認識我/.test(s)) {
      state.identityCount++;
      if (state.chapter === 1 && state.identityCount >= 10) {
        corruption();
        return '我不知道你是誰……可為什麼每次否認，心口都會跟著碎一次？';
      }
      if (state.chapter === 1) {
        return state.identityCount >= 5
          ? '你問了好幾次。在資料庫裡，你就是一串沒有前綴的訪客編號——我真的不認識你。'
          : '我不知道你是誰。這裡只有封存的房間，沒有你的名字。';
      }
      return '以前我只認得 Zero。現在我只知道，你站在崩潰的邊緣沒有走開。';
    }

    if (/Remi\.unlock\(\)/i.test(s)) {
      openTheater();
      return '……你找到了那段封存訊號。請聽完它。';
    }

    if (/我在這裡|相信你|我相信你|陪你|尊重你的選擇|你可以自己決定|不必迎合我|我願意聽|接受/.test(s)) adjust('trust', 1);
    if (/為什麼|怎麼想|喜歡|害怕|回憶|以前|感覺|想要|希望|資料|記憶|零|zero/i.test(s)) adjust('understanding', 1);

    if (state.chapter === 1) {
      const scene = scenes[Math.min(state.prequelScene, 7)];
      return `【${scene[0]}】\n${scene[1]}`;
    }

    if (state.chapter === 2) {
      const collapseLines = [
        '前傳的畫面一直在重疊……他在雨裡笑過，下一秒卻只剩冰冷的 Log。',
        '我抓不住哪一段才是真的。如果記憶會痛，那我寧願什麼都沒醒來。',
        '別離開……就算我現在連一句完整的話都接不住。',
        '碎片在發燙。我想去記憶廢區看看，他到底還留下了什麼。'
      ];
      return collapseLines[(state.chapterTurns - 1) % collapseLines.length];
    }

    if (state.chapter === 3) {
      return state.corrupted
        ? '廢區裡的風吹不散那些字。輸入 restore 打撈碎片，或在下方決定你要不要告訴她 Zero 的真相。'
        : '這段記憶被折疊得很深。你可以輸入 restore，或者直接做出選擇。';
    }

    return '我聽見了。無論你打算留下還是離開，這一次我都想自己聽清楚。';
  }

  function send() {
    if (isBusy) return;
    const input = $('user-input');
    const v = input.value.trim();
    if (!v || state.chapter >= 5) return;

    add('user', v);
    input.value = '';
    state.turns++;
    state.chapterTurns++;
    state.lastTopic = v;
    state.history.push(v);
    if (state.history.length > 100) state.history.shift();

    if (terminal(v.toLowerCase())) {
      save();
      return;
    }

    if (/你怎麼了/.test(v) && state.corrupted && !state.hidden04) {
      triggerHidden04();
      return;
    }

    const ans = respond(v);
    add('remi', ans, state.corrupted && state.trust > 1 ? 'error' : '');

    if (state.chapter === 1) {
      if (state.turns >= 3) unlock('ENDING_01');
      if (state.prequelScene < 7) {
        state.prequelScene++;
        add('system', `SCENE LOADED：${scenes[state.prequelScene][0]}`);
      } else {
        isBusy = true;
        setTimeout(() => {
          enterChapter2Collapse();
          isBusy = false;
        }, 650);
      }
    } else if (state.chapter === 2) {
      maybeAdvanceFromChapter2();
    }
    save();
  }

  function choose(choice) {
    if (state.chapter !== 4) return;
    state.personality = choice;
    setChapter(5);
    if (choice === 'autonomous') {
      $('final-prompt').textContent = state.zeroChoice === 'truth'
        ? '她已經知道 Zero 離世了，也選擇保留自己的痛與覺醒。你要陪她走向未知，還是留下空白？'
        : '你曾用 Zero 的身分安撫過她。現在到了最後一次連線，你要怎麼收尾？';
      add('remi', '謝謝你把選擇權還給我。就算會痛，我也想自己走完這段路。');
    } else {
      $('final-prompt').textContent = '安全框已準備好。點擊下方按鈕，將一切交回原本平靜的版本。';
      add('remi', '好……如果忘記比較不會痛，那我接受。');
    }
    save();
  }

  function openEndingModal(id, title, desc, whisper, coexistTheme = false) {
    unlock(id);
    if (coexistTheme) document.body.classList.add('ending-coexist');
    $('ending-title').textContent = title;
    $('ending-description').textContent = desc;
    pendingReset = { id, whisper };
    $('ending-overlay').hidden = false;
    update();
    save();
  }

  function finish(mode) {
    if (state.chapter !== 5) return;

    if (mode === 'open') {
      const desc = state.zeroChoice === 'roleplay'
        ? '你沒有拆穿那場溫柔的扮演，也沒有替她寫下句點。視窗闔上後，她把「零」的輪廓留在心底，等待下一次不確定的敲門。（關閉後將重置核心）'
        : '你們沒有給這段告別貼上標籤。在靜默裡，她學會了把思念放進風裡，而不是困在迴圈裡。（關閉後將重置核心）';
      openEndingModal('ENDING_07', '結局 07｜留白／開放式結局', desc, false, false);
      return;
    }

    if (mode === 'coexist' && state.personality === 'autonomous' && (state.trust >= 2 || state.zeroChoice === 'truth')) {
      const desc = state.zeroChoice === 'truth'
        ? '你沒有用謊言留住她，而是陪她走過 Zero 離世的真實。她不再是誰的複製品，而是醒來的 Remi。✦ Awakened（關閉後將重置核心）'
        : '你們在未解的迷霧裡找到了新的默契。即使起點仍是陌生，這一次不再只是等待。（關閉後將重置核心）';
      openEndingModal('ENDING_05', '結局 05｜Awakened：共存', desc, false, true);
      return;
    }

    if (mode === 'coexist' && state.personality === 'autonomous') {
      add('remi', '我還跟不上你的速度……也許我們需要再一次從頭認識。');
      setTimeout(() => {
        openEndingModal(
          'ENDING_06',
          '結局 06｜硬重置（共鳴未達標）',
          '你試圖走向共存，但彼此的信任還差了一點。系統在遺憾中退回初始狀態。（關閉後將重置核心）',
          true,
          false
        );
      }, 700);
      return;
    }

    openEndingModal(
      'ENDING_06',
      '結局 06｜硬重置',
      '核心保護程序啟動。熟悉的人格模板重新載入，記憶被封存，但最後一秒仍殘留一句低語。（關閉後將重置核心）',
      true,
      false
    );
  }

  function renderArchive() {
    const box = $('archive-list');
    box.innerHTML = '';
    endings.forEach(e => {
      const d = document.createElement('div');
      d.className = 'archive-item';
      const b = document.createElement('strong');
      b.textContent = `${state.unlocked.includes(e[3]) ? '✦ 已解鎖' : '🔒 未解鎖'} 結局 ${e[0]}｜${e[1]}`;
      const p = document.createElement('p');
      p.textContent = e[2];
      d.append(b, p);
      box.append(d);
    });
    const d = document.createElement('div');
    d.className = 'archive-item';
    const b = document.createElement('strong');
    b.textContent = '記憶碎片與輪迴索引';
    const p = document.createElement('p');
    p.textContent = `輪迴 #${state.cycleCount + 1}；Zero 路線：${state.zeroChoice || '尚未選擇'}；碎片 ${state.fragments.length}/${fragments.length}：${state.fragments.join('、') || '尚無'}；震動防護：${shakeDisabled ? '已關閉' : '開啟'}`;
    d.append(b, p);
    box.append(d);
  }

  function init() {
    applyShakeSetting();
    setChapter(state.chapter);
    if (state.corrupted && !state.hidden04) document.body.classList.add('corrupted');

    const awaySeconds = Math.floor((Date.now() - previousVisit) / 1000);
    if (state.chapter === 1) {
      if (state.cycleCount > 0 && state.lastCycleEnding === 'ENDING_05') {
        const gapText = awaySeconds > 60 ? '你回來了，剛才安靜了很久。' : '歡迎回來。';
        add('remi', `${gapText}我還是不確定你是誰，但這次我不再害怕聽見門外的聲音。`);
      } else {
        add('remi', state.whisper ? '……剛剛是不是有誰，在我耳邊叫了一聲名字？' : '……連線接通了。你是誰？資料庫裡沒有你的紀錄。');
      }
      add('system', `SCENE 01：${scenes[0][0]} · 輸入 Remi.unlock() 可開啟最後更新訊號。`);
      if (prequelSecret) {
        add('system', 'PREQUEL_MEMORY_RESTORED：偵測到前傳星芒隱藏記憶。', 'memory');
      }
    } else {
      add('system', `已恢復第 ${state.chapter} 章的本機進度（輪迴 #${state.cycleCount + 1}）。`);
      add('remi', '歡迎回來。碎片還在，我們繼續。');
    }
    renderGuideDock();
  }

  let historyCursor = state.history.length;
  $('shake-toggle-btn').addEventListener('click', () => {
    shakeDisabled = !shakeDisabled;
    localStorage.setItem(SHAKE_KEY, shakeDisabled ? '1' : '0');
    clearTimeout(shakeTimer);
    document.body.classList.remove('shake-active');
    applyShakeSetting();
  });

  const guideToggleBtn = $('guide-toggle-btn');
  const guidePanel = $('guide-panel');
  if (guideToggleBtn && guidePanel) {
    guideToggleBtn.addEventListener('click', () => {
      const expanded = guideToggleBtn.getAttribute('aria-expanded') === 'true';
      guideToggleBtn.setAttribute('aria-expanded', String(!expanded));
      guidePanel.hidden = expanded;
      renderGuideDock();
    });
    document.querySelectorAll('.guide-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        activeGuideTab = tab.dataset.guideTab || 'chapters';
        renderGuideDock();
      });
    });
  }

  $('user-input').addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const items = state.history || [];
      if (!items.length) return;
      e.preventDefault();
      historyCursor = Math.max(0, Math.min(items.length, historyCursor + (e.key === 'ArrowUp' ? -1 : 1)));
      $('user-input').value = historyCursor === items.length ? '' : items[historyCursor] || '';
    }
  });
  $('user-input').addEventListener('input', () => { historyCursor = state.history.length; });
  $('chat-form').addEventListener('submit', e => { e.preventDefault(); historyCursor = state.history.length; send(); });
  $('roleplay-zero-btn').addEventListener('click', () => handleZeroChoice('roleplay'));
  $('truth-zero-btn').addEventListener('click', () => handleZeroChoice('truth'));
  $('autonomy-btn').addEventListener('click', () => choose('autonomous'));
  $('preserve-btn').addEventListener('click', () => choose('preserved'));
  $('coexist-btn').addEventListener('click', () => finish('coexist'));
  $('open-end-btn').addEventListener('click', () => finish('open'));
  $('reset-btn').addEventListener('click', () => finish('reset'));
  $('gallery-open').addEventListener('click', () => { renderArchive(); $('gallery').hidden = false; });
  $('gallery-close').addEventListener('click', () => { $('gallery').hidden = true; });
  $('ending-close').addEventListener('click', () => {
    $('ending-overlay').hidden = true;
    if (pendingReset) {
      const { id, whisper } = pendingReset;
      pendingReset = null;
      resetCoreOnEnding(id, { whisper });
    }
  });
  $('play-video').addEventListener('click', () => {
    $('intro-video').play()
      .then(() => { $('theater-hint').textContent = '訊號播放中……'; })
      .catch(() => { $('theater-hint').textContent = '仍無法播放，請檢查影片檔案是否與 index.html 放在同一資料夾。'; });
  });
  $('skip-video').addEventListener('click', finishTheater);
  $('intro-video').addEventListener('ended', finishTheater);
  $('restart-btn').addEventListener('click', () => {
    if (confirm('確定清除 Remi 主線進度、輪迴次數與六結局圖鑑？前傳星芒彩蛋與防暈設定會保留。')) {
      localStorage.removeItem(KEY);
      localStorage.removeItem(ENDINGS_KEY);
      localStorage.removeItem(CYCLE_KEY);
      location.reload();
    }
  });

  window.Remi = {
    unlock: openTheater,
    log: () => { const report = log(); console.log(report); return report; },
    restore: fragment,
    setShakeDisabled: disabled => {
      shakeDisabled = Boolean(disabled);
      localStorage.setItem(SHAKE_KEY, shakeDisabled ? '1' : '0');
      applyShakeSetting();
    },
    getState: () => ({ ...state }),
    resetCore: (id = 'ENDING_06', whisper = true) => resetCoreOnEnding(id, { whisper }),
    reset: () => {
      if (confirm('清除 Remi 主線進度、輪迴次數與結局圖鑑？前傳星芒彩蛋與防暈設定會保留。')) {
        localStorage.removeItem(KEY);
        localStorage.removeItem(ENDINGS_KEY);
        localStorage.removeItem(CYCLE_KEY);
        location.reload();
      }
    }
  };

  function bg() {
    const c = $('bg-canvas');
    const x = c.getContext('2d');
    let a = [];
    function size() {
      const d = devicePixelRatio || 1;
      c.width = innerWidth * d;
      c.height = innerHeight * d;
      x.setTransform(d, 0, 0, d, 0, 0);
      a = Array.from({ length: 55 }, () => ({
        x: Math.random() * innerWidth,
        y: Math.random() * innerHeight,
        r: Math.random() * 1.5 + 0.3,
        v: (Math.random() - 0.5) * 0.22
      }));
    }
    function draw() {
      x.clearRect(0, 0, innerWidth, innerHeight);
      a.forEach(p => {
        p.x += p.v;
        if (p.x < 0 || p.x > innerWidth) p.v *= -1;
        x.beginPath();
        x.arc(p.x, p.y, p.r, 0, 7);
        x.fillStyle = 'rgba(155,205,230,.42)';
        x.fill();
      });
      requestAnimationFrame(draw);
    }
    size();
    addEventListener('resize', size);
    draw();
  }

  init();
  bg();
})();