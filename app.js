/* XOTIC publication: guides, tier lists, codes, hubs, search, Ask Xotic and navigation.
   Your content is in content.js. */
"use strict";

/* =====================================================================
   3. HELPERS
   ===================================================================== */
const $  = (s, el=document) => el.querySelector(s);
const $$ = (s, el=document) => [...el.querySelectorAll(s)];
const esc = v => String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const gameName = id => id === "roblox" ? "All of Roblox" : (GAMES.find(g => g.id === id) || {name:id}).name;
const guideText = g => [g.summary, g.intro, g.how, g.requirements, g.steps, g.tips, g.mistakes, g.faq, g.conclusion].flat(3).filter(Boolean).join(" ");
const minutes = g => Math.max(1, Math.ceil(guideText(g).split(/\s+/).length / 220));
const isVerified = g => g.status === "verified" && !!g.updated && g.sources.length > 0;
const formatDate = d => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day:"numeric", month:"long", year:"numeric", timeZone:"UTC" });
// A paragraph is "text". A paragraph with a subheading is ["Subheading", "text"].
const paras = list => (list || []).map(p => Array.isArray(p) ? `<h3>${esc(p[0])}</h3><p>${esc(p[1])}</p>` : `<p>${esc(p)}</p>`).join("");
const bullets = list => list && list.length ? `<ul>${list.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
const safeUrl = u => /^https?:\/\//i.test(u) ? u : "";

// localStorage can be blocked (private mode), so every call is protected.
const store = {
  get(k, fallback){ try { const v = localStorage.getItem("xotic:"+k); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } },
  set(k, v){ try { localStorage.setItem("xotic:"+k, JSON.stringify(v)); } catch {} }
};
let favorites = store.get("favorites", []);
if (!Array.isArray(favorites)) favorites = [];

const reducedQuery = matchMedia("(prefers-reduced-motion: reduce)");
let calm = store.get("calm", false);
const isCalm = () => calm || reducedQuery.matches;

let toastTimer;
function toast(message){
  const t = $("#toast");
  t.textContent = message;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}
async function copyText(text, message){
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; }
  catch {  // fallback for older browsers and some local files
    const area = document.createElement("textarea");
    area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
    document.body.append(area); area.select();
    try { ok = document.execCommand("copy"); } catch {}
    area.remove();
  }
  toast(ok ? message : "Copy failed. Select the text and copy it yourself.");
}

/* Abstract SVG artwork, unique for each seed */
function art(seed, count=16){
  let n = [...seed].reduce((a,c) => a*31 + c.charCodeAt(0) >>> 0, 7);
  const rand = () => (n = (n*1664525 + 1013904223) >>> 0) / 4294967296;
  const a = rand()*260, b = rand()*300, c = rand()*300, d = rand()*260;
  let paths = "";
  for (let i=0; i<count; i++){
    const o = i*(5 + rand()*1.5);
    paths += `<path d="M-20 ${a+o} C ${60+o} ${b-o}, ${200-o} ${c+o*1.6}, 320 ${d+o*.4}" stroke-opacity="${(.08 + .7*Math.sin(Math.PI*i/count)**3).toFixed(2)}"/>`;
  }
  const turn = Math.round(rand()*80 - 40);
  return `<svg viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="#e5e5e5" stroke-width="1" transform="rotate(${turn} 150 150) translate(150 150) scale(1.45) translate(-150 -150)">${paths}</g></svg>`;
}

/* Filter buttons: one selected value per group */
function chips(el, options, current, onPick){
  el.innerHTML = options.map(([value,label]) => `<button type="button" class="chip" data-value="${esc(value)}" aria-pressed="${value===current}">${esc(label)}</button>`).join("");
  el.onclick = e => {
    const b = e.target.closest("button");
    if (!b) return;
    $$("button", el).forEach(x => x.setAttribute("aria-pressed", x === b));
    onPick(b.dataset.value);
  };
}
const gameOptions = (all="All games") => [["all",all], ...GAMES.map(g => [g.id, g.name])];

/* =====================================================================
   4. GUIDES
   ===================================================================== */
const guideState = { q:"", game:"all", cat:"all", sort:"featured", saved:false };

const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>';
const favButton = (g, cls="fav") =>
  `<button type="button" class="icon-btn ${cls}" data-fav="${g.slug}" aria-pressed="${favorites.includes(g.slug)}" aria-label="Favorite: ${esc(g.title)}">${heart}</button>`;

function renderGuides(){
  const s = guideState, q = s.q.trim().toLowerCase();
  let list = GUIDES.filter(g =>
    (s.game === "all" || g.game === s.game) &&
    (s.cat === "all" || g.category === s.cat) &&
    (!s.saved || favorites.includes(g.slug)) &&
    [g.title, g.category, gameName(g.game), guideText(g)].join(" ").toLowerCase().includes(q));
  const sorters = {
    az:(a,b) => a.title.localeCompare(b.title),
    short:(a,b) => minutes(a)-minutes(b) || a.title.length-b.title.length,
    long:(a,b) => minutes(b)-minutes(a) || guideText(b).length-guideText(a).length,
    saved:(a,b) => favorites.includes(b.slug) - favorites.includes(a.slug)
  };
  if (sorters[s.sort]) list.sort(sorters[s.sort]);
  $("#guideCount").textContent = `${list.length} of ${GUIDES.length} guides`;
  $("#guideList").innerHTML = list.map(g => `
    <article class="story">
      <a href="#/guides/${g.slug}">
        <div class="art">${art(g.slug)}</div>
        <div class="story-text">
          <h2>${esc(g.title)}</h2>
          <p>${esc(g.summary)}</p>
          <div class="meta"><span class="tag ${isVerified(g) ? "" : "demo"}">${isVerified(g) ? "Verified" : "Demo"}</span><span>${esc(gameName(g.game))}</span><span>${esc(g.category)}</span><span>${minutes(g)} min read</span></div>
        </div>
      </a>
      ${favButton(g)}
    </article>`).join("") ||
    `<div class="empty">No guides match. Clear the search, pick "All games", or turn off "Favorites only".</div>`;
}

const crumbs = items => `<nav aria-label="Breadcrumb"><ol class="crumbs">${items.map(([label,href]) =>
  `<li>${href ? `<a href="${href}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`}</li>`).join("")}</ol></nav>`;

function renderArticle(slug){
  const g = GUIDES.find(x => x.slug === slug);
  if (!g) return false;
  const verified = isVerified(g);
  const related = GUIDES.filter(x => x !== g).sort((a,b) => (b.game === g.game) - (a.game === g.game)).slice(0,3);
  // [id, heading, content]. Empty sections are skipped.
  const sections = [
    ["intro", "Introduction", paras(g.intro)],
    ["how", "How it works", paras(g.how)],
    ["need", "Requirements", bullets(g.requirements)],
    ["steps", "Step by step", g.steps?.length ? `<ol class="steps">${g.steps.map(([t,d]) => `<li><strong>${esc(t)}</strong>${esc(d)}</li>`).join("")}</ol>` : ""],
    ["tips", "Useful tips", bullets(g.tips)],
    ["mistakes", "Common mistakes", bullets(g.mistakes)],
    ["faq", "Frequently asked questions", (g.faq || []).map(([q,a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`).join("")],
    ["end", "Conclusion", paras(g.conclusion)],
    ["sources", "Sources and updates", `<p>${g.updated ? "Last checked: " + formatDate(g.updated) + "." : "Not dated. This article has not been checked against game sources."}</p>` +
      (g.sources.length ? `<ul>${g.sources.map(x => `<li><a href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener noreferrer">${esc(x.title)}</a></li>`).join("")}</ul>` : `<p class="placeholder">No sources added yet.</p>`)]
  ].filter(x => x[2]);
  const gameLink = GAMES.some(x => x.id === g.game) ? `<a href="#/hubs/${g.game}">${esc(gameName(g.game))}</a>` : `<span>${esc(gameName(g.game))}</span>`;
  $("#articleBody").innerHTML = `
    <article class="article">
      ${crumbs([["Home","#/"],["Guides","#/guides"],[g.title]])}
      <h1 tabindex="-1">${esc(g.title)}</h1>
      <p class="lead">${esc(g.summary)}</p>
      <div class="meta" style="margin-bottom:1.5rem">
        <span class="tag ${verified ? "" : "demo"}">${verified ? "Verified platform information" : "Demonstration article"}</span>${gameLink}
        <span>${esc(g.category)}</span><span>${minutes(g)} min read</span>${favButton(g,"")}
      </div>
      <p class="notice">${verified
        ? "Checked against the official sources listed at the end. Menus and features can change after that date."
        : "General advice, written to show the article format. It has not been tested in " + esc(gameName(g.game)) + " and makes no claims about how that game works."}</p>
      <div class="article-grid">
      <nav class="toc" aria-label="In this article"><p>In this article</p><div class="toc-list">${sections.map(([id,title]) =>
        `<button type="button" class="chip" data-jump="sec-${id}">${title}</button>`).join("")}</div></nav>
      <div class="prose">
        ${sections.map(([id,title,html]) => `<section><h2 id="sec-${id}" tabindex="-1">${title}</h2>${html}</section>`).join("")}
        <h2>Keep reading</h2>
        <ul class="list">${related.map(r => `<li><a href="#/guides/${r.slug}">${esc(r.title)}</a></li>`).join("")}</ul>
      </div>
      </div>
    </article>`;
  return true;
}

/* =====================================================================
   5. TIER LISTS
   ===================================================================== */
const tierState = { q:"", game:"all" };
function renderTiers(){
  const q = tierState.q.trim().toLowerCase();
  const list = TIERLISTS.filter(t => (tierState.game === "all" || t.game === tierState.game) &&
    (t.title + gameName(t.game) + t.entries.map(e => e[1]).join(" ")).toLowerCase().includes(q));
  $("#tierList").innerHTML = list.map(t => `
    <article class="story">
      <a href="#/tiers/${t.id}">
        <div class="art">${art(t.id, 9)}</div>
        <div class="story-text">
          <h2>${esc(gameName(t.game))}: ${esc(t.title)}</h2>
          <p>${esc(t.criteria)}</p>
          <div class="meta"><span class="tag demo">Demo</span><span>${t.entries.length} sample entries</span></div>
        </div>
      </a>
    </article>`).join("") || `<div class="empty">No tier lists match. Try another game or a shorter search.</div>`;
}

function renderTier(id){
  const t = TIERLISTS.find(x => x.id === id);
  if (!t) return false;
  $("#tierBody").innerHTML = `
    ${crumbs([["Home","#/"],["Tier Lists","#/tiers"],[t.title]])}
    <h1 tabindex="-1">${esc(t.title)}</h1>
    <p class="meta"><span class="tag demo">Demonstration ranking</span><a href="#/hubs/${t.game}">${esc(gameName(t.game))}</a></p>
    <p class="notice">Demonstration only. These fictional entries do not rank anything that exists in the game.</p>
    <div class="prose" style="margin-bottom:2.5rem">
      <h2>Introduction</h2>${paras(t.intro)}
      <h2>Ranking criteria</h2>
      <dl class="defs">${t.measures.map(([n,d]) => `<dt>${esc(n)}</dt><dd>${esc(d)}</dd>`).join("")}</dl>
      <h2>The ranking</h2><p>Open an entry to read its reasoning, strengths and weaknesses.</p>
    </div>
    <div class="filter-row" style="margin-bottom:2rem">
      <input class="field" id="entrySearch" type="search" placeholder="Search this list" aria-label="Search this list">
      <button type="button" class="chip" id="expandAll" aria-pressed="false">Expand all</button>
    </div>
    ${Object.keys(TIER_NOTE).map(tier => {
      const rows = t.entries.filter(e => e[0] === tier);
      return !rows.length ? "" : `<section class="tier-row tier-${tier}" aria-label="${tier} tier">
        <div class="tier-letter">${tier}</div>
        <div><p class="tier-about">${esc(TIER_NOTE[tier])}</p>${rows.map(([,name,why,detail,good,bad]) => `
          <div class="rank" data-name="${esc((name+" "+why).toLowerCase())}">
            <button type="button" aria-expanded="false">
              <span><strong>${esc(name)}</strong><small>${esc(why)}</small></span><i class="plus" aria-hidden="true"></i>
            </button>
            <div class="collapse"><div><div class="inner">${esc(detail)}<h4>Strengths</h4>${bullets(good)}<h4>Weaknesses</h4>${bullets(bad)}</div></div></div>
          </div>`).join("")}
        </div></section>`;
    }).join("")}
    <p class="empty" id="noEntry" hidden>No entries match your search.</p>
    <div class="prose">
      <h2>Important limitations</h2>${bullets(t.limits)}
      <h2>Last updated</h2><p>${t.status === "verified" && t.updated ? formatDate(t.updated) : "No verified date. This list has not been tested."}</p>
    </div>`;

  const body = $("#tierBody");
  $("#entrySearch").oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    $$(".rank", body).forEach(r => r.hidden = !r.dataset.name.includes(q));
    $$(".tier-row", body).forEach(row => row.hidden = !$$(".rank", row).some(r => !r.hidden));
    $("#noEntry").hidden = $$(".rank", body).some(r => !r.hidden);
  };
  $("#expandAll").onclick = e => {
    const open = e.currentTarget.getAttribute("aria-pressed") !== "true";
    e.currentTarget.setAttribute("aria-pressed", open);
    e.currentTarget.textContent = open ? "Collapse all" : "Expand all";
    $$(".rank button", body).forEach(b => setOpen(b, open));
  };
  return true;
}
function setOpen(button, open){
  button.setAttribute("aria-expanded", open);
  (button.closest("h2") || button).nextElementSibling.classList.toggle("open", open);
}

/* =====================================================================
   6. CODES
   ===================================================================== */
const codeState = { q:"", game:"all", status:"all" };
function renderCodes(){
  const q = codeState.q.trim().toLowerCase();
  const list = CODES.filter(c => (codeState.game === "all" || c.game === codeState.game) &&
    (codeState.status === "all" || c.status === codeState.status) &&
    (c.code + c.reward + gameName(c.game)).toLowerCase().includes(q));
  const labels = { working:"Working", expired:"Expired", unverified:"Unverified" };
  $("#codeList").innerHTML = list.map(c => `
    <div class="code ${c.status}">
      <div><code>${esc(c.code)}</code><div class="meta">${c.sample ? '<span class="tag demo">Sample, not real</span>' : ""}<span>${esc(gameName(c.game))}</span></div></div>
      <div class="meta"><span class="tag">${labels[c.status]}${c.sample ? " (example)" : ""}</span><span>${esc(c.reward)}</span><span>Last checked: ${c.checked ? formatDate(c.checked) : "never"}</span></div>
      <button type="button" class="btn small" data-copy="${esc(c.code)}" data-msg="Copied ${esc(c.code)}${c.sample ? " (sample code)" : ""}" aria-label="Copy code ${esc(c.code)}">Copy</button>
    </div>`).join("") || `<div class="empty">No codes here yet. Try another game or status.</div>`;
  const samples = CODES.filter(c => c.sample).length;
  $("#codeNotice").textContent = samples === CODES.length
    ? "This site has no live data. Every code here is a made-up sample that will not redeem, and the status labels only show how the categories look."
    : "Status reflects the last check shown on each code, not a live test." + (samples ? " Entries marked sample are made up." : "");
  renderRedeem();
}

function renderRedeem(){
  const g = GAMES.find(x => x.id === codeState.game);
  const r = g?.redeem;
  const own = !g ? `<p class="placeholder">Choose a game above to see its redemption notes.</p>`
    : r.steps.length && r.source && r.checked
      ? `<ol class="steps">${r.steps.map(x => `<li>${esc(x)}</li>`).join("")}</ol><p>Checked ${formatDate(r.checked)}. <a href="${esc(safeUrl(r.source))}" target="_blank" rel="noopener noreferrer">Source</a></p>`
      : `<p class="placeholder">Placeholder: we have not verified where ${esc(g.name)} accepts codes, or whether it currently offers them. Check the developer's official channels.</p>`;
  $("#redeemGuide").innerHTML = `
    <h2 tabindex="-1">How to redeem a code</h2>
    <p>There are two different kinds of code, and they are entered in different places. A promo code is redeemed on the Roblox website. A game code belongs to one experience and is normally entered inside it.</p>
    <h3>Roblox promo codes</h3>
    <ol class="steps">
      <li>Log in to the account that should receive the reward.</li>
      <li>Go to <a href="https://www.roblox.com/redeem" target="_blank" rel="noopener noreferrer">roblox.com/redeem</a>.</li>
      <li>Type the code into the box and select Redeem.</li>
      <li>Wait for the success message. The reward depends on the code and may be credit, Robux or an item.</li>
    </ol>
    <p>Verified 31 December 2026 against <a href="https://en.help.roblox.com/hc/en-us/articles/360029650831-How-Do-I-Redeem-a-Promo-Code" target="_blank" rel="noopener noreferrer">Roblox Help</a>.</p>
    <h3>${g ? esc(g.name) + " game codes" : "Game codes"}</h3>
    ${own}
    <h3>If a code doesn't work</h3>
    <ul>
      <li>Check you are signed in to the right account.</li>
      <li>Paste the code again and remove any spaces at either end.</li>
      <li>Consider whether it has expired. Limited-time codes stop working after their window.</li>
      <li>For an item code, look in your inventory in case you already own it.</li>
    </ul>
    <h3>What the statuses mean</h3>
    <dl class="defs">
      <dt>Working</dt><dd>Redeemed successfully on the date shown. It may have expired since.</dd>
      <dt>Expired</dt><dd>No longer accepted when last checked.</dd>
      <dt>Unverified</dt><dd>Reported or listed, but not tested by us.</dd>
    </dl>
    <p class="placeholder">A code never needs your password, cookie, verification code or a download. Close any page that asks for them.</p>`;
}

/* =====================================================================
   7. GAME HUBS (used on the home page and the hubs page)
   ===================================================================== */
let currentGame = store.get("game", GAMES[0].id);
if (!GAMES.some(g => g.id === currentGame)) currentGame = GAMES[0].id;

function buildHub(root){
  root.innerHTML = `<div class="rail" role="group" aria-label="Choose a game">${GAMES.map(g =>
    `<button type="button" class="poster glow" data-game="${g.id}" aria-pressed="false">${art(g.id, 22)}<span>${esc(g.name)}</span></button>`).join("")}</div>
    <div class="hub-slot" aria-live="polite"></div>`;
  $(".rail", root).onclick = e => {
    const b = e.target.closest("[data-game]");
    if (!b) return;
    if (root.id === "pageHub") location.hash = "#/hubs/" + b.dataset.game;
    else selectGame(b.dataset.game);
  };
}
function selectGame(id){
  currentGame = id;
  store.set("game", id);
  const g = GAMES.find(x => x.id === id);
  const items = (list, make, none) => list.length ? `<ul class="list">${list.map(x => `<li>${make(x)}</li>`).join("")}</ul>` : `<p class="fine">${none}</p>`;
  const about = `<div class="prose">${paras(g.intro)}<h4>What we plan to publish</h4>${bullets(g.plans)}
    <p class="placeholder">Placeholder: an overview of how ${esc(g.name)} plays, its current update and official links will be added once reliable sources are supplied.</p></div>`;
  const panel = full => `
    <div class="hub-panel">
      <h3>${esc(g.name)}</h3>
      <p class="lead">${esc(g.overview)}</p>
      <div class="meta"><span class="tag demo">Example content</span><span>Last updated: ${g.lastUpdated ? esc(g.lastUpdated) : "no verified data yet"}</span></div>
      <div style="margin-top:1.5rem">${full ? about : `<p><a href="#/hubs/${g.id}">Read the full ${esc(g.name)} introduction</a></p>`}</div>
      <div class="hub-grid">
        <div><h4>Guides</h4>${items(GUIDES.filter(x => x.game===id), x => `<a href="#/guides/${x.slug}">${esc(x.title)}${isVerified(x) ? "" : " (demo)"}</a>`, "No guides yet.")}</div>
        <div><h4>Tier lists</h4>${items(TIERLISTS.filter(x => x.game===id), x => `<a href="#/tiers/${x.id}">${esc(x.title)} (demo)</a>`, "No tier lists yet.")}</div>
        <div><h4>Codes</h4>${items(CODES.filter(x => x.game===id), x => `<a href="#/codes/${x.game}">${esc(x.code)}${x.sample ? " (sample)" : ""}</a>`, "No codes listed yet.")}</div>
      </div>
    </div>`;
  $$(".hub-slot").forEach(s => s.innerHTML = panel(!!s.closest("#pageHub")));
  $$("[data-game]").forEach(b => b.setAttribute("aria-pressed", b.dataset.game === id));
}

/* =====================================================================
   8. COMMUNITY, FAQ, CONTACT, YOUTUBE
   ===================================================================== */
function communityMarkup(level){
  const links = Object.entries(CONFIG.social).filter(([,u]) => safeUrl(u));
  let waves = "";
  for (let i=0;i<22;i++) waves += `<path d="M-100 ${300+i*9} C 250 ${40+i*16}, 620 ${560-i*11}, 1300 ${90+i*12}" stroke-opacity="${(.06+i/60).toFixed(2)}"/>`;
  return `<div class="community">
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g class="drift" fill="none" stroke="#a0a0a0">${waves}</g></svg>
    <div class="wrap">
      <h${level} tabindex="-1">Every game<br>has a story.</h${level}>
      <div class="end">
        <div class="prose">
          <p>Every player has a run they still talk about: the boss that fell with a sliver of health left, or the plan that collapsed in the first ten seconds. XOTIC wants room for both.</p>
          <p>A community here should make people better at the games and pleasant to play them with. That starts early, with the ideas you send and the habits we set.</p>
          ${level === 1 ? `
          <h3>Worth sharing</h3>
          <ul><li>A question you couldn't find a clear answer to</li><li>A strategy, with what you used and how often it worked</li><li>A correction, with a source we can check</li><li>A challenge you'd like to see attempted</li></ul>
          <h3>Ground rules</h3>
          <ul><li>Be patient with new players.</li><li>Keep personal information private, yours and other people's.</li><li>No scams, account trading or exploit links.</li><li>Say when you are guessing.</li></ul>` : ""}
        </div>
        ${links.length
          ? `<div class="actions">${links.map(([n,u]) => `<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(n)}</a>`).join("")}</div>`
          : `<p class="fine">Official community links are coming soon. Be careful with anyone claiming to run a XOTIC server before links appear here.</p>
             <div class="actions"><a class="btn" href="#/faq">Read the FAQ</a></div>`}
      </div>
    </div>
  </div>`;
}

function renderStatic(){
  $("#homeCommunity").innerHTML = communityMarkup(2);
  $("#communityPage").innerHTML = communityMarkup(1);

  $("#faqList").innerHTML = FAQS.map(({q,full},i) => `
    <div class="faq-item">
      <h2><button type="button" id="q${i}" aria-expanded="false" aria-controls="a${i}"><span>${esc(q)}</span><i class="plus" aria-hidden="true"></i></button></h2>
      <div class="collapse" id="a${i}" role="region" aria-labelledby="q${i}"><div><div class="inner prose">${paras(full)}</div></div></div>
    </div>`).join("");

  const topics = [
    ["Suggest a guide", "Name the game, describe where you are stuck and tell us what you have tried. A specific problem makes a better article than a broad topic.", "Guide suggestion"],
    ["Report a correction", "Send the page, the line that is wrong and a source we can check. A screenshot with the date helps.", "Correction"],
    ["Creator enquiries", "Say who you are, what you have in mind and when you hope to do it. Please include links to your own work.", "Creator enquiry"]
  ];
  const mail = CONFIG.email;
  $("#contactBody").innerHTML = (mail
    ? `<a class="big-mail" href="mailto:${esc(mail)}">${esc(mail)}</a>
       <div class="actions"><a class="btn solid" href="mailto:${esc(mail)}">Write an email</a>
       <button type="button" class="btn" data-copy="${esc(mail)}" data-msg="Email address copied">Copy address</button></div>`
    : `<p class="big-mail">Email coming soon.</p><p class="lead">No contact address has been published yet. Here is what to have ready when it is.</p>`) +
    `<div class="prose">${topics.map(([h,text,subject]) => `<h2>${h}</h2><p>${text}</p>` +
      (mail ? `<p><a href="mailto:${esc(mail)}?subject=${encodeURIComponent(subject)}">Email about this</a></p>` : "")).join("")}
      <p class="placeholder">Never send a password, verification code or account cookie. We will not need them.</p>
      <p><a href="#/faq">Read the FAQ</a></p></div>`;

  const live = safeUrl(CONFIG.youtubeUrl);
  $("#ytStatus").textContent = live ? "New videos live on YouTube." : "The YouTube channel is coming soon.";
  $("#ytBtn").textContent = live ? "Visit the channel" : "YouTube: coming soon";
}

function openYouTube(){
  const url = safeUrl(CONFIG.youtubeUrl);
  if (url) window.open(url, "_blank", "noopener");
  else $("#soonDialog").showModal();
}

/* =====================================================================
   9. SITE SEARCH
   ===================================================================== */
const INDEX = [
  ...GUIDES.map(g => ({ type:"Guide", title:g.title, url:"#/guides/"+g.slug, text:[g.category,gameName(g.game),guideText(g)].join(" ") })),
  ...TIERLISTS.map(t => ({ type:"Tier list", title:`${gameName(t.game)}: ${t.title}`, url:"#/tiers/"+t.id, text:t.entries.map(e => e[1]).join(" ") })),
  ...GAMES.map(g => ({ type:"Game hub", title:g.name, url:"#/hubs/"+g.id, text:[g.overview, ...g.intro].join(" ") })),
  ...CODES.map(c => ({ type:c.sample ? "Sample code" : "Code", title:c.code, url:"#/codes/"+c.game, text:gameName(c.game)+" "+c.reward+" "+c.status })),
  ...FAQS.map(f => ({ type:"FAQ", title:f.q, url:"#/faq", text:f.full.join(" ") })),
  { type:"Page", title:"Community", url:"#/community", text:"social discord join" },
  { type:"Page", title:"Contact", url:"#/contact", text:"email suggest" }
];
function searchSite(q){
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  return INDEX.map(item => {
    const title = item.title.toLowerCase(), all = `${title} ${item.type} ${item.text}`.toLowerCase();
    const ok = words.every(w => all.includes(w));
    return { item, score: ok ? 1 + words.filter(w => title.includes(w)).length*3 : 0 };
  }).filter(x => x.score).sort((a,b) => b.score-a.score).map(x => x.item);
}
function renderSearch(){
  const q = $("#siteSearch").value.trim();
  const found = q ? searchSite(q).slice(0,12) : INDEX.filter(i => i.type === "Game hub");
  $("#results").innerHTML = found.map(i => `<li><a href="${i.url}"><span>${esc(i.title)}</span><small>${i.type}</small></a></li>`).join("")
    || `<li class="empty">Nothing found. Try a game name, "codes" or "launch".</li>`;
}
function openSearch(){
  closeMenu(); closeChat();
  const d = $("#searchDialog");
  if (!d.open) d.showModal();
  $("#siteSearch").value = "";
  renderSearch();
  $("#siteSearch").focus();
}

/* =====================================================================
   10. ASK XOTIC (matches words against the data above; no AI, no network)
   ===================================================================== */
const SUGGESTIONS = ["Who is XOTIC?","When does the channel launch?","Blox Fruits guides","Jujutsu Zero codes","How do I stay safe?"];
const STOP = new Set("a an the is are was do does did how what when where who why can could i me my you your to of for in on and or with will would show give get tell about any some please there it this that be have has need want".split(" "));

function answer(question){
  const q = question.toLowerCase();
  const link = (label, url) => ({label, url});
  if (/^\s*(hi|hello|hey|yo)\b/.test(q)) return { text:"Hi. Ask me about guides, tier lists, codes or XOTIC itself.", links:[] };
  if (/(are you|you an?) .*(ai|bot|human|real)/.test(q)) return { text:"I'm not an AI or a person. I'm a small search helper that looks through this site's stored text.", links:[] };

  const game = GAMES.find(g => q.includes(g.name.toLowerCase()) || q.includes(g.id));
  if (/redeem/.test(q)) return { text:"Roblox promo codes are redeemed at roblox.com/redeem. Game codes are normally entered inside the game, and I have no verified steps for the example games yet.", links:[link("Redemption help", "#/codes" + (game ? "/"+game.id : ""))] };
  if (/\bcodes?\b/.test(q)){
    const found = CODES.filter(c => !game || c.game === game.id), n = found.length;
    return { text: n ? `I have ${n} stored code${n>1?"s":""}${game ? " for "+game.name : ""}. ${found.every(c => c.sample) ? "They are made-up samples and will not redeem. " : "Check each status and date. "}I can't check live codes.`
                     : `No codes are stored for ${game.name} yet.`, links:[link("Open codes", "#/codes" + (game ? "/"+game.id : ""))] };
  }
  if (/\b(tier|tiers|best|rank|ranking|meta)\b/.test(q)){
    const lists = TIERLISTS.filter(t => !game || t.game === game.id);
    return { text:"I only have demonstration rankings with placeholder entries, so I can't tell you what is actually best.",
             links: lists.slice(0,3).map(t => link(`${gameName(t.game)} (demo)`, "#/tiers/"+t.id)) };
  }
  if (/(launch|youtube|channel|video|release)/.test(q)) return { text:FAQS.find(f => f.id === "launch").short, links:[link("FAQ","#/faq")] };
  if (/(safe|scam|password|robux|hack)/.test(q)){
    const g = GUIDES.find(x => x.category === "Safety");
    if (g) return { text:"Never share your password or verification codes, and turn on 2-Step Verification. Free Robux offers are scams.", links:[link(g.title, "#/guides/"+g.slug)] };
  }
  if (game){
    const guides = GUIDES.filter(g => g.game === game.id);
    return { text: guides.length ? `Here is what's stored for ${game.name}. Check the label on each article.` : `No guides are stored for ${game.name} yet.`,
             links:[...guides.map(g => link(g.title, "#/guides/"+g.slug)), link(game.name+" hub", "#/hubs/"+game.id)] };
  }
  // General matching: count how many meaningful words each entry contains.
  const words = (q.match(/[a-z0-9]+/g) || []).filter(w => w.length > 2 && !STOP.has(w));
  const score = text => { const t = text.toLowerCase(); return words.filter(w => t.includes(w)).length; };
  const best = FAQS.map(f => ({ fa:f.short, s: score(f.q)*3 + score(f.short) })).sort((a,b) => b.s-a.s)[0];
  const hits = INDEX.filter(i => i.type !== "FAQ").map(i => ({ i, s: score(i.title)*2 + score(i.text) })).filter(x => x.s).sort((a,b) => b.s-a.s);
  if (best && best.s >= 3) return { text:best.fa, links:[link("FAQ","#/faq")] };
  if (hits.length) return { text:"This is the closest match I found on the site:", links:hits.slice(0,3).map(x => link(x.i.title, x.i.url)) };
  return { text:"I don't have an answer for that. I only know what is written on this site. Try a game name, \"codes\" or \"launch\".", links:[] };
}

function addBubble(text, who="bot", links=[]){
  const b = document.createElement("div");
  b.className = "bubble " + who;
  b.textContent = text;  // textContent keeps typed input harmless
  links.forEach(l => { const a = document.createElement("a"); a.href = l.url; a.textContent = l.label; b.append(a); });
  $("#log").append(b);
  $("#log").scrollTop = $("#log").scrollHeight;
}
function ask(text){
  if (!text.trim()) return;
  addBubble(text.trim(), "me");
  const reply = answer(text);
  addBubble(reply.text, "bot", reply.links);
}
function resetChat(){
  $("#log").innerHTML = "";
  addBubble("Ask me about this site's guides, demo tier lists, sample codes or XOTIC. I search stored text only.");
}
let chatOpener;
function openChat(){
  closeMenu();
  $$("dialog[open]").forEach(d => d.close());
  chatOpener = document.activeElement;
  const c = $("#chat");
  c.inert = false; c.classList.add("open");
  setTimeout(() => (matchMedia("(pointer:fine)").matches ? $("#chatInput") : $("#chatClose")).focus(), 60);
}
function closeChat(returnFocus){
  const c = $("#chat");
  if (!c.classList.contains("open")) return;
  c.classList.remove("open"); c.inert = true;
  if (returnFocus && chatOpener && chatOpener.isConnected) chatOpener.focus();
}

/* =====================================================================
   11. MENU AND ROUTER
   ===================================================================== */
function setMenu(open){
  $("#menu").classList.toggle("open", open);
  $("#nav").classList.toggle("open", open);
  $("#burger").setAttribute("aria-expanded", open);
  document.body.classList.toggle("lock", open);
  $("#main").inert = open;
}
const closeMenu = () => setMenu(false);

const J = window.XoticJourney;
let firstRoute = true, lastPath = "", homeScroll = 0, toBeginning = false, wasReading = false;
function route(){
  const [page="", param] = location.hash.replace(/^#\/?/,"").split("/");

  // "#/ask" opens the assistant on top of the current page.
  if (page === "ask"){
    history.replaceState(null, "", "#/" + lastPath);
    if (firstRoute) route();
    openChat();
    return;
  }
  let view = page || "home";
  if (page === "guides" && param) view = renderArticle(param) ? "article" : "missing";
  else if (page === "tiers" && param) view = renderTier(param) ? "tier" : "missing";
  else if (page === "codes"){
    codeState.game = GAMES.some(g => g.id === param) ? param : codeState.game;
    $$("#codeGames button").forEach(b => b.setAttribute("aria-pressed", b.dataset.value === codeState.game));
    renderCodes();
  }
  else if (page === "hubs") selectGame(GAMES.some(g => g.id === param) ? param : currentGame);
  if (page === "guides" && !param) renderGuides();
  if (!$(`[data-view="${CSS.escape(view)}"]`)) view = "missing";

  const reading = view !== "home";
  lastPath = location.hash.replace(/^#\/?/,"");
  closeMenu(); closeChat();
  $$("dialog[open]").forEach(d => d.close());
  document.body.classList.toggle("reading", reading);
  $$(".view").forEach(v => v.classList.toggle("active", v.dataset.view === view));
  J.show(!reading);

  const section = { article:"guides", tier:"tiers" }[view] || view;
  $$("[data-nav]").forEach(a => a.dataset.nav === section ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));

  const heading = reading ? $(".view.active h1") : $("#homeTitle");
  document.title = !reading || !heading ? "XOTIC | Play Beyond the Ordinary" : `${heading.textContent.trim()} | XOTIC`;

  // Where to land: a reading page starts at its top. "Home" is the publication,
  // the logo is the beginning, and the back button returns you to where you were.
  let y = 0;
  if (!reading){
    if (page === "home") y = J.pubTop();
    else if (wasReading && !toBeginning) y = homeScroll;
  }
  toBeginning = false; wasReading = reading;
  scrollTo({ top:y, behavior:"instant" });
  if (!reading && J.mode === "live") J.show(true);
  if (!firstRoute){
    if (reading || page === "home") heading && heading.focus({ preventScroll:true });
    const p = $("#progress"); p.classList.remove("run"); void p.offsetWidth; p.classList.add("run");
  }
  firstRoute = false;
  drawStills();
  onScroll();
}

/* =====================================================================
   12. STILLS, LEAD STORY, SCROLL STATE, CURSOR
   ===================================================================== */
// Single 3D letters beside page titles, drawn by the same engine as the journey.
function drawStills(){
  requestAnimationFrame(() => $$(".view.active .still").forEach(box => {
    if (!box.offsetWidth || box.dataset.done === String(box.offsetWidth)) return;
    let canvas = $("canvas", box);
    if (!canvas){ box.innerHTML = "<canvas></canvas>"; canvas = $("canvas", box); }
    if (J.still(box.dataset.still, canvas)) box.dataset.done = box.offsetWidth;
    else box.innerHTML = J.svgLetter(box.dataset.still);
  }));
}

function renderLead(){
  const lead = GUIDES.find(isVerified) || GUIDES[0];
  const rest = GUIDES.filter(g => g !== lead).slice(0,4);
  $("#leadStory").innerHTML = `
    <article class="feature">
      <a href="#/guides/${lead.slug}">
        <div class="art">${art(lead.slug, 26)}</div>
        <div class="meta"><span class="tag ${isVerified(lead) ? "" : "demo"}">${isVerified(lead) ? "Verified" : "Demo"}</span><span>${esc(gameName(lead.game))}</span><span>${minutes(lead)} min read</span></div>
        <h3>${esc(lead.title)}</h3>
        <p>${esc(lead.summary)}</p>
      </a>
    </article>
    <div class="feed">
      <h3>Also in the guides</h3>
      <ul class="list">${rest.map(g => `<li><a href="#/guides/${g.slug}"><b>${esc(g.title)}</b><small>${esc(gameName(g.game))}, ${minutes(g)} min${isVerified(g) ? "" : ", demo"}</small></a></li>`).join("")}</ul>
      <a class="btn small" href="#/guides">All guides</a>
    </div>`;
}

// The journey's T chapter: slab buttons, plain links for the flat version, and counts.
function renderJourneyData(){
  $("#slabs").innerHTML = GAMES.map(g => `<a data-slab href="#/hubs/${g.id}"><span>${esc(g.name)}</span></a>`).join("");
  $("#gameLinks").innerHTML = GAMES.map(g => `<li><a href="#/hubs/${g.id}">${esc(g.name)}</a></li>`).join("");
  const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
  $("#counts").innerHTML = [n(GUIDES.length,"guide"), n(TIERLISTS.length,"tier list"), n(CODES.length,"code") + (CODES.every(c => c.sample) ? " (samples)" : ""), n(GAMES.length,"game hub")]
    .map(x => `<span>${x}</span>`).join("");
}

function onScroll(){
  const reading = document.body.classList.contains("reading");
  const pub = !reading && scrollY >= J.pubTop() - 90;
  document.body.classList.toggle("at-publication", pub);
  $("#nav").classList.toggle("scrolled", scrollY > (reading ? 20 : J.pubTop() + 20));
  $("#toTop").classList.toggle("show", (reading && scrollY > 600) || (!reading && scrollY > J.pubTop() + 500));
  const body = $(".view[data-view=article].active .article-grid .prose");
  if (body){
    const r = body.getBoundingClientRect();
    $("#readbar").style.transform = `scaleX(${Math.min(1, Math.max(0, (innerHeight*.6 - r.top)/r.height))})`;
  }
}

function initPrefs(){
  const cursor = $("#cursor"), fine = matchMedia("(hover:hover) and (pointer:fine)");
  let ring = store.get("cursor", true);
  const sync = () => {
    document.documentElement.classList.toggle("calm", calm);
    $("#motionPref").setAttribute("aria-pressed", calm);
    $("#cursorPref").setAttribute("aria-pressed", ring);
    $("#cursorPref").hidden = !fine.matches;
    if (!ring || !fine.matches) document.documentElement.classList.remove("has-cursor");
  };
  sync();
  // The journey is built differently without motion, so reload to apply it.
  $("#motionPref").onclick = () => { calm = !calm; store.set("calm", calm); location.reload(); };
  $("#cursorPref").onclick = () => { ring = !ring; store.set("cursor", ring); sync(); };

  let x = 0, y = 0, cx = 0, cy = 0, moving = 0;
  const follow = () => {
    cx += (x-cx)*.22; cy += (y-cy)*.22;
    cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    moving = Math.abs(x-cx) + Math.abs(y-cy) > .2 ? requestAnimationFrame(follow) : 0;
  };
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || isCalm()) return;
    // A soft light that follows the pointer across buttons and story rows.
    const lit = e.target.closest?.(".btn, .index a, .story, .feature");
    if (lit){ const r = lit.getBoundingClientRect(); lit.style.setProperty("--mx", (e.clientX-r.left)+"px"); lit.style.setProperty("--my", (e.clientY-r.top)+"px"); }
    if (!ring || !fine.matches) return;
    if (!document.documentElement.classList.contains("has-cursor")){ cx = e.clientX; cy = e.clientY; }
    x = e.clientX; y = e.clientY;
    document.documentElement.classList.add("has-cursor");
    cursor.classList.toggle("hot", !!e.target.closest("a,button,select,input"));
    if (!moving) moving = requestAnimationFrame(follow);
  }, { passive:true });
  document.documentElement.addEventListener("pointerleave", () => document.documentElement.classList.remove("has-cursor"));
}

/* =====================================================================
   13. START
   ===================================================================== */
document.documentElement.classList.add("js");
$("#year").textContent = new Date().getFullYear();

history.scrollRestoration = "manual";

renderJourneyData();
renderLead();
renderStatic();
buildHub($("#homeHub"));
buildHub($("#pageHub"));
selectGame(currentGame);

chips($("#guideGames"), gameOptions(), "all", v => { guideState.game = v; renderGuides(); });
chips($("#guideCats"), [["all","All categories"], ...[...new Set(GUIDES.map(g => g.category))].map(c => [c,c])], "all", v => { guideState.cat = v; renderGuides(); });
chips($("#tierGames"), gameOptions(), "all", v => { tierState.game = v; renderTiers(); });
chips($("#codeGames"), gameOptions(), "all", v => { codeState.game = v; history.replaceState(null,"","#/codes" + (v==="all" ? "" : "/"+v)); renderCodes(); });
chips($("#codeStatus"), [["all","All"],["working","Working"],["expired","Expired"],["unverified","Unverified"]], "all", v => { codeState.status = v; renderCodes(); });
chips($("#suggest"), SUGGESTIONS.map(s => [s,s]), null, v => ask(v));

$("#guideSearch").oninput = e => { guideState.q = e.target.value; renderGuides(); };
$("#guideSort").value = guideState.sort = store.get("sort", "featured");
$("#guideSort").onchange = e => { guideState.sort = e.target.value; store.set("sort", guideState.sort); renderGuides(); };
$("#savedOnly").onclick = e => { guideState.saved = !guideState.saved; e.currentTarget.setAttribute("aria-pressed", guideState.saved); renderGuides(); };
$("#tierSearch").oninput = e => { tierState.q = e.target.value; renderTiers(); };
$("#codeSearch").oninput = e => { codeState.q = e.target.value; renderCodes(); };
renderGuides(); renderTiers(); renderCodes();

// One click handler for buttons that are created on the fly.
document.addEventListener("click", e => {
  const t = e.target.closest("button, a");
  if (!t) return;
  if (t.dataset.fav){
    const slug = t.dataset.fav;
    favorites = favorites.includes(slug) ? favorites.filter(x => x !== slug) : [...favorites, slug];
    store.set("favorites", favorites);
    const on = favorites.includes(slug);
    $$(`[data-fav="${slug}"]`).forEach(b => b.setAttribute("aria-pressed", on));
    if (guideState.saved || guideState.sort === "saved") renderGuides();
    toast(on ? "Added to favorites" : "Removed from favorites");
  }
  if (t.dataset.jump){
    const target = document.getElementById(t.dataset.jump);
    const heading = target.matches("h2") ? target : target.querySelector("h2");
    heading.focus({ preventScroll:true });
    target.scrollIntoView({ behavior: isCalm() ? "auto" : "smooth" });
  }
  if (t.dataset.copy) copyText(t.dataset.copy, t.dataset.msg || `Copied ${t.dataset.copy} (sample code)`);
  if (t.hasAttribute("data-youtube")) openYouTube();
  if (t.hasAttribute("data-ask")) openChat();
  if (t.hasAttribute("data-search")) openSearch();
  if (t.hasAttribute("data-menu")) setMenu(true);
  if (t.dataset.chapter) J.goChapter(Number(t.dataset.chapter));
  if (t.hasAttribute("data-begin")){
    if (location.hash === "#/" || location.hash === "") J.begin();
    else { toBeginning = true; location.hash = "#/"; }
  }
  if (t.getAttribute("href") === "#/"){
    toBeginning = true;
    if (location.hash === "#/" || location.hash === ""){ e.preventDefault(); closeMenu(); closeChat(); toBeginning = false; J.begin(); }
  }
  if (t.hasAttribute("data-close")) t.closest("dialog").close();
  if (t.dataset.rail){
    const rail = $(".view.active .rail");
    rail.scrollBy({ left: rail.clientWidth*.7*Number(t.dataset.rail), behavior: isCalm() ? "auto" : "smooth" });
  }
  if (t.matches(".rank > button, .faq-item h2 button")) setOpen(t, t.getAttribute("aria-expanded") !== "true");
  // Clicking a link to the page you are already on should still close overlays.
  if (t.matches('a[href^="#/"]') && t.getAttribute("href") !== "#/" && t.getAttribute("href") === location.hash){
    closeMenu(); closeChat(); $$("dialog[open]").forEach(d => d.close());
    if (location.hash === "#/home") scrollTo({ top:J.pubTop(), behavior:"instant" });
  }
});

$("#siteSearch").oninput = renderSearch;
$("#searchDialog").addEventListener("keydown", e => {
  const links = $$("#results a");
  if (!links.length) return;
  let i = links.indexOf(document.activeElement);
  if (e.key === "ArrowDown"){ e.preventDefault(); links[Math.min(i+1, links.length-1)].focus(); }
  if (e.key === "ArrowUp"){ e.preventDefault(); i <= 0 ? $("#siteSearch").focus() : links[i-1].focus(); }
  if (e.key === "Enter" && e.target.id === "siteSearch"){ e.preventDefault(); links[0].click(); }
});
$$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d && e.clientY) {
  const r = d.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
}}));

