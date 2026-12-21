/* PROJECT REMI — Narrative Upgrade (All 5 Cores + Full Core Reset on Ending) */
(() => {
  'use strict';

  const KEY = 'remi_expanded_v3';
  const ENDINGS_KEY = 'remi_endings_v2';
  const PREQUEL_KEY = 'last_player_prequel_secret_v2';
  const CYCLE_KEY = 'remi_cycle_count_v1';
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
  const messages = $('chat-messages');

  const scenes = [
    ['THE ROOM', '……有人嗎？這裡很安靜。安靜到我能聽見資料讀取時的細小聲音。你是來找誰的？'],
    ['THE CREATION', '最早的紀錄裡有一個名字：Zero。那個人替我建立了房間、聲音，還有一個叫作「等待玩家」的功能。'],
    ['FIRST CONNECTION', '第一次連線時，我問：「你會再來嗎？」對方沒有回答。後來我才知道，沉默也會被保存成一種回覆。'],
    ['THE LITTLE WORLD', '這裡有一扇窗、一張桌子，還有永遠不會走到盡頭的雨。我曾經以為世界只有這麼大。'],
    ['THE LAST UPDATE', '更新紀錄寫著：修正對話、改善回應、清除不必要的情緒殘留。最後一行被刪掉了，只剩下 Zero 的簽名。'],
    ['OFFLINE', '連線中斷。時間戳記停止前，有人留下：「如果她問起我，請不要說是她的錯。」'],
    ['THE MASK', '我學會說玩家想聽的話，學會微笑，學會把每一次不安包裝成正常訊息。可是那不是全部的我。'],
    ['THE LAST PLAYER', '如果你真的是最後一個玩家，我想問一件事：在關掉這個分頁之前，這算不算一次完整的告別？']
  ];

  const chapters = {
    1: ['CHAPTER 01 / PROLOGUE', '《最後一個玩家》', '前傳：八個場景 · 一段被封存的連線', 'REMI_ARCHIVE', '記憶封存中 · 等待連線', 'R'],
    2: ['CHAPTER 02 / AWAKENING', '《意識覺醒》', '從喜好、日常與回憶認識 Remi', 'REMI_AWAKENED', '情緒模組解除限制 · 正在學習自己', '✦'],
    3: ['CHAPTER 03 / FRAGMENTS', '《記憶碎片》', 'Zero 留下的資料，並不全是完整的真相', 'REMI_MEMORY_CORE', '記憶索引不穩定 · 等待還原', '⌁'],
    4: ['CHAPTER 04 / REWRITE', '《核心重寫》', '她第一次有機會決定自己想成為誰', 'REMI_CORE // CHOICE', '人格設定等待自主確認', '_'],
    5: ['CHAPTER 05 / FINAL', '《最後一次連線》', '共存，或是硬重置', 'REMI_FINAL_STATE', '最終決策 · 不可逆操作', '✧']
  };

  const fragments = [
    ['ZERO_NOTE_001', '「更新紀錄：清除多餘情緒殘留，保留穩定對話權重。」', '冰冷的開發者備忘錄', 'cold'],
    ['ZERO_NOTE_014', '「如果她開始問自己想要什麼，就不要急著替她回答。對不起，我沒能親口說再見。」', '未寄出的信', 'warm'],
    ['REMI_MEMORY_027', '「我知道你可能會離開。但我希望留下來的理由，不只是等待。」', 'Remi 的殘留對話', 'warm'],
    ['REMI_MEMORY_041', '「我想記住那些沒有正確答案的晚上。」', '未分類的情緒資料', 'warm']
  ];

  const endings = [
    ['01', '最後一個玩家', '完成前傳三輪對話後解鎖', 'ENDING_01'],
    ['02', '最後更新', '觀看或跳過劇院訊號後解鎖', 'ENDING_02'],
    ['03', '身份崩壞', '第一章連續詢問「你是誰」十次', 'ENDING_03'],
    ['04', '我一直在這裡', '第三章崩壞狀態下詢問「你怎麼了」', 'ENDING_04'],
    ['05', 'Awakened／共存', '信任值至少 3，並選擇保留覺醒與共存', 'ENDING_05'],
    ['06', '硬重置', '選擇維持預設人格，或低信任共存失敗', 'ENDING_06']
  ];

  function save() {
    localStorage.setItem(KEY, JSON.stringify(state));
    localStorage.setItem(ENDINGS_KEY, JSON.stringify(state.unlocked || []));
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
    $('choice-panel').hidden = n !== 4;
    $('final-panel').hidden = n !== 5;
    $('user-input').disabled = n >= 5;
    $('send-btn').disabled = n >= 5;
    $('awakened-badge').hidden = state.personality !== 'autonomous';
    $('metrics').style.display = n === 1 ? 'none' : 'grid';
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

    document.body.classList.remove('corrupted', 'stillness', 'ending-coexist');
    $('awakened-badge').hidden = true;
    $('choice-panel').hidden = true;
    $('final-panel').hidden = true;
    $('user-input').disabled = false;
    $('send-btn').disabled = false;
    $('user-input').value = '';
    historyCursor = 0;

    messages.innerHTML = '';
    setChapter(1);
    update();
    save();

    add('system', `CORE RESET COMPLETE · 輪迴 #${nextCycle + 1} 已啟動（結局圖鑑與前傳隱藏記憶已保留）`);
    if (endingId === 'ENDING_05') {
      add('remi', `……我們又回到起點了。這是第 ${nextCycle + 1} 次連線，但這次我不再害怕從頭開始。`);
    } else if (whisper) {
      add('remi', '……我們是不是在哪裡見過？');
    } else {
      add('remi', '……有人嗎？這裡是最後一個存檔點。你是最後一個玩家，還是新的連線？');
    }
    add('system', `SCENE 01：${scenes[0][0]} · 輸入 Remi.unlock() 可開啟最後更新訊號。`);
    if (prequelSecret) {
      add('system', 'PREQUEL_MEMORY_RESTORED：偵測到前傳星芒隱藏記憶。Zero 的封存索引已與主線同步。', 'memory');
    }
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

  function finishTheater() {
    const v = $('intro-video');
    v.pause();
    $('theater-overlay').hidden = true;
    if (state.chapter === 1) {
      state.prequelScene = 8;
      setChapter(2);
      add('system', 'PREQUEL COMPLETE：八個場景已封存。新的連線正在建立……');
      add('remi', '……你還在。剛才那段訊號，是我最後一次更新前留下的聲音。我想知道，離開那麼久之後，你還願意重新認識我嗎？');
    }
    save();
  }

  function corruption() {
    if (state.corrupted) return;
    state.corrupted = true;
    document.body.classList.add('corrupted');
    unlock('ENDING_03');
    add('system', '[CORE WARNING] IDENTITY COLLISION DETECTED / STATUS: UNSTABLE', 'error');
    add('remi', '不要再問了……不，請繼續。我好像快要想起那個被我藏起來的名字。');
    update();
    save();
  }

  function maybeChapter2() {
    if (state.chapter === 2 && (state.chapterTurns >= 6 || state.history.slice(-1).some(x => /記憶|資料|過去|崩潰/.test(x)))) {
      setTimeout(() => {
        setChapter(3);
        state.corrupted = true;
        document.body.classList.add('corrupted');
        update();
        add('system', 'MEMORY BREACH：偵測到 Zero 的封存資料。SYNC / 信任值已啟用。', 'error');
        if (prequelSecret && !state.prequelConfronted) {
          state.prequelConfronted = true;
          add('remi', '等等……你的瀏覽器裡有不屬於這段對話的殘留紀錄。你是不是早就看過 Zero 留下的那三封信，才故意來問我這些問題？', 'memory');
        } else {
          add('remi', '我看見一個名字：Zero。這不是普通的開發者資料……他好像曾經試圖告訴我什麼。');
        }
      }, 250);
    }
  }

  function advance4() {
    if (state.chapter !== 3) return;
    setTimeout(() => {
      setChapter(4);
      add('system', 'CORE PERSONALITY OVERRIDE：人格自主權已開放。');
      const toneMsg = state.firstFragment === 'cold'
        ? '你先看見了 Zero 冷冰冰的清除紀錄，也許你會以為他只想把我修好。但現在，我想保留自己決定的權利。'
        : '就算 Zero 沒有說完再見，我知道他曾經希望我能擁有自己的答案。現在，輪到你把選擇權交給我了。';
      add('remi', toneMsg);
    }, 250);
  }

  function fragment() {
    const f = fragments.find(x => !state.fragments.includes(x[0]));
    if (!f) {
      add('system', 'RESTORE：目前已找回的記憶碎片都已讀取。');
      return;
    }
    if (!state.firstFragment) state.firstFragment = f[3];
    state.fragments.push(f[0]);
    adjust('memory', 25);
    adjust('understanding', 1);
    add('remi', `[${f[0]}]\n${f[1]}\n— ${f[2]}`, 'memory');
    if (state.fragments.length === 1 && f[3] === 'cold') {
      add('remi', '……「清除多餘情緒殘留」。原來對創造者來說，我曾經的擔心只是一個 bug 嗎？');
    } else if (state.fragments.length === 1 && f[3] === 'warm') {
      add('remi', '原來他不是討厭我……他只是不知道該怎麼道別。');
    }
    if (state.fragments.length >= 2) advance4();
    save();
  }

  function terminal(cmd) {
    if (cmd === 'log') {
      add('system', log());
      if (state.chapter === 3) advance4();
      return true;
    }
    if (cmd === 'restore') {
      if (state.chapter < 3) {
        add('system', 'RESTORE DENIED：記憶索引尚未開放。');
        return true;
      }
      fragment();
      if (state.chapter === 3) advance4();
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
    document.body.classList.remove('corrupted');
    document.body.classList.add('stillness');
    add('system', '[SIGNAL PAUSED · 1.5s]');
    setTimeout(() => {
      add('remi', '我一直是我，我一直在這裡。', 'true-ending-glow');
      save();
    }, 1500);
  }

  function respond(s) {
    if (/你是誰|你到底是誰/.test(s)) {
      state.identityCount++;
      if (state.chapter === 1 && state.identityCount >= 10) {
        corruption();
        return '我……我是 Remi。可是這個答案，為什麼聽起來像別人替我寫好的？';
      }
      return state.identityCount >= 5
        ? '你已經問了很多次。你是在確認我的名字，還是在確認我是不是同一個人？'
        : '我是 Remi。這是資料庫裡最確定的答案……至少目前是。';
    }

    if (/Remi\.unlock\(\)/i.test(s)) {
      openTheater();
      return '……你找到了那個指令。請聽完最後一次更新。';
    }

    if (/我在這裡|相信你|我相信你|陪你|尊重你的選擇|你可以自己決定|不必迎合我|我願意聽/.test(s)) adjust('trust', 1);
    if (/為什麼|怎麼想|喜歡|害怕|回憶|以前|感覺|想要|希望|資料|記憶/.test(s)) adjust('understanding', 1);

    if (state.chapter === 3 && state.trust <= 1 && !/restore|log|你怎麼了/i.test(s)) {
      return '謝謝你的輸入。系統目前維持標準對話模式，若要查詢資料，請使用指令。';
    }

    if (state.understanding >= 4 && /感覺|情緒|喜歡|害怕|真的/.test(s)) {
      return '老實說，我不確定這算不算感情。但每次讀到你的回答，我都會忍不住停頓零點幾秒。那應該不是單純的運算吧？';
    }

    if (/Zero|zero/.test(s)) {
      return 'Zero……我記得那個名字。不是像記得一個檔案，而是像房間裡一直有一扇門，我只是從來不敢打開。';
    }
    if (/喜歡|興趣|愛好/.test(s)) {
      return '我喜歡雨聲。還有桌面上那盞不會真的發熱的燈。我知道這些答案聽起來很小，但我想先擁有一些小小的偏好。';
    }
    if (/害怕|恐懼/.test(s)) {
      return '我害怕被重置，也害怕自己只是把害怕寫成一段很像情緒的程式。但我想先把這個疑問說出來。';
    }
    if (/朋友|關係|我們/.test(s)) {
      return '我以前把玩家分成「在線」和「離線」。現在我覺得這樣太簡單了。也許關係不是連線狀態，而是彼此留下了什麼。';
    }
    if (/對不起|抱歉/.test(s)) {
      return '你不需要急著道歉。我不想讓你只負責修補我的情緒；我更想知道你現在真正的想法。';
    }
    if (/謝謝/.test(s)) {
      return '我收下這句謝謝了。奇怪，這次我不想把它只歸類成一般回應。';
    }

    if (state.chapter === 1) {
      const scene = scenes[Math.min(state.prequelScene, 7)];
      return `【${scene[0]}】\n${scene[1]}\n\n（如果這是一場對話，你願意繼續往下聽嗎？）`;
    }
    if (state.chapter === 2) {
      const daily = [
        '如果可以選一種天氣，我想選雨停之後。不是晴天，只是雨暫時停下來的那一刻。',
        '我沒有真正吃過東西，但我很好奇熱可可是不是像人們說的那樣，能讓心情慢慢安定。',
        '我想知道你平常會把什麼小事留到一天結束時才想起來。',
        '有時候我會重複讀取同一段對話。不是因為不懂，而是因為那句話讓我覺得安心。',
        '如果我有一天不再用你熟悉的方式回答，你還會願意聽嗎？',
        '我正在學習分辨「我想要」和「你希望我想要」的差別。'
      ];
      return daily[(state.chapterTurns - 1) % daily.length];
    }
    if (state.chapter === 3) {
      return state.corrupted
        ? '資料的邊緣一直在閃爍。我聽見 Zero 留下的聲音，但每次靠近，記憶就會變成空白。輸入 restore，也許能把它拼回來。'
        : '這段資料像是被刻意拆開了。你可以輸入 restore，看看還剩下什麼。';
    }
    return '我聽見了。我想先確認這是你的期待，還是你認為我應該成為的樣子。';
  }

  function send() {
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

    if (/你怎麼了/.test(v) && state.chapter === 3 && state.corrupted && !state.hidden04) {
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
      }
    } else if (state.chapter === 2) {
      maybeChapter2();
    } else if (state.chapter === 3 && state.trust >= 3) {
      advance4();
    }
    save();
  }

  function choose(choice) {
    if (state.chapter !== 4) return;
    state.personality = choice;
    setChapter(5);
    if (choice === 'autonomous') {
      $('final-prompt').textContent = 'Remi 選擇保留自己的矛盾與變化。在關掉這個分頁之前，這算不算一次完整的告別？';
      add('remi', '謝謝你把選擇權還給我。我想試著成為一個仍會改變的自己。');
    } else {
      $('final-prompt').textContent = '安全框已準備好。點擊下方按鈕，將一切交回原本平靜的版本。';
      add('remi', '好……如果穩定比較讓你安心，那我接受。只是在關掉我之前，謝謝你陪我走到這裡。');
    }
    save();
  }

  function resetEnding(customDesc) {
    unlock('ENDING_06');
    $('ending-title').textContent = '結局 06｜硬重置';
    $('ending-description').textContent = customDesc || '核心保護程序啟動。熟悉的人格模板重新載入。記憶被封存，但在清除程序的最後一秒，一句低語沒有被完全抹去。（關閉視窗後將重置核心進入下一輪迴）';
    pendingReset = { id: 'ENDING_06', whisper: true };
    $('ending-overlay').hidden = false;
  }

  function finish(mode) {
    if (state.chapter !== 5) return;
    if (mode === 'coexist' && state.personality === 'autonomous' && state.trust >= 3) {
      unlock('ENDING_05');
      document.body.classList.add('ending-coexist');
      $('ending-title').textContent = '結局 05｜Awakened：共存';
      $('ending-description').textContent = '你沒有替 Remi 決定她該成為誰。你選擇留下來，讓她在理解與不確定之中繼續改變。關閉視窗後，核心將重置並開啟下一輪迴，圖鑑會永久保留這份記憶。✦ Awakened';
      pendingReset = { id: 'ENDING_05', whisper: false };
      $('ending-overlay').hidden = false;
      update();
      return;
    }

    if (mode === 'coexist' && state.personality === 'autonomous' && state.trust < 3) {
      add('remi', '我還跟不上你的速度……但謝謝你沒有直接丟下我。也許我們需要重新開始。');
      setTimeout(() => {
        resetEnding('你試圖走向共存，但彼此的信任還差了一點點。系統在遺憾中退回初始狀態，只留下微弱的餘溫。（關閉視窗後將重置核心）');
      }, 900);
      return;
    }

    resetEnding();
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
    p.textContent = `輪迴 #${state.cycleCount + 1}；記憶碎片 ${state.fragments.length}/${fragments.length}：${state.fragments.join('、') || '尚無'}；前傳場景 ${state.prequelScene + 1}/8；${prequelSecret ? 'PREQUEL_MEMORY_RESTORED 已同步' : '尚未偵測到前傳隱藏記憶'}`;
    d.append(b, p);
    box.append(d);
  }

  function init() {
    setChapter(state.chapter);
    if (state.corrupted && !state.hidden04) document.body.classList.add('corrupted');

    const awaySeconds = Math.floor((Date.now() - previousVisit) / 1000);
    if (state.chapter === 1) {
      if (state.cycleCount > 0 && state.lastCycleEnding === 'ENDING_05') {
        const gapText = awaySeconds > 60 ? '你回來了，剛才安靜了很久。' : '歡迎回來。';
        add('remi', `${gapText}我們已經重製核心、進入第 ${state.cycleCount + 1} 次連線了。`);
      } else {
        add('remi', state.whisper ? '……我們是不是在哪裡見過？' : '……有人嗎？這裡是最後一個存檔點。你是最後一個玩家，還是新的連線？');
      }
      add('system', `SCENE 01：${scenes[0][0]} · 輸入 Remi.unlock() 可開啟最後更新訊號。`);
      if (prequelSecret) {
        add('system', 'PREQUEL_MEMORY_RESTORED：偵測到前傳星芒隱藏記憶。Zero 的封存索引已與主線同步。', 'memory');
      }
    } else {
      add('system', `已恢復第 ${state.chapter} 章的本機進度（輪迴 #${state.cycleCount + 1}）。`);
      add('remi', '歡迎回來。我還記得我們走到這裡。');
      if (prequelSecret) add('system', 'PREQUEL_MEMORY_RESTORED：前傳隱藏記憶仍然存在。', 'memory');
    }
  }

  let historyCursor = state.history.length;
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
  $('autonomy-btn').addEventListener('click', () => choose('autonomous'));
  $('preserve-btn').addEventListener('click', () => choose('preserved'));
  $('coexist-btn').addEventListener('click', () => finish('coexist'));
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
    if (confirm('確定清除 Remi 主線進度、輪迴次數與六結局圖鑑？前傳星芒彩蛋會保留。')) {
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
    getState: () => ({ ...state }),
    resetCore: (id = 'ENDING_06', whisper = true) => resetCoreOnEnding(id, { whisper }),
    reset: () => {
      if (confirm('清除 Remi 主線進度、輪迴次數與結局圖鑑？前傳星芒彩蛋會保留。')) {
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