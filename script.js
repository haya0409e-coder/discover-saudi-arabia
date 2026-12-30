/* =========================================================
   SAUDI AI EXPERIENCE — script.js
   1. Config & helpers          7. AI Trip Planner
   2. Language (AR / EN)        8. Mood match
   3. Navigation                9. Events + filters
   4. Scroll reveal & counters 10. Interactive map
   5. Load data (JSON)         11. Gallery
   6. Render sections          12. AI chat assistant
   ========================================================= */

/* ---------- 1. CONFIG ----------
   AI works locally out of the box (a smart rule-based engine).
   To use a real AI model later, run the small backend in /server and set
   endpoint to "http://localhost:3000/api". NEVER put an API key in this file. */
const AI_CONFIG = {
  endpoint: null, // e.g. "http://localhost:3000/api"
};

let DATA = null;          // filled from destinations.json
let lastPrefs = null;     // last planner answers
let lastPlan = null;      // last generated plan
let excluded = [];        // destinations skipped by "Regenerate"

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Image with a graceful fallback: if the photo is missing, show a sand gradient + label
function imgBox(src, label, extraClass = "") {
  return `<div class="img-box ${extraClass}" data-label="${label}">
            <img src="${src}" alt="${label}" loading="lazy" onerror="this.parentElement.classList.add('missing')">
          </div>`;
}

function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2600);
}

function safeStorage(action, key, value) {
  try {
    if (action === "get") return JSON.parse(localStorage.getItem(key));
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) { return null; }
}

/* ---------- 2. LANGUAGE ---------- */
const I18N = {
  ar: {
    "nav.home": "الرئيسية", "nav.explore": "استكشف", "nav.planner": "مخطط الرحلات",
    "nav.destinations": "الوجهات", "nav.events": "الفعاليات", "nav.about": "من نحن", "nav.cta": "✨ خطط رحلتك",
    "hero.kicker": "أهلًا بك في السعودية",
    "hero.title": "اكتشف السعودية <span>بطريقة تناسبك</span>",
    "hero.sub": "رحلتك. اهتماماتك. تجربتك السعودية.",
    "hero.desc": "تجربة سياحية مصممة حسب شخصيتك واهتماماتك ووقتك.",
    "hero.btn1": "✨ خطط رحلتي", "hero.btn2": "استكشف السعودية",
    "stats.regions": "منطقة", "stats.dest": "وجهة", "stats.exp": "تجربة", "stats.events": "فعالية",
    "cta.title": "ما تعرف من وين تبدأ؟", "cta.text": "جاوب على 6 أسئلة سريعة ونبني لك رحلة يوم بيوم.",
    "cta.btn": "ابدأ التخطيط ←",
    "explore.eyebrow": "الوجهات", "explore.title": "استكشف السعودية",
    "explore.desc": "من التراث العريق إلى وجهات المستقبل، اكتشف التجارب التي تجعل السعودية فريدة.",
    "planner.eyebrow": "مخطط الرحلات", "planner.title": "خطط رحلتك في السعودية",
    "planner.desc": "أخبرنا بما تحب، وسنصمم التجربة حولك.",
  },
  en: {} // filled automatically from the original HTML text
};

function setLanguage(lang) {
  const html = document.documentElement;
  html.lang = lang;
  html.dir = lang === "ar" ? "rtl" : "ltr";
  $$("[data-i18n]").forEach(el => {
    const key = el.dataset.i18n;
    if (!I18N.en[key]) I18N.en[key] = el.innerHTML;           // remember English
    el.innerHTML = (I18N[lang] && I18N[lang][key]) || I18N.en[key];
  });
  $$(".lang-btn").forEach(b => b.classList.toggle("active", b.dataset.lang === lang));
  safeStorage("set", "lang", lang);
}

/* ---------- 3. NAVIGATION ---------- */
function initNav() {
  const navbar = $("#navbar");
  const links = $("#navLinks");
  const toggle = $("#menuToggle");

  const onScroll = () => navbar.classList.toggle("scrolled", window.scrollY > 60);
  window.addEventListener("scroll", onScroll);
  onScroll();

  toggle.addEventListener("click", () => {
    links.classList.toggle("open");
    toggle.classList.toggle("open");
    navbar.classList.toggle("menu-open");
  });
  $$("a", links).forEach(a => a.addEventListener("click", () => {
    links.classList.remove("open");
    toggle.classList.remove("open");
    navbar.classList.remove("menu-open");
  }));

  // highlight the link of the section on screen
  const sections = $$("section[id]");
  const spy = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        $$("a", links).forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
      }
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach(s => spy.observe(s));

  $$(".lang-btn").forEach(b => b.addEventListener("click", () => setLanguage(b.dataset.lang)));
}

/* ---------- 4. SCROLL REVEAL & COUNTERS ---------- */
const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add("visible");
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.12 });