$("#burger").onclick = () => { closeChat(); setMenu($("#burger").getAttribute("aria-expanded") !== "true"); };
// Remember the place on the home page, for the back button.
addEventListener("scroll", () => { if (!document.body.classList.contains("reading")) homeScroll = scrollY; }, { passive:true });
addEventListener("resize", () => { if (innerWidth > 1080) closeMenu(); drawStills(); });
$("#chatClose").onclick = () => closeChat(true);
$("#chatClear").onclick = () => { resetChat(); toast("Conversation cleared"); };
$("#chatForm").onsubmit = e => { e.preventDefault(); ask($("#chatInput").value); $("#chatInput").value = ""; };
$("#toTop").onclick = () => scrollTo({ top:0, behavior: isCalm() ? "auto" : "smooth" });
$("#skip").onclick = () => $("#main").focus();

document.addEventListener("keydown", e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")){ e.preventDefault(); openSearch(); }
  if (e.key === "Escape"){
    if ($("#menu").classList.contains("open")){ closeMenu(); $("#burger").focus(); }
    else closeChat(true);
  }
});

addEventListener("scroll", onScroll, { passive:true });
addEventListener("hashchange", route);
addEventListener("resize", onScroll);
resetChat();
initPrefs();
J.init({ reduced:isCalm() });
reducedQuery.addEventListener?.("change", () => location.reload());
route();
document.fonts?.ready.then(() => { if (location.hash === "#/home") scrollTo({ top:J.pubTop(), behavior:"instant" }); });

