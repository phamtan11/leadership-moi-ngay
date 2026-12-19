/* Leadership mỗi ngày: app tĩnh, dữ liệu cá nhân lưu trong localStorage. */
(() => {
  "use strict";

  const STORAGE_KEY = "leadership-journal-v1";
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const HEX_RE = /^#[0-9a-f]{6}$/i;
  const FOCUS_RE = /^\d{1,3}% \d{1,3}%$/;
  const ID_RE = /^[a-z0-9-]{1,80}$/;
  const MAX_ANSWER = 20000;
  const MAX_WISH = 500;
  const NEW_DAYS = 30; // bài thêm trong 30 ngày gần đây có nhãn "Mới"
  // Lý do "chưa hữu ích": chọn nhanh, dễ tổng hợp khi chọn bài mới.
  const REASONS = {
    "da-biet": "Đã biết rồi",
    "kho-ap-dung": "Khó áp dụng",
    "khong-hop": "Không hợp đội tôi",
    "kho-hieu": "Khó hiểu",
  };
  const BRAND = "#17325c";

  const app = document.getElementById("app");
  const themeMeta = document.querySelector('meta[name="theme-color"]');
  let DATA = null;          // nội dung insights.json
  let ORDER = [];           // thứ tự xoay vòng insight theo ngày
  let BY_ID = new Map();
  let state = loadState();
  let storageOk = true;
  let libraryTopic = "all";
  let journalFilter = "all";
  let renderedDay = todayKey();

  /* ---------- Ngày tháng ---------- */

  function todayKey(d = new Date()) {
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  function dayNumber(key) {
    const [y, m, d] = key.split("-").map(Number);
    return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  }

  function formatDate(key) {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("vi-VN", {
      weekday: "long", day: "numeric", month: "numeric", year: "numeric",
    });
  }

  function shortDate(key) {
    const [, m, d] = key.split("-").map(Number);
    return `${d}/${m}`;
  }

  function formatTime(iso) {
    return new Date(iso).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
  }

  /* ---------- Lưu trữ ---------- */

  function defaultState() {
    return { version: 1, startDate: todayKey(), lastExportAt: null, entries: {}, ratings: {}, wishes: [] };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const s = JSON.parse(raw);
      if (!s || typeof s !== "object" || typeof s.entries !== "object" || s.entries === null) return defaultState();
      if (!DATE_RE.test(s.startDate || "")) s.startDate = todayKey();
      if (!s.ratings || typeof s.ratings !== "object" || Array.isArray(s.ratings)) s.ratings = {};
      if (!Array.isArray(s.wishes)) s.wishes = [];
      return s;
    } catch {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageOk = true;
    } catch {
      storageOk = false;
    }
    return storageOk;
  }

  function updateEntry(key, insightId, patch) {
    const prev = state.entries[key] || { insightId, answer: "", tried: false };
    const next = { ...prev, ...patch, updatedAt: new Date().toISOString() };
    if (!next.answer.trim() && !next.tried) delete state.entries[key];
    else state.entries[key] = next;
    return saveState();
  }

  const validIso = (v) => (typeof v === "string" && !isNaN(Date.parse(v)) ? v : null);

  // Đánh giá một bài: { vote: "up" | "down", reason?, at }. Bấm lại nút đang chọn thì bỏ đánh giá.
  function setRating(id, vote, reason) {
    if (!vote) delete state.ratings[id];
    else state.ratings[id] = { vote, ...(vote === "down" && reason ? { reason } : {}), at: new Date().toISOString() };
    return saveState();
  }

  /* ---------- Insight ---------- */

  // Xếp xen kẽ theo chủ đề để các ngày liên tiếp không trùng chủ đề.
  function buildOrder(insights, topics) {
    const groups = topics.map((t) => insights.filter((i) => i.topic === t.id));
    const order = [];
    for (let round = 0; order.length < insights.length; round++) {
      for (const g of groups) if (g[round]) order.push(g[round].id);
    }
    return order;
  }

  function insightForDate(key) {
    const entry = state.entries[key];
    if (entry && BY_ID.has(entry.insightId)) return BY_ID.get(entry.insightId);
    const n = ORDER.length;
    const idx = (((dayNumber(key) - dayNumber(state.startDate)) % n) + n) % n;
    return BY_ID.get(ORDER[idx]);
  }

  // Bài mới: có addedOn hợp lệ, trong NEW_DAYS ngày tính tới hôm nay.
  function isNew(i) {
    if (!DATE_RE.test(i.addedOn || "")) return false;
    const age = dayNumber(todayKey()) - dayNumber(i.addedOn);
    return age >= 0 && age < NEW_DAYS;
  }
  const newInsights = () => DATA.insights.filter(isNew);
  const newTag = (i) => isNew(i) && h("span", { class: "new-tag" }, "Mới");

  const topicLabel = (id) => (DATA.topics.find((t) => t.id === id) || {}).label || id;
  const toneOf = (i) => (HEX_RE.test(i.art.tone) ? i.art.tone : BRAND);
  const focusOf = (i) => (FOCUS_RE.test(i.art.focus || "") ? i.art.focus : "50% 50%");
  const artSrc = (i, size) => `assets/art/${size === "thumb" ? "thumb/" : ""}${encodeURIComponent(i.art.file)}.jpg`;

  // Màu chủ đạo của trang theo bức tranh. Trang có dải màu ở đầu thì thanh trình duyệt
  // trên điện thoại cùng màu đó; trang nền trơn thì thanh trình duyệt theo màu nền.
  function setTone(tone, { plainTop = false } = {}) {
    const root = document.documentElement;
    root.style.setProperty("--tone", tone);
    const bar = plainTop ? getComputedStyle(root).getPropertyValue("--bg").trim() : tone;
    if (themeMeta && bar) themeMeta.setAttribute("content", bar);
  }

  /* ---------- DOM ---------- */

  function h(tag, props, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (typeof v !== "string" && k in el) el[k] = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) {
      if (c == null || c === false) continue;
      el.append(c instanceof Node ? c : String(c));
    }
    return el;
  }

  function safeUrl(url) {
    try {
      const u = new URL(url);
      return u.protocol === "https:" ? u.href : null;
    } catch {
      return null;
    }
  }

  function extLink(url, text) {
    const u = safeUrl(url);
    return u ? h("a", { href: u, target: "_blank", rel: "noopener noreferrer" }, text) : text;
  }

  // Bọc trích dẫn trong “ ”: ngoặc kép bên trong đổi thành ‘ ’ để không bị “…”.” (dấu nháy như Don’t giữ nguyên).
  const inQuotes = (t) => `“${t.replace(/“/g, "‘").replace(/”/g, "’")}”`;

  function storageWarning() {
    return !storageOk && h("p", { class: "error small" },
      "Không lưu được vào trình duyệt (có thể do chế độ ẩn danh hoặc bộ nhớ đầy). Hãy xuất JSON để giữ dữ liệu.");
  }

  /* ---------- Các khối của một bài ---------- */

  function hero(insight, { dateKey, back } = {}) {
    const a = insight.art;
    return h("header", { class: "hero" },
      h("div", { class: "hero-inner" },
        h("figure", { class: "hero-art" },
          h("img", {
            src: artSrc(insight),
            srcset: `${artSrc(insight, "thumb")} 640w, ${artSrc(insight)} 1280w`,
            sizes: "(min-width: 1000px) 640px, 100vw",
            width: String(a.w), height: String(a.h),
            alt: a.alt,
            style: `object-position:${focusOf(insight)}`,
            fetchpriority: "high",
          })),
        h("div", { class: "hero-text" },
          back && h("a", { class: "back", href: "#/thu-vien" }, "← Thư viện"),
          h("p", { class: "hero-meta" },
            dateKey && h("span", null, formatDate(dateKey)),
            h("span", { class: "topic" }, topicLabel(insight.topic)),
            newTag(insight)),
          h("h1", { class: "hero-title" }, insight.title),
          h("p", { class: "hero-why" }, a.why),
          h("p", { class: "hero-credit" },
            `${a.artist}, `, h("i", null, a.titleVi), `, ${a.date}. `,
            extLink(a.url, "The Met ↗"), " · CC0"))));
  }

  function quoteBlock(q) {
    return h("figure", { class: "quote" },
      h("span", { class: "mark", "aria-hidden": "true" }, "“"),
      h("blockquote", null, h("p", null, q.text)),
      h("figcaption", null, h("b", null, q.by), q.where ? ` · ${q.where}` : ""),
      q.original && h("p", { class: "orig" }, "Nguyên văn: ", h("span", { lang: "en" }, inQuotes(q.original))));
  }

  function storyBlock(s) {
    return h("section", { class: "story" },
      h("p", { class: "kicker" }, s.label),
      s.stat && h("p", { class: "stat" }, s.stat),
      h("h2", null, s.title),
      h("p", null, s.text),
      h("p", { class: "src" }, "Nguồn: ", extLink(s.source.url, `${s.source.name} ↗`)));
  }

  function section(title, ...children) {
    return h("section", null, h("h2", { class: "section-title" }, title), ...children);
  }

  function sourcesBlock(i) {
    const s = i.source;
    const a = i.art;
    return h("footer", { class: "sources" },
      h("h2", null, "Nguồn và ghi công"),
      h("ul", null,
        h("li", null,
          h("span", { class: "badge" }, DATA.sourceTypes[s.type] || s.type),
          h("b", null, s.name), ". ", extLink(s.url, "Mở nguồn ↗"),
          s.note && h("span", { class: "note" }, s.note)),
        h("li", null, h("b", null, "Câu chuyện: "), extLink(i.story.source.url, `${i.story.source.name} ↗`)),
        h("li", null, h("b", null, "Trích dẫn: "), extLink(i.quote.url, `${i.quote.by}, ${i.quote.where} ↗`)),
        h("li", null, h("b", null, "Tranh: "),
          `${a.artist}, “${a.title}”, ${a.date}, loạt “${a.series}”. ${DATA.artCredit.museum}. ${DATA.artCredit.license}. `,
          extLink(a.url, "Xem trên The Met ↗"))));
  }

  // Cuối mỗi bài: "Bài này có ích không?". Cập nhật tại chỗ để nút không mất focus.
  function rateBlock(insight) {
    const id = insight.id;
    const hint = h("p", { class: "hint", "aria-live": "polite" });
    const votes = {};
    const reasons = h("div", { class: "chips reasons", role: "group", "aria-label": "Vì sao chưa hữu ích" });
    const reasonBtns = Object.entries(REASONS).map(([rid, label]) => h("button", {
      class: "chip", type: "button", "data-reason": rid,
      onclick: () => {
        const r = state.ratings[id] || {};
        sync(setRating(id, "down", r.reason === rid ? null : rid));
      },
    }, label));
    reasons.append(...reasonBtns);

    const sync = (ok = true) => {
      const r = state.ratings[id] || {};
      for (const [v, btn] of Object.entries(votes)) btn.setAttribute("aria-pressed", String(r.vote === v));
      reasons.hidden = r.vote !== "down";
      for (const b of reasonBtns) b.setAttribute("aria-pressed", String(r.reason === b.dataset.reason));
      hint.textContent = !ok ? "Chưa lưu được!"
        : r.vote === "down" ? "Cảm ơn bạn. Nếu được, chọn thêm lý do để bài sau phù hợp hơn."
        : r.vote === "up" ? "Cảm ơn bạn. Đánh giá được lưu cùng nhật ký."
        : "Đánh giá của bạn giúp chọn chủ đề cho các bài mới.";
    };
    for (const [v, label] of [["up", "Hữu ích"], ["down", "Chưa hữu ích"]]) {
      votes[v] = h("button", {
        class: `vote vote-${v}`, type: "button",
        onclick: () => sync(setRating(id, (state.ratings[id] || {}).vote === v ? null : v)),
      }, h("span", { class: "vote-icon", "aria-hidden": "true" }, v === "up" ? "♥" : "–"), label);
    }
    sync();
    return h("section", { class: "rate" },
      h("h2", { class: "section-title" }, "Bài này có ích với bạn không?"),
      h("div", { class: "vote-row" }, votes.up, votes.down),
      reasons,
      hint);
  }

  /* ---------- Trang Hôm nay ---------- */

  function viewToday() {
    const key = todayKey();
    renderedDay = key;
    const insight = insightForDate(key);
    setTone(toneOf(insight));
    const entry = state.entries[key] || {};

    const saveStateEl = h("p", { class: "save-state", "aria-live": "polite" },
      entry.updatedAt ? `Đã lưu lúc ${formatTime(entry.updatedAt)}` : "");

    let timer = null;
    const persist = (value) => {
      clearTimeout(timer);
      const ok = updateEntry(key, insight.id, { answer: value.slice(0, MAX_ANSWER) });
      saveStateEl.textContent = ok ? `Đã lưu lúc ${formatTime(new Date().toISOString())}` : "Chưa lưu được!";
    };

    const textarea = h("textarea", {
      id: "answer",
      placeholder: "Viết vài dòng suy nghĩ của bạn…",
      oninput: (e) => {
        saveStateEl.textContent = "Đang gõ…";
        clearTimeout(timer);
        timer = setTimeout(() => persist(e.target.value), 600);
      },
      onblur: (e) => persist(e.target.value),
    });
    textarea.value = entry.answer || "";

    const tryCard = h("section", { class: "try" + (entry.tried ? " done" : "") });
    const tryBtn = h("button", {
      id: "tried",
      class: "try-btn",
      type: "button",
      "aria-pressed": String(!!entry.tried),
      onclick: () => {
        const on = tryBtn.getAttribute("aria-pressed") !== "true";
        clearTimeout(timer); // lưu luôn phần đang gõ dở cùng lúc
        const ok = updateEntry(key, insight.id, { tried: on, answer: textarea.value.slice(0, MAX_ANSWER) });
        tryBtn.setAttribute("aria-pressed", String(on));
        tryCard.classList.toggle("done", on);
        saveStateEl.textContent = ok ? `Đã lưu lúc ${formatTime(new Date().toISOString())}` : "Chưa lưu được!";
      },
    }, h("span", { class: "tick", "aria-hidden": "true" }, "✓"), "Tôi đã thử việc này");
    tryCard.append(
      h("h2", { class: "section-title" }, "Thử hôm nay"),
      h("p", null, insight.action),
      h("div", { class: "try-foot" },
        tryBtn,
        h("div", { class: "stamp", "aria-hidden": "true" }, "Đã thử", h("small", null, shortDate(key)))));

    return [
      hero(insight, { dateKey: key }),
      h("div", { class: "wrap content" },
        storageWarning(),
        guideBanner() || newBanner(),
        quoteBlock(insight.quote),
        storyBlock(insight.story),
        section("Ý chính", h("p", null, insight.explanation)),
        tryCard,
        section("Chiêm nghiệm",
          h("p", { class: "question" }, h("label", { for: "answer" }, insight.question)),
          h("div", { class: "paper" }, textarea),
          saveStateEl),
        rateBlock(insight),
        sourcesBlock(insight)),
    ];
  }

  /* ---------- Trang một bài (mở từ Thư viện) ---------- */

  function viewDetail(id) {
    const insight = BY_ID.get(id);
    if (!insight) {
      history.replaceState(null, "", "#/thu-vien"); // link hỏng: về Thư viện, không tạo lịch sử mới
      return viewLibrary();
    }
    setTone(toneOf(insight));
    return [
      hero(insight, { back: true }),
      h("div", { class: "wrap content" },
        quoteBlock(insight.quote),
        storyBlock(insight.story),
        section("Ý chính", h("p", null, insight.explanation)),
        h("section", { class: "try" },
          h("h2", { class: "section-title" }, "Thử khi có dịp"),
          h("p", null, insight.action)),
        section("Câu hỏi chiêm nghiệm",
          h("p", { class: "question" }, insight.question),
          h("p", { class: "hint" }, "Mỗi ngày, trang Hôm nay mang đến một bài kèm ô ghi chép.")),
        rateBlock(insight),
        sourcesBlock(insight)),
    ];
  }

  /* ---------- Trang Thư viện ---------- */

  function card(i) {
    return h("a", { class: "card", href: `#/bai/${encodeURIComponent(i.id)}`, style: `--tone:${toneOf(i)}` },
      h("img", {
        loading: "lazy", src: artSrc(i, "thumb"), alt: "",
        width: "640", height: String(Math.round((640 * i.art.h) / i.art.w)),
        style: `object-position:${focusOf(i)}`,
      }),
      h("div", { class: "card-body" },
        h("p", { class: "card-topic" }, topicLabel(i.topic), newTag(i)),
        h("h3", null, i.title),
        h("p", { class: "card-quote" }, inQuotes(i.quote.text))));
  }

  function viewLibrary() {
    setTone(BRAND, { plainTop: true });
    const fresh = newInsights();
    const topics = [{ id: "all", label: "Tất cả" }, ...(fresh.length ? [{ id: "moi", label: "Mới" }] : []), ...DATA.topics];
    if (libraryTopic === "moi" && !fresh.length) libraryTopic = "all";
    const list = libraryTopic === "moi" ? fresh
      : DATA.insights.filter((i) => libraryTopic === "all" || i.topic === libraryTopic);

    return [
      h("div", { class: "wrap-wide" },
        h("header", { class: "page-head" },
          h("h1", null, "Thư viện"),
          h("p", null, `${DATA.insights.length} bài học, mỗi bài một bức tranh khắc gỗ, một câu chuyện và một câu trích dẫn có nguồn.`)),
        h("div", { class: "chips", role: "group", "aria-label": "Lọc theo chủ đề" },
          topics.map((t) => {
            const count = t.id === "all" ? DATA.insights.length
              : t.id === "moi" ? fresh.length
              : DATA.insights.filter((i) => i.topic === t.id).length;
            return h("button", {
              class: "chip",
              type: "button",
              "aria-pressed": String(libraryTopic === t.id),
              onclick: () => { libraryTopic = t.id; render({ animate: false }); },
            }, `${t.label} (${count})`);
          })),
        h("div", { class: "grid" }, list.map(card))),
    ];
  }

  /* ---------- Trang Nhật ký ---------- */

  function viewJournal() {
    setTone(BRAND, { plainTop: true });
    const keys = Object.keys(state.entries).filter((k) => DATE_RE.test(k)).sort().reverse();
    const triedCount = keys.filter((k) => state.entries[k].tried).length;
    const seen = new Set(keys.map((k) => state.entries[k].insightId));
    const seenCount = DATA.insights.filter((i) => seen.has(i.id)).length;
    const shown = keys.filter((k) =>
      journalFilter === "all" || (journalFilter === "tried") === !!state.entries[k].tried);
    const filters = [["all", "Tất cả"], ["tried", "Đã thử"], ["not-tried", "Chưa thử"]];
    const stat = (value, label) => h("div", { class: "stat" }, h("b", null, value), h("span", null, label));

    return [
      h("div", { class: "wrap journal" },
        storageWarning(),
        h("header", { class: "page-head" },
          h("h1", null, "Nhật ký"),
          h("p", null, "Những gì bạn đã viết và đã thử, theo từng ngày.")),
        h("div", { class: "stats" },
          stat(keys.length, "ngày có ghi chép"),
          stat(triedCount, "hành động đã thử"),
          stat(`${seenCount}/${DATA.insights.length}`, "bài đã ghi chép")),
        h("section", null,
          h("h2", { class: "section-title" }, "Bộ sưu tập"),
          h("p", { class: "small muted" }, "Mỗi bức tranh sáng lên khi bạn ghi chép với bài học của nó."),
          h("div", { class: "collection" },
            ORDER.map((id) => {
              const i = BY_ID.get(id);
              const on = seen.has(id);
              return h("a", {
                href: `#/bai/${encodeURIComponent(id)}`,
                class: on ? "seen" : "unseen",
                style: `--tone:${toneOf(i)}`,
                "aria-label": on ? i.title : `${i.title} (chưa ghi chép)`,
              }, h("img", { loading: "lazy", src: artSrc(i, "thumb"), alt: "" }));
            }))),
        h("section", null,
          h("h2", { class: "section-title" }, "Theo ngày"),
          keys.length > 0 && h("div", { class: "chips", role: "group", "aria-label": "Lọc nhật ký" },
            filters.map(([id, label]) => h("button", {
              class: "chip",
              type: "button",
              "aria-pressed": String(journalFilter === id),
              onclick: () => { journalFilter = id; render({ animate: false }); },
            }, label))),
          keys.length === 0
            ? h("p", { class: "muted" }, "Chưa có ghi chép nào. Hãy bắt đầu ở trang ", h("a", { href: "#/hom-nay" }, "Hôm nay"), ".")
            : shown.length === 0
              ? h("p", { class: "muted" }, "Không có ngày nào khớp bộ lọc.")
              : h("div", { class: "entries" }, shown.map(entryCard))),
        wishCard(),
        backupCard()),
    ];
  }

  function entryCard(key) {
    const e = state.entries[key];
    const i = BY_ID.get(e.insightId);
    const href = i && `#/bai/${encodeURIComponent(i.id)}`;
    return h("article", { class: "entry", style: i ? `--tone:${toneOf(i)}` : null },
      i
        ? h("a", { class: "entry-thumb", href, tabindex: "-1", "aria-hidden": "true" },
            h("img", { loading: "lazy", src: artSrc(i, "thumb"), alt: "" }))
        : h("div", { class: "entry-thumb" }),
      h("div", null,
        h("p", { class: "entry-date" }, formatDate(key)),
        h("h3", null, i ? h("a", { href }, i.title) : "(Bài này không còn trong thư viện)"),
        e.answer
          ? h("p", { class: "entry-answer" }, e.answer)
          : h("p", { class: "small muted" }, "Chưa viết câu trả lời."),
        h("div", { class: "entry-foot" },
          h("button", {
            class: "pill",
            type: "button",
            "aria-pressed": String(!!e.tried),
            onclick: () => { updateEntry(key, e.insightId, { tried: !e.tried }); render({ animate: false }); },
          }, h("span", { class: "tick", "aria-hidden": "true" }, "✓"), "Đã thử hành động"),
          key === todayKey() && h("a", { class: "small", href: "#/hom-nay" }, "Sửa ở trang Hôm nay"))));
  }

  // Tín hiệu để chọn bài mới: người dùng đang vướng chuyện gì, và bài nào hữu ích.
  function wishCard() {
    const input = h("textarea", {
      id: "wish", rows: "3", maxlength: String(MAX_WISH),
      placeholder: "Ví dụ: sắp phải góp ý cho một bạn làm chưa tốt; đội vừa có người mới…",
    });
    const add = () => {
      const text = input.value.trim();
      if (!text) { input.focus(); return; }
      state.wishes.push({ date: todayKey(), text: text.slice(0, MAX_WISH), at: new Date().toISOString() });
      const ok = saveState();
      render({ animate: false });
      const st = app.querySelector(".wishes .save-state");
      if (st) st.textContent = ok ? "Đã ghi lại. Cảm ơn bạn!" : "Chưa lưu được!";
    };
    const remove = (w) => {
      state.wishes = state.wishes.filter((x) => x !== w);
      saveState();
      render({ animate: false });
    };
    const rated = Object.values(state.ratings);
    const up = rated.filter((r) => r.vote === "up").length;

    return h("section", { class: "wishes" },
      h("h2", null, h("label", { for: "wish" }, "Bạn đang vướng chuyện gì với đội?")),
      h("p", { class: "small muted" },
        "Ghi một tình huống thật bạn đang gặp. Khi thêm bài mới, những ghi chú này cùng các đánh giá “Hữu ích” ",
        "sẽ quyết định chủ đề nào được ưu tiên. Chúng nằm trong file Xuất JSON bên dưới."),
      h("div", { class: "paper" }, input),
      h("div", { class: "btn-row" }, h("button", { class: "btn primary", type: "button", onclick: add }, "Ghi lại")),
      h("p", { class: "save-state", "aria-live": "polite" }),
      state.wishes.length > 0 && h("ul", { class: "wish-list" },
        [...state.wishes].reverse().map((w) => h("li", null,
          h("span", { class: "wish-date" }, shortDate(w.date)),
          h("span", { class: "wish-text" }, w.text),
          h("button", { class: "link-btn", type: "button", "aria-label": `Xoá ghi chú ngày ${shortDate(w.date)}`, onclick: () => remove(w) }, "Xoá")))),
      rated.length > 0 && h("p", { class: "small muted" },
        `Bạn đã đánh giá ${rated.length} bài: ${up} hữu ích, ${rated.length - up} chưa hữu ích.`));
  }

  /* ---------- Trang Hướng dẫn ---------- */

  function guideBanner() {
    if (state.guideSeen) return null;
    const box = h("aside", { class: "guide-banner" },
      h("p", null, h("b", null, "Lần đầu dùng app? "), "Xem hướng dẫn 2 phút để biết app giúp gì và nên dùng thế nào."),
      h("div", { class: "btn-row" },
        h("a", { class: "btn primary", href: "#/huong-dan" }, "Xem hướng dẫn"),
        h("button", {
          class: "btn", type: "button",
          onclick: () => { state.guideSeen = true; saveState(); box.remove(); },
        }, "Để sau")));
    return box;
  }

  // Báo bài mới cho người đã dùng app từ trước khi bài được thêm. "Để sau" thì ẩn tới đợt bài mới tiếp theo.
  function newBanner() {
    const fresh = newInsights().filter((i) => i.addedOn > state.startDate);
    if (!fresh.length) return null;
    const latest = fresh.map((i) => i.addedOn).sort().pop();
    if (state.newSeen && state.newSeen >= latest) return null;
    const topics = [...new Set(fresh.map((i) => topicLabel(i.topic)))].join(", ");
    const box = h("aside", { class: "guide-banner new-banner" },
      h("p", null, h("b", null, `Có ${fresh.length} bài mới. `), `Chủ đề: ${topics}.`),
      h("div", { class: "btn-row" },
        h("a", {
          class: "btn primary", href: "#/thu-vien",
          onclick: () => { libraryTopic = "moi"; state.newSeen = latest; saveState(); },
        }, "Xem bài mới"),
        h("button", {
          class: "btn", type: "button",
          onclick: () => { state.newSeen = latest; saveState(); box.remove(); },
        }, "Để sau")));
    return box;
  }

  function viewGuide() {
    setTone(BRAND, { plainTop: true });
    if (!state.guideSeen) { state.guideSeen = true; saveState(); }
    const n = DATA.insights.length;
    const sample = BY_ID.get(ORDER[0]);
    const step = (num, title, text) =>
      h("li", null, h("span", { class: "num", "aria-hidden": "true" }, num), h("div", null, h("h3", null, title), h("p", null, text)));
    const page = (href, title, text, look) =>
      h("li", null, h("a", { href }, h("h3", null, title)), h("p", null, text), h("p", { class: "look" }, h("b", null, "Nên xem: "), look));

    return [
      h("div", { class: "wrap guide" },
        h("header", { class: "page-head" },
          h("h1", null, "Hướng dẫn"),
          h("p", null, "App này dùng để làm gì, vì sao nên dùng mỗi ngày, và nên xem những gì.")),

        sample && h("figure", { class: "guide-art" },
          h("img", { src: artSrc(sample), alt: sample.art.alt, style: `object-position:${focusOf(sample)}` }),
          h("figcaption", null, `${sample.art.artist}, `, h("i", null, sample.art.titleVi), ". Mỗi bài học đi kèm một bức tranh như thế này.")),

        h("section", { class: "guide-vision" },
          h("h2", { class: "section-title" }, "Mục tiêu và tầm nhìn"),
          h("p", { class: "lead" }, "Giúp người quản lý học leadership từng chút một mỗi ngày, và biến điều đã học thành hành động thật với đội của mình."),
          h("p", null, "Tầm nhìn là một thói quen nhỏ: mỗi ngày đọc một ý tưởng có nguồn đáng tin, thử nó ở chỗ làm, rồi ghi lại điều mình nhận ra. ",
            "Sau vài tuần, Nhật ký trở thành tấm gương cho thấy bạn đang dẫn dắt đội thế nào và đã thay đổi ra sao.")),

        h("section", null,
          h("h2", { class: "section-title" }, "Vì sao nên dùng"),
          h("ul", { class: "guide-why" },
            h("li", null, h("b", null, "Học từ nguồn kiểm chứng được. "), "Mỗi bài ghi rõ nguồn là nghiên cứu, sách hay kinh nghiệm thực tế, có link để bạn đọc tiếp. Không có số liệu bịa."),
            h("li", null, h("b", null, "Học bằng cách làm. "), "Mỗi bài có một hành động nhỏ, làm được ngay trong tuần. Đọc xong mà không thử thì kiến thức khó ở lại."),
            h("li", null, h("b", null, "Dừng lại để nghĩ. "), "Câu hỏi chiêm nghiệm giúp bạn nhìn lại một tình huống thật của chính mình, thay vì chỉ gật gù với lý thuyết."),
            h("li", null, h("b", null, "Ngắn và dễ nhớ. "), "Tranh, câu chuyện và trích dẫn giúp ý tưởng đọng lại lâu hơn một đoạn chữ khô."))),

        h("section", null,
          h("h2", { class: "section-title" }, "Một ngày với app, khoảng 5 phút"),
          h("ol", { class: "guide-steps" },
            step("1", "Buổi sáng: đọc bài hôm nay", "Mở tab Hôm nay. Ngắm tranh, đọc câu trích dẫn và câu chuyện để nắm ý chính."),
            step("2", "Trong ngày: thử hành động", "Đọc thẻ “Thử hôm nay” và chọn một lúc cụ thể để làm, ví dụ trong buổi 1-1 hay cuộc họp tới."),
            step("3", "Sau khi thử: đánh dấu", "Bấm “Tôi đã thử việc này”. Con dấu “Đã thử” sẽ hiện lên."),
            step("4", "Cuối ngày: viết vài dòng", "Trả lời câu hỏi chiêm nghiệm. Vài câu là đủ, app tự lưu khi bạn gõ."))),

        h("section", null,
          h("h2", { class: "section-title" }, "Nên xem những gì"),
          h("ul", { class: "guide-pages" },
            page("#/hom-nay", "Hôm nay", "Bài học của ngày, ô viết câu trả lời và nút đánh dấu đã thử.",
              "câu chuyện và thẻ hành động, đây là phần giúp bạn làm được ngay."),
            page("#/thu-vien", `Thư viện (${n} bài)`, `${n} bài chia theo ${DATA.topics.length} chủ đề: ${DATA.topics.map((t) => t.label).join(", ")}.`,
              "lọc theo chủ đề bạn đang gặp khó, ví dụ sắp có cuộc nói chuyện khó thì xem “Xung đột”."),
            page("#/nhat-ky", "Nhật ký", "Những gì bạn đã viết và đã thử theo từng ngày, kèm bộ sưu tập tranh sáng dần lên.",
              "mỗi cuối tuần, đọc lại các câu trả lời và xem hành động nào chưa thử."))),

        h("section", null,
          h("h2", { class: "section-title" }, "Cách đọc một bài"),
          h("ul", { class: "guide-why" },
            h("li", null, h("b", null, "Nhãn nguồn. "), "Ở cuối mỗi bài: ",
              Object.values(DATA.sourceTypes).flatMap((t, k) => [k ? " " : "", h("span", { class: "badge" }, t)]),
              ". Nghiên cứu là kết quả có dữ liệu; sách là quan điểm của tác giả; kinh nghiệm thực tế là hướng dẫn từ người làm nghề."),
            h("li", null, h("b", null, "Nguyên văn. "), "Trích dẫn có kèm câu tiếng Anh gốc để bạn tự đối chiếu bản dịch."),
            h("li", null, h("b", null, "Đánh giá. "), "Cuối mỗi bài có nút “Hữu ích” và “Chưa hữu ích”. Cùng với ô “Bạn đang vướng chuyện gì?” trong Nhật ký, đây là cách bạn nói cho app biết nên thêm bài gì tiếp theo."),
            h("li", null, h("b", null, "Xoay vòng. "), `Mỗi ngày một bài, xen kẽ các chủ đề. Hết ${n} ngày thì quay lại từ đầu; lần sau bạn có thể so câu trả lời mới với câu trả lời cũ trong Nhật ký.`))),

        h("section", { class: "guide-data" },
          h("h2", { class: "section-title" }, "Dữ liệu của bạn"),
          h("p", null, "Mọi ghi chép chỉ nằm trong trình duyệt trên máy này, không gửi đi đâu. Điện thoại và máy tính là hai bản riêng. ",
            "Chế độ ẩn danh hoặc xoá dữ liệu trình duyệt sẽ làm mất ghi chép."),
          h("p", null, "Vì vậy hãy vào ", h("a", { href: "#/nhat-ky" }, "Nhật ký"), " và bấm ", h("b", null, "Xuất JSON"),
            " định kỳ để sao lưu. Muốn chuyển sang máy khác, dùng ", h("b", null, "Nhập JSON"), " với file đó.")),

        h("section", null,
          h("h2", { class: "section-title" }, "Mẹo nhỏ"),
          h("ul", { class: "guide-why" },
            h("li", null, "Mở app vào cùng một giờ mỗi ngày, ví dụ trước cuộc họp đầu tiên."),
            h("li", null, "Không cần viết hay. Một câu thật lòng có ích hơn một đoạn dài."),
            h("li", null, "Thử chưa thành công vẫn đáng ghi lại: điều gì khó, lần sau sẽ làm khác thế nào."),
            h("li", null, "Thấy bài nào hợp với đội, hãy mở link nguồn và chia sẻ với mọi người."))),

        h("p", { class: "guide-cta" }, h("a", { class: "btn primary", href: "#/hom-nay" }, "Bắt đầu với bài hôm nay"))),
    ];
  }

  /* ---------- Sao lưu JSON ---------- */

  function backupCard() {
    const status = h("p", { class: "save-state", "aria-live": "polite" });
    const fileInput = h("input", {
      type: "file",
      accept: "application/json,.json",
      hidden: true,
      onchange: (e) => {
        const file = e.target.files[0];
        e.target.value = "";
        if (file) importFile(file, status);
      },
    });

    return h("section", { class: "backup" },
      h("h2", null, "Sao lưu dữ liệu"),
      h("p", { class: "small muted" },
        "Dữ liệu chỉ nằm trong trình duyệt này. Điện thoại và máy tính là hai bản riêng. ",
        "Hãy xuất file JSON định kỳ, và nhập file đó để chuyển sang máy khác."),
      h("p", { class: "small muted" },
        state.lastExportAt
          ? `Lần xuất gần nhất: ${new Date(state.lastExportAt).toLocaleString("vi-VN")}`
          : "Bạn chưa xuất bản sao lưu nào."),
      h("div", { class: "btn-row" },
        h("button", { class: "btn primary", type: "button", onclick: () => exportData(status) }, "Xuất JSON"),
        h("button", { class: "btn", type: "button", onclick: () => fileInput.click() }, "Nhập JSON")),
      fileInput,
      status);
  }

  function exportData(status) {
    const payload = {
      app: "leadership-moi-ngay",
      version: 2,
      exportedAt: new Date().toISOString(),
      startDate: state.startDate,
      entries: state.entries,
      ratings: state.ratings,
      wishes: state.wishes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = h("a", { href: url, download: `leadership-nhat-ky-${todayKey()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    state.lastExportAt = payload.exportedAt;
    saveState();
    status.textContent = "Đã xuất file sao lưu.";
  }

  function cleanEntry(v) {
    if (!v || typeof v !== "object" || typeof v.insightId !== "string") return null;
    const answer = typeof v.answer === "string" ? v.answer.slice(0, MAX_ANSWER) : "";
    const tried = v.tried === true;
    if (!answer.trim() && !tried) return null;
    return { insightId: v.insightId, answer, tried, updatedAt: validIso(v.updatedAt) };
  }

  function cleanRating(v) {
    if (!v || typeof v !== "object" || (v.vote !== "up" && v.vote !== "down")) return null;
    const reason = v.vote === "down" && Object.hasOwn(REASONS, v.reason) ? { reason: v.reason } : {};
    return { vote: v.vote, ...reason, at: validIso(v.at) };
  }

  function cleanWish(w) {
    if (!w || typeof w !== "object" || typeof w.text !== "string" || !w.text.trim() || !DATE_RE.test(w.date || "")) return null;
    return { date: w.date, text: w.text.trim().slice(0, MAX_WISH), at: validIso(w.at) };
  }

  // Gộp đánh giá và ghi chú vướng mắc từ file: đánh giá mới hơn thắng, ghi chú trùng thì bỏ qua.
  function mergeSignals(data) {
    let n = 0;
    if (data.ratings && typeof data.ratings === "object" && !Array.isArray(data.ratings)) {
      for (const [id, v] of Object.entries(data.ratings)) {
        const r = ID_RE.test(id) && cleanRating(v);
        if (!r) continue;
        const cur = state.ratings[id];
        if (!cur || (r.at && (!cur.at || r.at > cur.at))) {
          if (!cur || cur.vote !== r.vote || cur.reason !== r.reason) n++;
          state.ratings[id] = r;
        }
      }
    }
    let m = 0;
    if (Array.isArray(data.wishes)) {
      for (const v of data.wishes) {
        const w = cleanWish(v);
        if (w && !state.wishes.some((x) => x.date === w.date && x.text === w.text)) { state.wishes.push(w); m++; }
      }
      state.wishes.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    }
    return { ratings: n, wishes: m };
  }

  const sameEntry = (a, b) => a.insightId === b.insightId && a.answer === b.answer && a.tried === b.tried;

  function importFile(file, status) {
    const reader = new FileReader();
    reader.onerror = () => { status.textContent = "Không đọc được file."; };
    reader.onload = () => {
      let data;
      try {
        data = JSON.parse(reader.result);
      } catch {
        status.textContent = "File không phải JSON hợp lệ.";
        return;
      }
      if (!data || typeof data.entries !== "object" || data.entries === null) {
        status.textContent = "File không đúng định dạng sao lưu của app này.";
        return;
      }

      const incoming = {};
      let skipped = 0;
      for (const [key, v] of Object.entries(data.entries)) {
        const e = DATE_RE.test(key) && cleanEntry(v);
        if (e) incoming[key] = e; else skipped++;
      }

      const keys = Object.keys(incoming);
      const conflicts = keys.filter((k) => state.entries[k] && !sameEntry(state.entries[k], incoming[k]));
      let overwrite = false;
      if (conflicts.length > 0) {
        overwrite = confirm(
          `Có ${conflicts.length} ngày đã có ghi chép khác với file.\n\n` +
          "OK: dùng bản trong file cho các ngày này.\nHuỷ: giữ bản hiện tại.");
      }

      let added = 0, replaced = 0;
      for (const k of keys) {
        if (!state.entries[k]) { state.entries[k] = incoming[k]; added++; }
        else if (overwrite && conflicts.includes(k)) { state.entries[k] = incoming[k]; replaced++; }
      }
      if (DATE_RE.test(data.startDate || "") && data.startDate < state.startDate) {
        state.startDate = data.startDate;
      }
      const sig = mergeSignals(data);
      saveState();
      render({ animate: false });
      const extra = [sig.ratings && `${sig.ratings} đánh giá`, sig.wishes && `${sig.wishes} ghi chú vướng mắc`].filter(Boolean);
      const msg = `Đã nhập: thêm ${added} ngày, thay ${replaced} ngày` + (skipped ? `, bỏ qua ${skipped} mục lỗi` : "") +
        (extra.length ? `; cập nhật ${extra.join(", ")}.` : ".");
      const newStatus = app.querySelector(".backup .save-state");
      (newStatus || status).textContent = msg;
    };
    reader.readAsText(file);
  }

  /* ---------- Điều hướng ---------- */

  const VIEWS = { "hom-nay": viewToday, "thu-vien": viewLibrary, "nhat-ky": viewJournal, "huong-dan": viewGuide };

  function parseRoute() {
    const r = location.hash.replace(/^#\/?/, "");
    if (r.startsWith("bai/")) return { name: "bai", id: decodeURIComponent(r.slice(4)) };
    return { name: VIEWS[r] ? r : "hom-nay" };
  }

  // animate: false khi chỉ cập nhật tại chỗ (lọc, đánh dấu, nhập file) để trang không "nhảy".
  function render({ animate = true } = {}) {
    app.classList.toggle("still", !animate);
    const route = parseRoute();
    const tab = route.name === "bai" ? "thu-vien" : route.name;
    for (const a of document.querySelectorAll(".tabbar a")) {
      if (a.dataset.route === tab) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    const view = route.name === "bai" ? viewDetail(route.id) : VIEWS[route.name]();
    app.replaceChildren(...view.flat().filter(Boolean));
  }

  function showError(err) {
    const isFile = location.protocol === "file:";
    app.replaceChildren(h("div", { class: "error" },
      h("p", null, h("b", null, "Không tải được nội dung.")),
      isFile
        ? h("p", null, "Trình duyệt chặn đọc file khi mở trực tiếp index.html. Hãy chạy ",
            h("code", null, "./scripts/serve.sh"), " trong thư mục project rồi mở địa chỉ nó in ra.")
        : h("p", null, String((err && err.message) || err))));
  }

  async function init() {
    try {
      const res = await fetch("data/insights.json", { cache: "no-cache" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      DATA = await res.json();
      if (!Array.isArray(DATA.insights) || DATA.insights.length === 0) throw new Error("insights.json rỗng");
    } catch (err) {
      showError(err);
      return;
    }
    BY_ID = new Map(DATA.insights.map((i) => [i.id, i]));
    ORDER = buildOrder(DATA.insights, DATA.topics);
    saveState(); // ghi lại startDate ngay lần mở đầu tiên

    window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
    // Qua nửa đêm khi app vẫn mở: chuyển sang insight của ngày mới.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && renderedDay !== todayKey() && parseRoute().name === "hom-nay") render();
    });
    render();
  }

  init();
})();