function observeReveals() {
  $$(".reveal:not(.visible)").forEach(el => revealObserver.observe(el));
}

function initCounters() {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const target = +el.dataset.target;
      const suffix = el.dataset.suffix || "";
      const start = performance.now();
      const step = now => {
        const p = Math.min((now - start) / 1600, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))) + suffix;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      io.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$(".counter").forEach(c => io.observe(c));
}

/* ---------- 5. LOAD DATA ---------- */
async function loadData() {
  const res = await fetch("destinations.json");
  if (!res.ok) throw new Error("Could not load destinations.json");
  return res.json();
}

const getDest = id => DATA.destinations.find(d => d.id === id);

/* ---------- 6. RENDER SECTIONS ---------- */
function makeChips(container, items, onSelect) {
  container.innerHTML = items.map((it, i) =>
    `<button class="chip ${i === 0 ? "active" : ""}" data-value="${it}">${it}</button>`).join("");
  container.addEventListener("click", e => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    $$(".chip", container).forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    onSelect(chip.dataset.value);
  });
}

function renderDestinations(filter = "All") {
  const list = DATA.destinations.filter(d => filter === "All" || d.categories.includes(filter));
  $("#destGrid").innerHTML = list.map(d => `
    <article class="dest-card reveal" tabindex="0" data-id="${d.id}">
      ${imgBox(d.image, d.name)}
      ${d.status ? `<span class="badge-status">${d.status.split("—")[0].trim()}</span>` : ""}
      <div class="dest-body">
        <span class="dest-type">${d.experienceType}</span>
        <h3>${d.name}<small>${d.nameAr}</small></h3>
        <p>${d.description}</p>
        <span class="dest-link">Explore →</span>
      </div>
    </article>`).join("");
  observeReveals();
}

function initDestinations() {
  makeChips($("#destFilters"), ["All", "Culture", "Nature", "Adventure", "Beach", "Luxury", "Wellness"], renderDestinations);
  renderDestinations();
  // clicking a card jumps to its section (AlUla, Red Sea, AMAALA) or shows it on the map
  $("#destGrid").addEventListener("click", e => {
    const card = e.target.closest(".dest-card");
    if (!card) return;
    const id = card.dataset.id;
    if (["alula", "redsea", "amaala"].includes(id)) $("#" + id).scrollIntoView();
    else { showOnMap(id); $("#destinations").scrollIntoView(); }
  });
}

function initAlula() {
  const renderPlaces = (cat = "All") => {
    $("#alulaPlaces").innerHTML = DATA.alula.places
      .filter(p => cat === "All" || p.category === cat)
      .map(p => `
        <article class="place-card reveal">
          ${imgBox(p.image, p.name)}
          <div class="pc-body"><span>${p.category}</span><h4>${p.name}</h4><p>${p.description}</p></div>
        </article>`).join("");
    observeReveals();
  };
  makeChips($("#alulaFilters"), ["All", ...DATA.alula.categories], renderPlaces);
  renderPlaces();

  $("#exploreAlulaBtn").addEventListener("click", e => {
    e.preventDefault();
    $("#alulaPlaces").scrollIntoView({ block: "start" });
  });

  const alulaEvents = DATA.events.filter(ev => ev.region === "AlUla");
  $("#alulaEvents").innerHTML = alulaEvents.map(ev =>
    `<div class="mini-event"><small>${ev.dateText}</small><h4>${ev.name}</h4><span class="muted">${ev.category}</span></div>`
  ).join("");
}

function initRedSea() {
  $("#redseaPlaces").innerHTML = DATA.redSea.places.map(p => `
    <article class="sea-card">
      ${imgBox(p.image, p.name)}
      <div class="sc-body"><h4>${p.name}</h4><p>${p.description}</p></div>
    </article>`).join("");

  $("#redseaExperiences").innerHTML = DATA.redSea.experiences.map(x => `
    <div class="exp-card reveal">
      ${imgBox(x.image, x.name)}
      <span><i>${x.icon}</i>${x.name}</span>
    </div>`).join("");
}

function initAmaala() {
  $("#amaalaPillars").innerHTML = DATA.amaala.pillars
    .map(p => `<div class="pillar"><i>${p.icon}</i>${p.name}</div>`).join("");
  const h = DATA.amaala.highlight;
  $("#tripleBay").innerHTML = `<h4>${h.name}</h4><p>${h.description}</p>`;
}

/* ---------- 7. AI TRIP PLANNER ---------- */
function initPlanner() {
  const form = $("#plannerForm");

  // option buttons: single choice or multi choice
  $$(".options", form).forEach(group => {
    group.addEventListener("click", e => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (group.classList.contains("single")) {
        $$("button", group).forEach(b => b.classList.remove("selected"));
        btn.classList.add("selected");
        if (group.dataset.name === "season") $("#travelDate").value = "";
      } else {
        btn.classList.toggle("selected");
      }
      updateProgress();
    });
  });
  $("#travelDate").addEventListener("change", () => {
    $$('[data-name="season"] button').forEach(b => b.classList.remove("selected"));
    updateProgress();
  });

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const prefs = readPrefs();
    if (!prefs.interests.length || !prefs.days || !prefs.budget) {
      $("#formError").textContent = "Please choose at least an experience type, number of days and a budget.";
      return;
    }
    $("#formError").textContent = "";
    excluded = [];
    lastPrefs = prefs;
    await generate(prefs);
  });
}

