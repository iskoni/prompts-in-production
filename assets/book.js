// Everything here is an addition. With scripting off, the whole text, the
// figures and all links still work.
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const make = (tag, props = {}, ...kids) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...kids);
    return e;
  };
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem("book-" + k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem("book-" + k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const load = (name) => new Promise((ok, no) => {
    if (window[name.toUpperCase()]) return ok(window[name.toUpperCase()]);
    document.head.append(make("script", {
      src: `assets/${name}.js`, onload: () => ok(window[name.toUpperCase()]), onerror: no }));
  });
  const page = document.body.dataset.page;
  const last = store.get("last");            // read before this page replaces it

  // Theme: follow the system, light, dark
  const theme = $(".theme");
  const names = { auto: "Theme: auto", light: "Theme: light", dark: "Theme: dark" };
  const current = () => document.documentElement.dataset.theme || "auto";
  const showTheme = () => { theme.textContent = names[current()]; theme.setAttribute("aria-label", names[current()] + ". Change"); };
  theme.addEventListener("click", () => {
    const next = { auto: "light", light: "dark", dark: "auto" }[current()];
    if (next === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = next;
    try { localStorage.setItem("book-theme", next); } catch { /* private mode */ }
    showTheme();
  });
  showTheme();

  // Contents on small screens
  const menu = $(".menu"), nav = $("#contents");
  const toggle = (open) => { nav.classList.toggle("open", open); menu.setAttribute("aria-expanded", open); };
  menu.addEventListener("click", () => toggle(!nav.classList.contains("open")));
  const here = $("[aria-current]", nav);
  if (here && nav.scrollHeight > nav.clientHeight) nav.scrollTop = here.offsetTop - nav.clientHeight / 2;

  // Reading progress. A page counts as read when its end has been on screen.
  const read = new Set(store.get("read", []));
  const markRead = () => $$("a[data-page]").forEach((a) => {
    const done = read.has(a.dataset.page);
    a.classList.toggle("read", done);
    if (done) a.title = "Read"; else a.removeAttribute("title");
  });
  markRead();
  const article = $("article"), bar = $(".progress");
  if (article && page !== "404") {
    const onScroll = () => {
      const box = article.getBoundingClientRect();
      const part = Math.min(1, Math.max(0, (innerHeight - box.top) / box.height));
      bar.style.transform = `scaleX(${part})`;
      if (part >= 1 && !read.has(page)) { read.add(page); store.set("read", [...read]); markRead(); }
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    onScroll();
    let timer;
    const place = () => store.set("last", { file: location.pathname.split("/").pop() || "index.html",
      title: $("h1").textContent, y: Math.round(scrollY) });
    // Looking something up is not the place where the reader stopped
    if (!/^(glossary|book-index|further-reading)\.html$/.test(location.pathname.split("/").pop())) {
      addEventListener("scroll", () => { clearTimeout(timer); timer = setTimeout(place, 300); }, { passive: true });
      place();
    }
  }
  const resume = $(".resume");
  if (resume && last && /^[\w-]+\.html$/.test(last.file)) {
    resume.href = last.file + "#continue";
    resume.textContent = "Continue: " + last.title;
    resume.hidden = false;
  }
  if (location.hash === "#continue" && last && location.pathname.endsWith(last.file)) {
    const y = last.y;
    addEventListener("load", () => scrollTo({ top: y, behavior: "instant" }));
    history.replaceState(null, "", location.pathname);
  }

  // The section being read
  const links = new Map($$(".here a").map((a) => [a.hash.slice(1), a]));
  if (links.size) {
    const spy = new IntersectionObserver((seen) => seen.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => a.classList.remove("on"));
      links.get(e.target.id).classList.add("on");
    }), { rootMargin: "-60px 0px -75% 0px" });
    links.forEach((_, id) => spy.observe(document.getElementById(id)));
  }

  // Copy buttons
  $$(".code").forEach((box) => {
    const b = make("button", { type: "button", textContent: "Copy" });
    b.addEventListener("click", async () => {
      const text = $("code", box).textContent;
      try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; }
      catch {
        const range = document.createRange(); range.selectNodeContents($("code", box));
        const s = getSelection(); s.removeAllRanges(); s.addRange(range);
        b.textContent = "Selected";
      }
      setTimeout(() => { b.textContent = "Copy"; }, 1600);
    });
    box.append(b);
  });

  // Figures at full size
  const zoom = make("dialog", { className: "zoom" });
  zoom.setAttribute("aria-label", "Figure at full size");
  const zoomBody = make("div");
  zoom.append(make("button", { type: "button", textContent: "Close", onclick: () => zoom.close() }), zoomBody);
  document.body.append(zoom);
  $$("figure").forEach((f) => {
    const svg = $("svg", f);
    const natural = svg.viewBox.baseVal.width;
    const check = () => { b.hidden = svg.getBoundingClientRect().width > natural * 0.9; };
    const b = make("button", { type: "button", className: "enlarge", textContent: "Show at full size" });
    b.addEventListener("click", () => {
      const copy = svg.cloneNode(true);
      copy.style.width = natural * 1.25 + "px";
      zoomBody.replaceChildren(copy);
      zoom.showModal();
    });
    $("figcaption", f).after(b);
    check();
    addEventListener("resize", check);
  });

  // Checklists that remember
  $$(".checklist").forEach((list) => {
    const key = "check-" + list.dataset.key;
    const items = $$(":scope > li", list);
    const label = (li) => li.textContent.trim();
    const done = new Set(store.get(key, []));
    const count = make("span");
    count.setAttribute("role", "status");
    const boxes = items.map((li) => {
      const name = label(li);
      const box = make("input", { type: "checkbox", checked: done.has(name) });
      const span = make("span"); span.append(...li.childNodes);
      li.append(make("label", {}, box, span));
      box.addEventListener("change", () => { box.checked ? done.add(name) : done.delete(name); save(); });
      return box;
    });
    const save = () => {
      store.set(key, [...done]);
      count.textContent = `${boxes.filter((b) => b.checked).length} of ${boxes.length} checked`;
    };
    const clear = make("button", { type: "button", className: "enlarge", textContent: "Clear" });
    clear.addEventListener("click", () => { boxes.forEach((b) => { b.checked = false; }); done.clear(); save(); });
    list.after(make("p", { className: "checked" }, count, clear));
    save();
  });

  // Glossary definitions on hover and focus
  let pop, timer;
  const hide = () => { pop?.remove(); pop = null; };
  const show = async (a) => {
    const terms = await load("glossary").catch(() => null);
    const entry = terms?.[a.dataset.term];
    if (!entry) return;
    hide();
    pop = make("div", { className: "pop", id: "pop" });
    pop.setAttribute("role", "tooltip");
    const text = make("span"); text.innerHTML = entry[1];       // our own build output
    pop.append(make("b", { textContent: entry[0] }), text);
    document.body.append(pop);
    a.setAttribute("aria-describedby", "pop");
    const r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight;
    pop.style.left = Math.max(12, Math.min(r.left, innerWidth - w - 16)) + scrollX + "px";
    pop.style.top = (r.bottom + h + 12 > innerHeight && r.top > h + 70 ? r.top - h - 8 : r.bottom + 8) + scrollY + "px";
    pop.addEventListener("mouseenter", () => clearTimeout(timer));
    pop.addEventListener("mouseleave", () => { timer = setTimeout(hide, 150); });
  };
  $$(".term").forEach((a) => {
    a.addEventListener("mouseenter", () => { clearTimeout(timer); timer = setTimeout(() => show(a), 180); });
    a.addEventListener("mouseleave", () => { clearTimeout(timer); timer = setTimeout(hide, 200); });
    a.addEventListener("focus", () => show(a));
    a.addEventListener("blur", hide);
  });

  // Search
  const dialog = make("dialog", { className: "search" });
  dialog.setAttribute("aria-label", "Search the book");
  const input = make("input", { type: "search", placeholder: "Search the whole book", autocomplete: "off" });
  input.setAttribute("aria-label", "Search the whole book");
  const results = make("ul", { className: "results" });
  results.setAttribute("aria-live", "polite");
  const form = make("form", {}, input, make("button", { type: "button", textContent: "Close", onclick: () => dialog.close() }));
  dialog.append(form, results);
  document.body.append(dialog);
  const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // The book is in British English with settled compounds; readers type both
  const british = (w) => ({ reranking: "re-ranking", rerank: "re-rank", reranker: "re-rank", behavior: "behaviour",
    tokenizer: "tokeniser", modeling: "modelling", defense: "defence", license: "licence", labeled: "labelled", labeling: "labelling",
    summarizer: "summaris", judgment: "judgement", center: "centre", color: "colour" })[w]
    || w.replace(/(\w{3})iz(e|es|ed|er|ing|ation|ations)$/, "$1is$2").replace(/behavior/, "behaviour");
  const run = async () => {
    const words = input.value.toLowerCase().split(/\s+/).filter((w) => w.length > 1).map(british);
    if (!words.length) return results.replaceChildren();
    let index;
    try { index = await load("search"); }
    catch { return results.replaceChildren(make("li", {}, make("p", { textContent: "The search index could not be loaded. Check your connection and try again." }))); }
    const phrase = words.join(" ");
    const hits = [];
    for (const [url, title, section, text] of index) {
      const head = (title + " " + section).toLowerCase(), body = text.toLowerCase();
      let score = 0;
      for (const w of words) {
        const inHead = head.includes(w), n = body.split(w).length - 1;
        if (!inHead && !n) { score = 0; break; }
        score += (inHead ? 8 : 0) + Math.min(n, 6);
      }
      if (!score) continue;
      if (words.length > 1 && body.includes(phrase)) score += 10;
      if (words.length > 1 && head.includes(phrase)) score += 20;
      hits.push([score, url, title, section, text]);
    }
    hits.sort((a, b) => b[0] - a[0]);
    const mark = new RegExp("(" + words.map(escape).join("|") + ")", "gi");
    const lit = (s) => s.split(mark).map((x, i) => (i % 2 ? make("mark", { textContent: x }) : x));
    results.replaceChildren(...hits.slice(0, 40).map(([, url, title, section, text]) => {
      const low = text.toLowerCase();
      let at = low.indexOf(phrase); if (at < 0) at = Math.max(0, ...words.map((w) => low.indexOf(w)));
      const from = Math.max(0, at - 70);
      const cut = (from ? "\u2026" : "") + text.slice(from, from + 190) + "\u2026";
      const a = make("a", { href: url }, make("b", {}, ...lit(section || title)),
        make("small", { textContent: section ? title : "" }), make("small", {}, ...lit(cut)));
      a.addEventListener("click", () => dialog.close());
      return make("li", {}, a);
    }));
    if (!hits.length) results.append(make("li", {}, make("p", { textContent: "No section contains all of these words. Try fewer, or a shorter form of one." })));
  };
  let wait;
  input.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(run, 120); });
  // Enter must open a result for what is in the box now, not for the last pause
  form.addEventListener("submit", async (e) => { e.preventDefault(); clearTimeout(wait); await run(); $("a", results)?.click(); });
  dialog.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); dialog.close(); return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const all = $$("a", results), i = all.indexOf(document.activeElement);
    e.preventDefault();
    (e.key === "ArrowDown" ? all[Math.min(i + 1, all.length - 1)] : i > 0 ? all[i - 1] : input)?.focus();
  });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  const open = () => { toggle(false); hide(); dialog.showModal(); input.select(); load("search").catch(() => {}); };
  $(".find").addEventListener("click", open);
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") { hide(); toggle(false); }
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.target.closest("input, textarea, select, dialog")) { e.preventDefault(); open(); }
  });

  // Report a mistake: the corner button, or Ctrl+Enter with the text selected
  const to = document.documentElement.dataset.report;
  const byMail = to.includes("@") && !to.startsWith("https:");
  const reportBox = make("dialog", { className: "report" });
  reportBox.setAttribute("aria-labelledby", "report-title");
  const quote = make("blockquote");
  const note = make("textarea", { rows: 4, maxLength: 1500, required: true });
  const status = make("p", { className: "report-status" });
  status.setAttribute("role", "status");
  const send = make("button", { type: "submit", className: "button",
    textContent: to ? (byMail ? "Write the e-mail" : "Open the report form") : "Copy the report" });
  const reportForm = make("form", {},
    make("h2", { id: "report-title", textContent: "Report a mistake" }), quote,
    make("label", {}, "What is wrong, and what should it say?", note), status,
    make("div", { className: "actions" }, send,
      make("button", { type: "button", textContent: "Cancel", onclick: () => reportBox.close() })));
  reportBox.append(reportForm);
  const reportButton = make("button", { type: "button", className: "report-open", title: "Select the text first to quote it (Ctrl+Enter)" },
    "Report a mistake ", make("kbd", { textContent: "Ctrl+Enter" }));
  reportButton.setAttribute("aria-keyshortcuts", "Control+Enter Meta+Enter");
  document.body.append(reportButton, reportBox);
  let place = "", quoted = "";
  const openReport = () => {
    const s = getSelection();
    quoted = s.toString().replace(/\s+/g, " ").trim().slice(0, 400);
    // The nearest heading above the selection, or above the middle of the screen
    const at = quoted && s.rangeCount ? s.getRangeAt(0).getBoundingClientRect().top : innerHeight / 2;
    const heading = $$("main h1, main h2[id], main h3[id]").filter((h) => h.getBoundingClientRect().top <= at + 1).pop() || $("h1");
    place = heading.textContent.replace(/#$/, "").replace(/\s+/g, " ").trim();
    const title = $("h1").textContent;
    if (place !== title) place = title + ", " + place;
    place += ` (${location.pathname.split("/").pop() || "index.html"}${heading.id ? "#" + heading.id : ""})`;
    quote.replaceChildren(make("small", { textContent: place }), quoted ? "\u201c" + quoted + "\u201d" : "");
    status.textContent = quoted ? "" : "Tip: select the wrong text before you open this, and it is quoted for you.";
    hide(); toggle(false);
    reportBox.showModal();
    note.focus();
  };
  // A mouse press would clear the selection before the click arrives.
  reportButton.addEventListener("mousedown", (e) => e.preventDefault());
  reportButton.addEventListener("click", openReport);
  reportBox.addEventListener("click", (e) => { if (e.target === reportBox) reportBox.close(); });
  reportForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = "Mistake: " + place.replace(/ \([^)]*\)$/, "").slice(0, 120);
    const body = `Where: ${place}\n${quoted ? `Text: "${quoted}"\n` : ""}\n${note.value.trim()}\n`;
    const q = encodeURIComponent;
    if (byMail) location.href = `mailto:${to}?subject=${q(title)}&body=${q(body)}`;
    else if (to) window.open(`${to}?title=${q(title)}&body=${q(body)}`, "_blank", "noopener");
    else {
      try { await navigator.clipboard.writeText(title + "\n" + body); status.textContent = "Copied. Send it to the author in the way you received this book."; }
      catch { note.value = body; note.select(); status.textContent = "Copying is blocked here. The report is selected above: copy it by hand."; }
      return;
    }
    note.value = "";
    reportBox.close();
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
    if (reportBox.open) { e.preventDefault(); reportForm.requestSubmit(); }
    // On a link or a button the keys keep their usual meaning, such as a new tab
    else if (!$("dialog[open]") && !e.target.closest("a, button, summary, input, select, textarea")) { e.preventDefault(); openReport(); }
  });

  // Print with the hidden parts open
  addEventListener("beforeprint", () => $$(".reveal").forEach((d) => { d.open = true; }));

  // Panels ------------------------------------------------------------------
  const number = (label, value, props = {}) => {
    const i = make("input", { type: "number", value, min: 0, ...props });
    return [make("label", {}, label, i), i];
  };
  const pct = (x, d = 1) => (100 * x).toFixed(d) + "%";
  const out = (...kids) => { const o = make("output"); o.append(...kids); return o; };

  const wilson = (k, n, z = 1.96) => {
    const p = k / n, s = 1 + z * z / n, c = (p + z * z / (2 * n)) / s;
    const h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / s;
    return [Math.max(0, c - h), Math.min(1, c + h)];
  };
  // Exact two-sided McNemar test: could the changed cases be coin flips?
  const mcnemar = (b, c) => {
    const n = b + c; if (!n) return 1;
    let term = 0.5 ** n, sum = 0;
    if (term === 0) { const z = (Math.abs(b - c) - 1) / Math.sqrt(n); return z > 5 ? 0 : Math.min(1, 2 * Math.exp(-0.717 * z - 0.416 * z * z)); }
    for (let i = 0; i <= Math.min(b, c); i++) { sum += term; term = term * (n - i) / (i + 1); }
    return Math.min(1, 2 * sum);
  };

  const panels = {
    samples(el) {
      const [lk, k] = number("Cases passed", 45), [ln, n] = number("Cases run", 50, { min: 1 });
      const [lb, b] = number("Fixed by the candidate", 12), [lc, c] = number("Broken by the candidate", 9);
      const one = out(), two = out();
      const update = () => {
        const N = Math.max(1, Math.round(+n.value || 1)), K = Math.min(N, Math.max(0, Math.round(+k.value || 0)));
        const [lo, hi] = wilson(K, N);
        const i = make("i"), m = make("b"), scale = make("div", { className: "scale" }, i, m);
        i.style.left = pct(lo, 2); i.style.width = pct(hi - lo, 2); m.style.left = `calc(${pct(K / N, 2)} - 1px)`;
        one.replaceChildren(make("span", { className: "big", textContent: `Measured ${pct(K / N)}. The true rate is plausibly ${pct(lo)} to ${pct(hi)}.` }),
          scale, make("span", { className: "ends" }, make("span", { textContent: "0%" }), make("span", { textContent: "100%" })),
          K === N ? `No failures in ${N} cases still allows a failure rate of up to about ${pct(Math.min(1, 3 / N), N > 300 ? 2 : 1)} (the one-sided rule of three; the range above is two-sided and so a little wider).` : "");
        const B = Math.max(0, Math.round(+b.value || 0)), C = Math.max(0, Math.round(+c.value || 0)), p = mcnemar(B, C);
        two.replaceChildren(make("span", { className: "big", textContent: p < 0.05
          ? `A real difference is likely: chance alone would do this about ${p < 0.001 ? "less than 1 time in 1,000" : Math.round(p * 1000) / 10 + "% of the time"}.`
          : `Not enough evidence: chance alone would do this about ${Math.round(p * 100)}% of the time.` }));
      };
      el.append(make("h3", { textContent: "Try it: what can your sample show?" }),
        make("div", { className: "fields" }, lk, ln), one,
        make("h3", { textContent: "Two prompts, same cases" }),
        make("div", { className: "fields" }, lb, lc), two);
      el.addEventListener("input", update); update();
    },
    budget(el) {
      const spec = [["Context limit", 128000], ["Instructions and schema", 7000], ["Tool definitions", 4000],
        ["Conversation", 12000], ["Current request", 1000], ["Reasoning and answer", 24000], ["Safety buffer", 10000], ["Average chunk", 600]];
      const f = spec.map(([l, v]) => number(l, v, { step: 100 }));
      const result = out();
      const update = () => {
        const v = f.map(([, i]) => Math.max(0, +i.value || 0)), used = v.slice(1, 7).reduce((a, x) => a + x, 0), free = v[0] - used;
        const stack = make("div", { className: "stack" });
        if (free >= 0) { v.slice(1, 7).forEach((x, j) => { const i = make("i", { title: `${spec[j + 1][0]}: ${x.toLocaleString("en-GB")}` }); i.style.width = pct(x / (v[0] || 1), 2); stack.append(i); });
          const i = make("i", { className: "free", title: "Evidence" }); i.style.width = pct(free / (v[0] || 1), 2); stack.append(i); }
        result.replaceChildren(stack, make("span", { className: free < 0 ? "big warn" : "big", textContent: free < 0
          ? `Over the limit by ${(-free).toLocaleString("en-GB")} tokens before any evidence is added.`
          : `${free.toLocaleString("en-GB")} tokens left for evidence${v[7] ? `, about ${Math.floor(free / v[7]).toLocaleString("en-GB")} chunks` : ""}.` }),
          free < 0 ? "" : " That is what fits. What helps is usually much less.");
      };
      el.append(make("h3", { textContent: "Try it: what is left for evidence?" }), make("div", { className: "fields" }, ...f.map(([l]) => l)), result);
      el.addEventListener("input", update); update();
    },
    sampling(el) {
      const tokens = [["billing", 3.2], ["account", 2.4], ["technical", 1.5], ["security", 0.6], ["other", -0.4]];
      const range = (label, min, max, step, value) => { const i = make("input", { type: "range", min, max, step, value }), s = make("span"); return [make("label", {}, label + " ", s, i), i, s]; };
      const [lt, t, ts] = range("Temperature", 0.1, 2, 0.1, 1), [lp, p, ps] = range("Top-p", 0.1, 1, 0.05, 1);
      const bars = make("output", { className: "bars" });
      const update = () => {
        ts.textContent = (+t.value).toFixed(1); ps.textContent = (+p.value).toFixed(2);
        const e = tokens.map(([, l]) => Math.exp(l / t.value)), sum = e.reduce((a, x) => a + x, 0);
        let run = 0; const keep = e.map((x) => { const k = run < +p.value - 1e-9; run += x / sum; return k; });
        const kept = e.reduce((a, x, i) => a + (keep[i] ? x : 0), 0);
        bars.replaceChildren(...tokens.flatMap(([name], i) => {
          const q = keep[i] ? e[i] / kept : 0, bar = make("i"); bar.style.width = pct(q, 1);
          return [make("span", { textContent: name, className: keep[i] ? "" : "cut" }), bar, make("span", { textContent: keep[i] ? pct(q) : "cut" })];
        }));
      };
      el.append(make("h3", { textContent: "Try it: temperature and top-p on one token" }),
        "Five possible next tokens with fixed scores. Temperature changes the shape; top-p cuts the tail.",
        make("div", { className: "fields" }, lt, lp), bars);
      el.addEventListener("input", update); update();
    },
  };
  $$(".widget").forEach((el) => panels[el.dataset.widget]?.(el));
})();