function readPrefs() {
  const pick = name => $$(`[data-name="${name}"] .selected`).map(b => b.dataset.value);
  const date = $("#travelDate").value;
  const seasonMonth = { winter: 1, spring: 4, summer: 7, autumn: 10 };
  const season = pick("season")[0];
  return {
    interests: pick("interests"),
    days: +pick("days")[0] || 0,
    budget: pick("budget")[0],
    companions: pick("companions")[0] || "solo",
    month: date ? new Date(date).getMonth() + 1 : (season ? seasonMonth[season] : null),
    weather: pick("weather")[0] || "any",
  };
}

function updateProgress() {
  const p = readPrefs();
  const answered = [p.interests.length, p.days, p.budget,
    $('[data-name="companions"] .selected'), p.month, $('[data-name="weather"] .selected')].filter(Boolean).length;
  $("#progressBar").style.width = (answered / 6) * 100 + "%";
}

async function generate(prefs) {
  $("#plannerForm").hidden = true;
  $("#plannerResult").hidden = true;
  $("#aiLoading").hidden = false;
  $("#aiLoading").scrollIntoView({ block: "center" });

  const [plan] = await Promise.all([
    askAI("plan", { prefs, exclude: excluded }).catch(() => localPlanner(prefs, excluded)),
    new Promise(r => setTimeout(r, 1800)) // let the loading animation play
  ]);

  lastPlan = plan;
  $("#aiLoading").hidden = true;
  renderPlan(plan, prefs);
}

/* The local "AI" engine: scores every destination against the user's answers */
function scoreDestination(d, prefs) {
  let score = 0;
  prefs.interests.forEach(i => { if (d.categories.includes(i)) score += 3; });
  score += d.budget.includes(prefs.budget) ? 2 : -3;

  if (prefs.month) score += d.bestMonths.includes(prefs.month) ? 3 : -4;

  if (prefs.weather === "cool") score += d.climate === "cool" ? 3 : d.climate === "warm" ? -2 : 0;
  if (prefs.weather === "warm") score += d.climate === "warm" ? 3 : d.climate === "cool" ? -2 : 0;

  if (prefs.companions === "couple" && d.categories.includes("Luxury")) score += 1;
  if (prefs.companions === "family" && ["riyadh", "qiddiya", "jeddah", "taif"].includes(d.id)) score += 1;
  if (prefs.companions === "friends" && d.categories.includes("Adventure")) score += 1;
  if (d.status) score -= 1; // still in development
  return score;
}

function localPlanner(prefs, exclude = []) {
  const ranked = DATA.destinations
    .filter(d => !exclude.includes(d.id))
    .map(d => ({ d, score: scoreDestination(d, prefs) }))
    .sort((a, b) => b.score - a.score);

  const main = ranked[0].d;
  const second = ranked[1] && ranked[1].d;

  // sort each time-slot pool so experiences matching the user's interests come first
  const pools = dest => {
    const byMatch = (a, b) => (prefs.interests.includes(b.category) ? 1 : 0) - (prefs.interests.includes(a.category) ? 1 : 0);
    return ["morning", "afternoon", "evening"].map(t => dest.experiences.filter(x => x.time === t).sort(byMatch));
  };

  const days = [];
  const mainPools = pools(main);
  const mainDays = Math.min(prefs.days, Math.max(...mainPools.map(p => p.length)));
  for (let i = 0; i < mainDays; i++) {
    days.push({ destination: main.name, items: mainPools.map(p => p[i % p.length]) });
  }
  if (days.length < prefs.days && second) {
    const secPools = pools(second);
    for (let i = 0; days.length < prefs.days; i++) {
      days.push({ destination: second.name, items: secPools.map(p => p[i % p.length]) });
    }
  }

  const matched = prefs.interests.filter(i => main.categories.includes(i));
  return {
    destinationId: main.id,
    destination: main.name,
    image: main.image,
    style: (matched.length ? matched : main.categories.slice(0, 3)).slice(0, 3).join(" + "),
    why: `${main.name} matches ${matched.length ? matched.join(", ").toLowerCase() : "your travel style"}` +
         (prefs.month ? ` and is a great choice in ${MONTHS[prefs.month - 1]}` : "") + ".",
    days,
    extra: days.some(d => d.destination !== main.name) ? second.name : null,
  };
}

function renderPlan(plan, prefs) {
  const box = $("#plannerResult");
  const moodForImage = DATA.moods.find(m => m.destination === plan.destinationId);
  const heroImg = moodForImage ? moodForImage.aiImage : plan.image;

  box.innerHTML = `
    <div class="result-hero">
      ${imgBox(heroImg, plan.destination)}
      <div class="result-hero-text">
        <span class="ai-tag">✨ Made for you by AI</span>
        <h3>Your ${prefs.days}-Day Saudi Experience</h3>
        <p>${plan.destination}${plan.extra ? " + " + plan.extra : ""} • ${plan.style}</p>
      </div>
    </div>

    <div class="personal">
      <div><small>Your destination</small><strong>${plan.destination}${plan.extra ? " + " + plan.extra : ""}</strong></div>
      <div><small>Your travel style</small><strong>${plan.style}</strong></div>
      <div><small>Your budget</small><strong style="text-transform:capitalize">${prefs.budget}</strong></div>
      <div><small>Traveling</small><strong style="text-transform:capitalize">${prefs.companions}</strong></div>
      <div><small>When</small><strong>${prefs.month ? MONTHS[prefs.month - 1] : "Flexible"}</strong></div>
    </div>
    <p class="why">💡 <b>Why?</b> ${plan.why}</p>

    <div class="days">
      ${plan.days.map((day, i) => `
        <div class="day">
          <h4>Day ${i + 1} <small style="font-family:var(--font-en);font-size:.8rem;opacity:.6">— ${day.destination}</small></h4>
          <div class="day-items">
            ${day.items.map(x => `
              <div class="day-item">
                ${imgBox(x.image, x.name)}
                <div class="di-body"><small>${x.time}</small><p>${x.name}</p></div>
              </div>`).join("")}
          </div>
        </div>`).join("")}
    </div>

    <div class="result-actions">
      <button class="btn btn-gold" id="saveBtn">❤️ Save Experience</button>
      <button class="btn btn-outline" id="shareBtn">📤 Share</button>
      <button class="btn btn-outline" id="regenBtn">🔄 Regenerate</button>
      <button class="btn btn-outline" id="editBtn">✏️ Edit answers</button>
    </div>`;

  box.hidden = false;
  box.scrollIntoView({ block: "start" });

  $("#saveBtn").onclick = () => {
    const saved = safeStorage("get", "savedExperiences") || [];
    saved.push({ ...plan, savedAt: new Date().toISOString() });
    safeStorage("set", "savedExperiences", saved);
    toast("❤️ Experience saved");
  };
  $("#shareBtn").onclick = async () => {
    const text = `My ${prefs.days}-day Saudi experience: ` +
      plan.days.map((d, i) => `Day ${i + 1}: ${d.items.map(x => x.name).join(", ")}`).join(" | ");
    const copy = async () => {
      try { await navigator.clipboard.writeText(text); toast("📋 Copied to clipboard"); }
      catch { toast("Could not copy. Please try again."); }
    };
    if (!navigator.share) return copy();
    try { await navigator.share({ title: "Saudi AI Experience", text }); }
    catch (e) { if (e.name !== "AbortError") copy(); } // share blocked → copy instead
  };
  $("#regenBtn").onclick = () => {
    excluded.push(plan.destinationId);
    if (excluded.length >= DATA.destinations.length - 1) excluded = [];
    generate(lastPrefs);
  };
  $("#editBtn").onclick = () => {
    box.hidden = true;
    $("#plannerForm").hidden = false;
    $("#plannerForm").scrollIntoView({ block: "start" });
  };
}

/* Sends a request to YOUR backend (never directly to the AI provider).
   If no backend is set, it throws → the local engine is used instead. */
async function askAI(type, payload) {
  if (!AI_CONFIG.endpoint) throw new Error("No AI backend configured");
  const res = await fetch(`${AI_CONFIG.endpoint}/${type}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...payload, destinations: DATA.destinations }),
  });
  if (!res.ok) throw new Error("AI request failed");
  return res.json();
}

/* ---------- 8. MOOD MATCH ---------- */
function initMood() {
  const grid = $("#moodGrid");
  grid.innerHTML = DATA.moods.map(m =>
    `<button class="mood-btn" data-id="${m.id}"><i>${m.emoji}</i>${m.label}</button>`).join("");

  grid.addEventListener("click", e => {
    const btn = e.target.closest(".mood-btn");
    if (!btn) return;
    $$(".mood-btn", grid).forEach(b => b.classList.remove("selected"));
    btn.classList.add("selected");

    const mood = DATA.moods.find(m => m.id === btn.dataset.id);
    const dest = getDest(mood.destination);
    const box = $("#moodResult");
    box.innerHTML = `
      ${imgBox(mood.aiImage, mood.aiTitle)}
      <div class="mood-text">
        <span class="eyebrow">Your Saudi Mood Match</span>
        <h3>${dest.name}</h3>
        <p>${dest.description}</p>
        <div class="why-tags">${mood.why.map(w => `<span>${w}</span>`).join("")}</div>
        <a href="#planner" class="btn btn-gold">✨ Plan a trip here</a>
        <p class="ai-caption">📷 Visual: “${mood.aiTitle}”</p>
      </div>`;
    box.hidden = false;
    // re-trigger the slide-up animation
    box.style.animation = "none"; box.offsetHeight; box.style.animation = "";
  });
}

/* ---------- 9. EVENTS ---------- */
function initEvents() {
  let region = "All";
  const monthSelect = $("#eventMonth");
  MONTHS.forEach((m, i) => monthSelect.insertAdjacentHTML("beforeend", `<option value="${i + 1}">${m}</option>`));

  const icons = { Music: "🎵", Arts: "🎨", Sports: "🏎️", Culture: "🏛️", Food: "🍽️", Nature: "🌿", Entertainment: "🎭" };

  const render = () => {
    const month = monthSelect.value;
    const list = DATA.events
      .filter(ev => region === "All" || ev.region === region)
      .filter(ev => month === "all" || ev.month === +month);

    $("#eventGrid").innerHTML = list.length ? list.map(ev => `
      <article class="event-card">
        ${imgBox(ev.image, ev.name)}
        <div class="event-body">
          <span class="event-cat">${icons[ev.category] || "📍"} ${ev.category}</span>
          <h4>${ev.name}</h4>
          <div class="event-meta"><span>📍 ${ev.location}</span><span>🗓️ ${ev.dateText}</span></div>
        </div>
      </article>`).join("")
      : `<p class="empty">No events found for this filter — try another month or region.</p>`;
  };

  makeChips($("#eventRegionFilters"), ["All", "Riyadh", "Jeddah", "AlUla", "Aseer", "Tabuk", "Red Sea", "Other"], v => { region = v; render(); });
  monthSelect.addEventListener("change", render);
  render();
  $("#eventsNote").innerHTML = `ℹ️ Dates are indicative (last updated ${DATA.meta.lastUpdated}). Always confirm on <a href="https://www.visitsaudi.com" target="_blank" rel="noopener">official sources</a>.`;
}

/* ---------- 10. INTERACTIVE MAP ---------- */
// Simplified outline of Saudi Arabia as [longitude, latitude] points
const SAUDI_OUTLINE = [[34.95,29.36],[36.07,29.19],[36.5,29.5],[36.74,29.87],[37.5,29.9],[37.99,30.5],[37.0,31.5],[39.2,32.16],[40.4,31.95],[42.08,31.1],[44.7,29.18],[46.57,29.1],[47.46,29.0],[47.7,28.53],[48.42,28.55],[48.8,27.69],[49.3,27.46],[49.47,27.11],[50.15,26.69],[50.21,26.28],[50.11,25.94],[50.24,25.61],[50.53,25.33],[50.81,24.75],[51.11,24.56],[51.39,24.63],[51.58,24.25],[51.62,24.01],[52.0,23.0],[55.0,22.5],[55.67,22.0],[55.21,20.0],[52.0,19.0],[49.12,18.62],[48.18,18.17],[47.47,17.12],[47.0,16.95],[46.75,17.28],[46.37,17.23],[45.4,17.33],[45.22,17.43],[44.06,17.41],[43.79,17.32],[43.38,17.58],[43.12,17.09],[43.22,16.67],[42.78,16.35],[42.65,16.77],[42.35,17.08],[42.27,17.47],[41.75,17.83],[41.22,18.67],[40.94,19.49],[40.25,20.17],[39.8,20.34],[39.14,21.29],[39.02,21.99],[39.07,22.58],[38.49,23.69],[38.02,24.08],[37.48,24.29],[37.15,24.86],[37.21,25.08],[36.93,25.6],[36.64,25.83],[36.25,26.57],[35.64,27.38],[35.13,28.06],[34.63,28.06],[34.79,28.61],[34.83,28.96],[34.95,29.36]];

const project = (lng, lat) => [(lng - 33.6) * 29 + 80, (32.8 - lat) * 29];
// which side each label goes on, so close pins don't overlap
const LABEL_SIDE = { amaala: "left", redsea: "left", neom: "left", qiddiya: "left", jeddah: "left" };

function initMap() {
  const svg = $("#saudiMap");
  const outline = SAUDI_OUTLINE.map(([lng, lat]) => project(lng, lat).join(",")).join(" ");

  const pins = DATA.destinations.map(d => {
    const [x, y] = project(d.coords.lng, d.coords.lat);
    const left = LABEL_SIDE[d.id] === "left";
    return `<g class="pin" data-id="${d.id}" tabindex="0">
      <circle class="pulse" cx="${x}" cy="${y}" r="7"></circle>
      <circle class="dot" cx="${x}" cy="${y}" r="7"></circle>
      <text x="${left ? x - 12 : x + 12}" y="${y + 4}" text-anchor="${left ? "end" : "start"}">${d.name}</text>
    </g>`;
  }).join("");

  svg.innerHTML = `
    <polygon class="map-land" points="${outline}"></polygon>
    <text class="map-sea" x="150" y="330" transform="rotate(55 150 330)">Red Sea</text>
    <text class="map-sea" x="600" y="150">Arabian Gulf</text>
    ${pins}`;

  svg.addEventListener("click", e => {
    const pin = e.target.closest(".pin");
    if (pin) showOnMap(pin.dataset.id);
  });
  svg.addEventListener("keydown", e => {
    const pin = e.target.closest(".pin");
    if (pin && e.key === "Enter") showOnMap(pin.dataset.id);
  });
}

function showOnMap(id) {
  const d = getDest(id);
  $$(".pin").forEach(p => p.classList.toggle("active", p.dataset.id === id));
  $("#mapInfo").innerHTML = `
    ${imgBox(d.image, d.name)}
    <h3>${d.name} <small style="font-family:var(--font-ar);font-size:1rem;opacity:.6">${d.nameAr}</small></h3>
    <p class="tags">${d.mapTags}</p>
    <p>${d.description}</p>
    <p><b>Best months:</b> ${d.bestMonths.map(m => MONTHS[m - 1]).join(", ")}</p>
    <a href="#planner" class="btn btn-dark btn-sm">✨ Plan a trip here</a>`;
}

/* ---------- 11. GALLERY ---------- */
function initGallery() {
  const render = (cat = "All") => {
    $("#galleryGrid").innerHTML = DATA.gallery
      .filter(g => cat === "All" || g.category === cat)
      .map(g => `
        <figure class="g-item">
          ${imgBox(g.image, g.title)}
          <figcaption><small>${g.category}</small>${g.title}</figcaption>
        </figure>`).join("");
  };
  makeChips($("#galleryFilters"), ["All", "Desert", "Mountains", "Sea", "Heritage", "Luxury", "Food", "Adventure", "Architecture"], render);
  render();
}

/* ---------- 12. AI CHAT ASSISTANT ---------- */
const KEYWORDS = {
  Nature: ["nature", "green", "mountain", "hike", "hiking", "طبيعة", "جبال"],
  Beach: ["beach", "sea", "island", "swim", "snorkel", "dive", "diving", "بحر", "شاطئ"],
  Luxury: ["luxury", "luxurious", "resort", "fancy", "فخم", "فاخر"],
  Adventure: ["adventure", "adventurous", "thrill", "exciting", "مغامرة"],
  Culture: ["culture", "history", "heritage", "museum", "ثقافة", "تاريخ", "تراث"],
  Art: ["art", "gallery", "فن"],
  Food: ["food", "eat", "restaurant", "dining", "أكل", "مطاعم"],
  Wellness: ["relax", "wellness", "spa", "calm", "استرخاء", "هدوء"],
  Camping: ["camp", "camping", "تخييم", "كشتة"],
  Photography: ["photo", "instagram", "تصوير"],
};

function initChat() {
  const chat = $("#chat");
  const body = $("#chatBody");
  const add = (text, who) => {
    const div = document.createElement("div");
    div.className = `msg ${who}`;
    div.innerHTML = text;
    body.appendChild(div);
    body.scrollTop = body.scrollHeight;
    return div;
  };

  $("#chatFab").addEventListener("click", () => {
    chat.hidden = !chat.hidden;
    if (!chat.hidden && !body.children.length) {
      add("Hi! 👋 I'm your <b>Saudi AI Guide</b>. Where would you like to explore?", "bot");
    }
    if (!chat.hidden) $("#chatText").focus();
  });
  $("#chatClose").addEventListener("click", () => (chat.hidden = true));

  const send = async text => {
    if (!text.trim()) return;
    add(text, "user");
    $("#chatText").value = "";
    const typing = add("Thinking…", "bot typing");
    let reply;
    try {
      const r = await askAI("chat", { message: text });
      reply = r.reply;
    } catch {
      await new Promise(r => setTimeout(r, 900));
      reply = localChat(text);
    }
    typing.classList.remove("typing");
    typing.innerHTML = reply;
    body.scrollTop = body.scrollHeight;
  };

  $("#chatForm").addEventListener("submit", e => { e.preventDefault(); send($("#chatText").value); });
  $("#chatSuggest").addEventListener("click", e => { if (e.target.tagName === "BUTTON") send(e.target.textContent); });
}

function localChat(text) {
  const t = text.toLowerCase();
  if (/^(hi|hello|hey|salam|السلام|مرحبا|هلا)/.test(t)) {
    return "Hello! 😊 Tell me how many days you have and what you love (nature, sea, culture, adventure, luxury…).";
  }

  // find a destination the user named
  const named = DATA.destinations.find(d =>
    t.includes(d.name.toLowerCase().replace("the ", "")) || t.includes(d.nameAr));
  const interests = Object.keys(KEYWORDS).filter(k => KEYWORDS[k].some(w => t.includes(w)));
  const daysMatch = t.match(/(\d+)\s*(day|days|يوم|أيام|ايام)/) || (t.includes("weekend") ? [0, 2] : null);
  const days = daysMatch ? Math.min(+daysMatch[1], 5) : 3;

  if (!named && !interests.length) {
    return "I'd love to help! Try something like: <i>“I have 3 days and I love nature”</i> or <i>“a luxury weekend near the Red Sea”</i>.";
  }

  const prefs = {
    interests: interests.length ? interests : named.categories.slice(0, 2),
    days, budget: interests.includes("Luxury") ? "luxury" : "medium",
    companions: "solo", month: null, weather: "any",
  };
  const exclude = named ? DATA.destinations.filter(d => d.id !== named.id).map(d => d.id) : [];
  const plan = localPlanner(prefs, exclude);

  const lines = plan.days.map((d, i) => `<b>Day ${i + 1}:</b> ${d.items.map(x => x.name).join(" → ")}`).join("\n");
  return `✨ I recommend <b>${plan.destination}</b> — ${getDest(plan.destinationId).mapTags}.\n\n${lines}\n\n` +
         `Want more detail? Try the <a href="#planner">journey planner</a>.`;
}

/* ---------- START ---------- */
/* Hero video: fade in when ready, respect "reduce motion" */
function initHeroVideo() {
  const v = $("#heroVideo");
  if (!v) return;
  const show = () => v.classList.add("ready");
  if (v.readyState >= 3) show(); else v.addEventListener("canplay", show, { once: true });
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    v.removeAttribute("autoplay"); v.pause();
  } else {
    v.play().catch(() => {}); // some browsers block autoplay; the poster image stays
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  initHeroVideo();
  initNav();
  initCounters();
  observeReveals();

  try {
    DATA = await loadData();
  } catch (err) {
    console.error(err);
    toast("⚠️ Could not load data. Open the site with Live Server.");
    return;
  }

  // counters use real numbers from the data
  $("#countDest").dataset.target = DATA.destinations.length;
  $("#countExp").dataset.target = DATA.destinations.reduce((n, d) => n + d.experiences.length, 0);
  $("#countEvents").dataset.target = DATA.events.length;

  initDestinations();
  initAlula();
  initRedSea();
  initAmaala();
  initPlanner();
  initMood();
  initEvents();
  initMap();
  initGallery();
  initChat();

  const savedLang = safeStorage("get", "lang");
  if (savedLang === "ar") setLanguage("ar");
});

/* =========================================================
   IMAGE INTERACTIONS (added on top of the existing site)
   - hover overlay with name + CTA
   - subtle 3D tilt + image parallax that follows the mouse
   - click an image card → larger image with its details
   - photo credits (all photos: Wikimedia Commons, free licenses)
   ========================================================= */
const FX = {
  canTilt: window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
           !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  tiltSel: ".dest-card, .place-card, .sea-card, .exp-card, .event-card, .split-media, .g-item",
  zoomSel: ".place-card, .sea-card, .exp-card, .event-card, .g-item, .day-item",
  credits: {},
};

// 1) Add hover overlay (name + CTA), sheen layer and click hint to rendered cards
function enhanceImages(root = document) {
  $$(".place-card, .sea-card, .event-card, .day-item", root).forEach(card => {
    const box = $(".img-box", card);
    if (!box || $(".img-hover", box)) return;
    const name = ($("h4", card) || $("p", card) || {}).textContent || box.dataset.label;
    box.insertAdjacentHTML("beforeend", `<span class="img-hover"><b>${name}</b><i>View details →</i></span>`);
  });
  $$(FX.tiltSel, root).forEach(card => {
    if (!$(".sheen", card)) card.insertAdjacentHTML("beforeend", '<i class="sheen" aria-hidden="true"></i>');
  });
  $$(FX.zoomSel, root).forEach(card => {
    if (card.hasAttribute("data-zoom")) return;
    card.setAttribute("data-zoom", "");
    card.setAttribute("tabindex", "0");
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", "Open " + (($("h4", card) || $("figcaption", card) || $("span", card) || {}).textContent || "image").trim());
  });
}

// re-run whenever the existing code renders new cards (filters, planner result, etc.)
let enhanceQueued = false;
new MutationObserver(() => {
  if (enhanceQueued) return;
  enhanceQueued = true;
  requestAnimationFrame(() => { enhanceQueued = false; enhanceImages(); });
}).observe(document.querySelector("main"), { childList: true, subtree: true });

// 2) Soft tilt + parallax following the mouse (desktop only, max ≈3°)
function initTilt() {
  if (!FX.canTilt) return;
  let current = null, frame = null, last = null;

  const reset = card => {
    card.classList.remove("is-tilting");
    ["--rx", "--ry"].forEach(p => card.style.removeProperty(p));
    $$("img", card).forEach(img => { img.style.removeProperty("--px"); img.style.removeProperty("--py"); });
  };

  document.addEventListener("pointermove", e => {
    const card = e.target.closest && e.target.closest(FX.tiltSel);
    if (current && current !== card) reset(current);
    current = card;
    if (!card) return;
    last = e;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      if (!current) return;
      const r = current.getBoundingClientRect();
      const x = (last.clientX - r.left) / r.width - 0.5;   // -0.5 … 0.5
      const y = (last.clientY - r.top) / r.height - 0.5;
      current.classList.add("is-tilting");
      current.style.setProperty("--ry", (x * 6).toFixed(2) + "deg");
      current.style.setProperty("--rx", (-y * 6).toFixed(2) + "deg");
      current.style.setProperty("--gx", ((x + 0.5) * 100).toFixed(1) + "%");
      current.style.setProperty("--gy", ((y + 0.5) * 100).toFixed(1) + "%");
      $$("img", current).forEach(img => {
        img.style.setProperty("--px", (-x * 14).toFixed(1) + "px");
        img.style.setProperty("--py", (-y * 14).toFixed(1) + "px");
      });
    });
  }, { passive: true });

  document.addEventListener("pointerleave", () => { if (current) reset(current); current = null; });
}

// 3) Lightbox: bigger image + the card's details + the existing "Plan a trip" CTA
function initLightbox() {
  const lb = document.createElement("div");
  lb.className = "lightbox";
  lb.hidden = true;
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.innerHTML = `<div class="lb-panel">
      <div class="lb-media"><img alt=""><button class="lb-close" aria-label="Close">✕</button></div>
      <div class="lb-body"></div>
    </div>`;
  document.body.appendChild(lb);
  let lastFocus = null;

  const close = () => {
    lb.classList.remove("open");
    setTimeout(() => { lb.hidden = true; }, 400);
    document.body.style.overflow = "";
    if (lastFocus) lastFocus.focus();
  };

  const open = card => {
    const img = $("img", card);
    if (!img || card.querySelector(".img-box.missing")) return;
    const title = (($("h4", card) || $("figcaption", card)?.lastChild || $("span", card) || $(".di-body p", card)) || {}).textContent?.trim() || img.alt;
    const meta = ($(".event-cat, .pc-body span, figcaption small, .di-body small", card) || {}).textContent || "";
    const desc = $$(".pc-body p, .sc-body p, .event-meta", card).map(el => el.innerText).join(" · ");
    const file = (img.getAttribute("src") || "").split("/").pop().replace(".jpg", "");
    const c = FX.credits[file];

    $(".lb-media img", lb).src = img.getAttribute("src");
    $(".lb-media img", lb).alt = title;
    $(".lb-body", lb).innerHTML = `
      ${meta ? `<span class="lb-meta">${meta}</span>` : ""}
      <h3>${title}</h3>
      ${desc ? `<p>${desc}</p>` : ""}
      <a href="#planner" class="btn btn-dark btn-sm lb-cta" style="align-self:flex-start">✨ Plan a trip here</a>
      ${c ? `<p class="lb-credit">Photo: ${c.author || "Unknown"} · ${c.license} · <a href="${c.source}" target="_blank" rel="noopener">Wikimedia Commons</a></p>` : ""}`;

    lastFocus = card;
    lb.hidden = false;
    document.body.style.overflow = "hidden";
    requestAnimationFrame(() => lb.classList.add("open"));
    $(".lb-close", lb).focus();
  };

  document.addEventListener("click", e => {
    const card = e.target.closest("[data-zoom]");
    if (card && !e.target.closest("a, button")) open(card);
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !lb.hidden) close();
    const card = e.target.closest && e.target.closest("[data-zoom]");
    if (card && (e.key === "Enter" || e.key === " ") && e.target === card) { e.preventDefault(); open(card); }
  });
  lb.addEventListener("click", e => {
    if (e.target === lb || e.target.closest(".lb-close")) close();
    if (e.target.closest(".lb-cta")) close();
  });
}

// 4) Photo credits (licenses require attribution)
async function initCredits() {
  try {
    FX.credits = await fetch("images/credits.json").then(r => r.json());
  } catch { return; }
  const items = Object.entries(FX.credits).map(([k, c]) =>
    `<li><b>${k}</b> — ${c.author || "Unknown"}, ${c.license}, <a href="${c.source}" target="_blank" rel="noopener">source</a></li>`).join("");
  $(".footer").insertAdjacentHTML("beforeend",
    `<details class="credits container"><summary>Photo credits (Wikimedia Commons)</summary><ul>${items}</ul></details>`);
}

document.addEventListener("DOMContentLoaded", () => {
  enhanceImages();
  initTilt();
  initLightbox();
  initCredits();
});
