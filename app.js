"use strict";

// All lab-specific data comes from each folder's lesson.json and demo.py.
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const esc = value => String(value).replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[c]);
const number = n => String(n).padStart(2, "0");
const paths = {
  arrow: "M4 12h16m-6-6 6 6-6 6", left: "M20 12H4m6-6-6 6 6 6",
  right: "m9 5 7 7-7 7", down:"m6 9 6 6 6-6",
  menu:"M3 5h18M3 12h18M3 19h18", close:"m6 6 12 12M6 18 18 6",
  external:"M14 4h6v6m0-6L9 15m0-10H4v15h15v-5",
  github:"M9 21v-3.5c-4.5 1.3-4.5-2-6-2.5m12 6v-3.5a3 3 0 0 0-.9-2.2c3.1-.36 6.4-1.5 6.4-6.8a5.3 5.3 0 0 0-1.4-3.7 4.9 4.9 0 0 0-.14-3.3S17.9 1.2 15 2.9a13.3 13.3 0 0 0-6 0C6 1.2 5.1 1.5 5.1 1.5a5 5 0 0 0-.1 3.3 5.4 5.4 0 0 0-1.5 3.7c0 5.3 3.3 6.44 6.4 6.8a3.2 3.2 0 0 0-.9 2.2",
  flask:"M9 3h6m-5 0v6l-6 9a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3l-6-9V3M8 13h8",
  code:"m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18",
  book:"M12 6C9 4 6 4 2 5v14q5-2 10 1 5-3 10-1V5q-6-1-10 1v14",
  pin:"M9 3h9l-2 2v5.5l3 3v1H5v-1l3-3V5L6 3h3M12 15v6",
  download:"M12 3v12m5-5-5 5-5-5M4 16v4h16v-4",
  play:"M6 4v16l14-8z", check:"m5 12 4 4L19 6", reset:"M3 4v6h6M3 10a9 9 0 1 1 1 7",
  tune:"M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z",
  target:"M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 0v4h4",
  bulb:"M9 18h6M10 21h4M8 15c0-2-3-3-3-7a7 7 0 0 1 14 0c0 4-3 5-3 7",
  help:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.8 2.4Q12 12.6 12 14m0 3h.01",
  copy:"M8 8h12v13H8zM4 16V3h11", note:"M4 4h16v11l-5 5H4zM8 9h8m-8 4h4m3 7v-5h5",
  info:"M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 16v-5m0-4h.01",
  compare:"M3 7h16l-4-4m6 14H5l4 4", folder:"M2 5h8l2 2h10v12H2z",
};
function icon(name, size = 17) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
const titles = ["micrograd", "nn-zero-to-hero", "minbpe", "nanoGPT", "llm.c", "nanochat", "autoresearch",
  "Prompt Engineering", "OpenAI Cookbook", "RAG from Scratch", "GenAI Agents", "MCP for Beginners",
  "DeepEval", "Phoenix", "Ollama", "vLLM"];
const hosted = window.hostedLabs;
const storageKey = "karpathy-labs:v1";
const sessions = new Map();
let labs = [], current, view = "experiment", saved = {}, toastTimer;
const here = () => sessions.get(current.id);
const done = id => saved[id]?.solved && saved[id]?.answered;
const defaults = lab => Object.fromEntries(Object.entries(lab.fields).map(([key, f]) => [key, f.default]));
const refURL = lab => `${lab.url}/blob/${lab.revision}/${lab.reference}`;

function toast(message) {
  const box = $("#toast");
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.hidden = true, 3000);
}
function readProgress() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    return data && typeof data==="object" && !Array.isArray(data) ? data : {};
  } catch { return saved; }
}
function save(id, edits) {
  // A second tab may have completed another lab since this one was opened.
  saved = {...saved, ...readProgress()};
  saved[id] = {...saved[id], ...edits};
  try { localStorage.setItem(storageKey, JSON.stringify(saved)); return true; }
  catch { toast("Browser storage is unavailable. Changes last until reload."); return false; }
}
async function api(url, options) {
  const response = await fetch(url, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed. Check the terminal.");
  return data;
}
function renderRail() {
  const complete = labs.filter(l => done(l.id)).length;
  $("#count").textContent = `${complete} / ${labs.length}`;
  $("#segments").innerHTML = labs.map(l => `<i class="${done(l.id)?'filled':l === current?'active':''}"></i>`).join("");
  const scroll = $("#labs").scrollTop;
  $("#labs").innerHTML = [...new Set(labs.map(l => l.group))].map(group => `
    <section><h2>${esc(group)}</h2>
      ${labs.filter(l => l.group === group).map(l => `
        <a href="#${l.id}" ${l === current ? 'aria-current="page"' : ''} title="${esc(l.title)}">
          <span class="index">${number(l.number)}</span><span>${titles[l.number-1]}</span>
          ${done(l.id) ? '<span class="finished" aria-label="Complete">'+icon('check',14)+'</span>' :
            saved[l.id]?.solved || saved[l.id]?.answered ? '<span class="half" aria-label="In progress"></span>' :
            l === current ? '<i class="here"></i>' : ''}
        </a>`).join("")}
    </section>`).join("");
  $("#labs").scrollTop = scroll;
}
function pageLink(offset, compact=false) {
  const target = labs[current.number-1+offset];
  const back = offset < 0;
  if (!target) return "";
  const label = back ? "Previous lab" : "Next lab";
  const title = esc(target.title);
  if (compact) {
    return `<a class="secondary ${back?'prev':''}" href="#${target.id}" title="${title}" aria-label="${label} · ${title}">${back?icon("left"):'<span>Next lab</span>'+icon("arrow")}</a>`;
  }
  return `<a href="#${target.id}" class="foot-link ${back?'':'ahead'}">
    ${back?icon("left",20):""}<span><small>${label} · ${number(target.number)}</small>${title}</span>${back?"":icon("arrow",20)}</a>`;
}
function menu(open) {
  document.body.classList.toggle("menu-open", open);
  $("#shade").hidden = !open;
  $("#open-menu").setAttribute("aria-expanded", open);
  $("main").inert = open;
  if (open) {
    $("#close-menu").focus();
    $("#labs [aria-current]")?.scrollIntoView({block:"nearest"});
  }
}
function navigate() {
  if ($("#preset-dialog").open) $("#preset-dialog").close();
  $("#toast").hidden = true;
  const slug = location.hash.slice(1);
  current = labs.find(l => l.id === slug || String(l.number) === slug) || labs[0];
  if (!sessions.has(current.id)) {
    sessions.set(current.id, {params:defaults(current), preset:"", run:null, pinned:null, busy:false, error:""});
  }
  document.title = `${number(current.number)} · ${current.title} — Karpathy Labs`;
  menu(false);
  renderRail();
  $("#labs [aria-current]")?.scrollIntoView({block:"nearest"});
  $("#crumb").innerHTML = `<b>${esc(current.group)}</b> ${icon("right",13)} <span>Lab ${number(current.number)} of ${labs.length}</span>`;
  $("#github").href = current.url;
  $("#github").setAttribute("aria-label", "View "+current.id+" on GitHub");
  $("#page-arrows").innerHTML = pageLink(-1,true)+pageLink(1,true);
  $("#intro").innerHTML = `<div class="eyebrow"><i></i>${esc(current.engine)}</div>
    <h1>${esc(current.title)}</h1><p>${esc(current.intro)}</p>`;
  $("#footer").innerHTML = pageLink(-1)+pageLink(1);
  changeView("experiment");
  window.scrollTo(0,0);
}
function changeView(next) {
  view = next;
  $$("[data-view]").forEach(b => {
    if (b.dataset.view === view) b.setAttribute("aria-current","page");
    else b.removeAttribute("aria-current");
  });
  $("#workspace").className = view;
  $("#tools").innerHTML = "";
  unwatchCharts();
  if (view === "experiment") experiment();
  if (view === "walkthrough") walkthrough();
  if (view === "code") source();
}
function input(key, f, value) {
  const field = `field-${key}`;
  const help = f.help ? `<small id="${field}-help">${esc(f.help)}</small>` : "";
  const attrs = `id="${field}" name="${key}" ${help?'aria-describedby="'+field+'-help"':''} required`;
  const label = `<label for="${field}">${esc(f.label)}</label>`;
  if (f.type === "select") {
    return `<div class="field">${label}<select ${attrs}>${f.options.map(o=>`<option ${o===value?"selected":""}>${esc(o)}</option>`).join("")}</select>${help}</div>`;
  }
  if (f.type === "int" || f.type === "float") {
    const limits = `min="${f.min}" max="${f.max}" step="${f.step}"`;
    return `<div class="field numeric"><div class="row between">${label}<input type="number" ${attrs} ${limits} value="${esc(value)}"></div>
      <input type="range" aria-label="${esc(f.label)} slider" data-slide="${key}" ${limits} value="${esc(value)}">${help}</div>`;
  }
  const control = f.type === "textarea" ?
    `<textarea ${attrs} maxlength="${f.max}" rows="${Math.min(9,Math.max(3,f.default.split("\n").length+1))}" spellcheck="false">\n${esc(value)}</textarea>` :
    `<input type="text" ${attrs} maxlength="${f.max}" value="${esc(value)}">`;
  return `<div class="field">${label}${control}${help}</div>`;
}
function sliderFill(slider) {
  const fraction = (slider.valueAsNumber - Number(slider.min))/(slider.max - slider.min);
  slider.style.setProperty("--fill", fraction*100+"%");
}
// A personal preset keeps only the inputs, so edits to demo.py still take effect.
const personal = () => saved[current.id]?.presets || [];
function presetOptions() {
  const choice = here().preset;
  const options = Object.keys(current.presets).map(key =>
    `<option value="${esc(key)}">${esc(key)}</option>`);
  const mine = personal().map(p =>
    `<option value="_saved-${p.id}">${esc(p.name)}</option>`);
  const select = $("#preset");
  select.innerHTML = `<option value="">Starting values</option>${options.join("")}
    ${mine.length ? `<optgroup label="My presets">${mine.join("")}</optgroup>` : ""}
    <option disabled hidden value="_custom">Custom settings</option>`;
  select.value = choice;
}
function openPresets() {
  const dialog = $("#preset-dialog"), name = $("#preset-name"), lab = current;
  const s = here();
  const list = $("#my-presets");
  const redraw = () => {
    list.hidden = !personal().length;
    list.innerHTML = personal().map((p,i) => `<div class="row between">
      <button type="button" class="plain" data-load="${i}" title="Run these inputs">${icon("play",13)}${esc(p.name)}</button>
      <button type="button" class="plain remove" data-remove="${i}" aria-label="Remove ${esc(p.name)}">Remove</button>
    </div>`).join("");
    $$("[data-load]").forEach(b=>b.onclick=()=>{
      dialog.close();
      loadPreset("_saved-"+personal()[b.dataset.load].id);
    });
    $$("[data-remove]").forEach(b=>b.onclick=()=>{
      const item = personal()[b.dataset.remove];
      if (b.dataset.confirm !== "yes") {
        b.dataset.confirm = "yes";
        b.textContent = "Confirm removal";
        b.setAttribute("aria-label","Confirm removal of "+item.name);
        return;
      }
      save(lab.id, {presets:personal().filter(p=>p.id!==item.id)});
      if (s.preset==="_saved-"+item.id) s.preset = "_custom";
      presetOptions();
      redraw();
      name.focus();
    });
  };
  $("#preset-close").onclick = () => dialog.close();
  $("#preset-cancel").onclick = () => dialog.close();
  $("#preset-form").onsubmit = e => {
    e.preventDefault();
    if (current!==lab) return dialog.close();
    const label = name.value.trim();
    if (!label || personal().some(p=>p.name.toLowerCase()===label.toLowerCase())) {
      name.setCustomValidity(label ? "That name is already in use. Choose another name." : "Enter a name.");
      name.reportValidity();
      return;
    }
    if (!$("#controls").checkValidity()) {
      dialog.close();
      $("#controls").reportValidity();
      return;
    }
    const item = {id:Date.now(), name:label, params:{...s.params}};
    const persisted = save(lab.id, {presets:[...personal(),item]});
    s.preset = "_saved-"+item.id;
    presetOptions();
    dialog.close();
    if (persisted) toast("Preset saved in this browser");
  };
  name.setCustomValidity("");
  name.oninput = () => name.setCustomValidity("");
  name.value = "";
  redraw();
  dialog.showModal();
  name.focus();
}
function experiment() {
  const s = here();
  $("#workspace").innerHTML = `<div class="work-grid">
    <div id="output" class="output" aria-live="polite"></div>
    <div class="aside-stack">
      <form class="panel controls" id="controls">
        <div class="row between"><h2>${icon("tune",18)} Controls</h2>
          <button type="button" class="plain subtle" id="reset">${icon("reset",14)}Reset</button>
        </div>
        <div class="field preset">
          <div class="row between"><label for="preset">Preset</label>
            <button type="button" class="plain" id="save-preset">${icon("folder",14)}Save preset</button>
          </div>
          <select id="preset"></select>
        </div>
        <div id="fields">${Object.entries(current.fields).map(([k,f])=>input(k,f,s.params[k])).join("")}</div>
        <div class="run-wrap">
          <button class="primary run" type="submit" id="run"></button>
          <div id="state" role="status"></div>
          ${hosted?.enabled ? '<small class="remote-note">Custom inputs go to Modal. Use fictional data.</small>' : ""}
        </div>
      </form>
    </div></div>`;
  const controls = $("#controls");
  presetOptions();
  $("#save-preset").onclick = openPresets;
  $$("[data-slide]").forEach(sliderFill);
  controls.addEventListener("input", e => {
    const t = e.target;
    if (t.id === "preset") return;
    const key = t.dataset.slide || t.name;
    if (!key) return;
    const field = $("#field-"+key);
    if (t.dataset.slide) field.value = t.value;
    if (field.type === "number") {
      const slider = $(`[data-slide="${key}"]`);
      if (field.value !== "") slider.value = field.value;
      sliderFill(slider);
      s.params[key] = field.value === "" ? "" : field.valueAsNumber;
    } else s.params[key] = field.value;
    s.preset = "_custom";
    $("#preset").value = s.preset;
    status();
  });
  $("#preset").onchange = e => loadPreset(e.target.value);
  $("#reset").onclick = () => loadPreset("");
  controls.onsubmit = e => {
    e.preventDefault();
    if (!s.busy) run(true);
  };
  results();
  if (!s.busy && !s.run && !s.error) run(false);
}
function loadPreset(preset) {
  const s = here();
  s.preset = preset;
  const custom = personal().find(p=>"_saved-"+p.id===preset);
  const inputs = custom?.params || current.presets[preset] || {};
  s.params = {...defaults(current), ...inputs};
  s.error = "";
  experiment();
  if (!s.busy) run(true);
}
function status() {
  const s = here();
  const pending = s.run && JSON.stringify(s.params) !== JSON.stringify(s.run.params);
  const recorded = hosted?.example(current.id, s.params);
  const unavailable = hosted && !hosted.enabled && !recorded;
  $("#run").disabled = s.busy || !!unavailable;
  $("#reset").disabled = s.busy;
  $("#save-preset").disabled = s.busy;
  $("#preset").disabled = s.busy;
  const button = unavailable ? "Live runs offline" : recorded ? "Replay example" : "Run experiment";
  const waiting = hosted ? (s.recorded ? "Loading example…" : "Running on Modal…") : "Running locally…";
  $("#run").innerHTML = s.busy ? '<i class="spinner"></i>'+waiting : icon("play",15)+button;
  const lastRun = s.recorded ? "Recorded example" : (hosted ? "Live run · " : "Local run · ")+s.time;
  $("#state").textContent = s.busy ? (hosted ? (s.recorded ? "Recorded example" : "The first run may take a minute") : "Working on this computer") :
    unavailable ? "Choose a built-in preset or reset the controls." :
    s.error ? "Review the result above and try again" :
    hosted && !recorded && pending ? "Inputs changed · Live run" :
    pending ? "Inputs changed · Run to update" : s.run ? lastRun : "Ready to run";
  $("#state").classList.toggle("changed", !!pending);
}
async function run(userRun) {
  const lab = current, s = here();
  const params = {...s.params};
  if (s.busy) return;
  const recorded = Boolean(hosted?.example(lab.id, params));
  s.recorded = recorded;
  s.busy = true;
  s.error = "";
  results();
  const start = performance.now();
  try {
    const data = hosted ? await hosted.run(lab.id, params) : await api("/api/run", {method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({lab:lab.id, params})});
    s.run = data;
    const ms = performance.now()-start;
    s.time = ms < 1000 ? Math.max(1, Math.round(ms))+" ms" : (ms/1000).toFixed(1)+" s";
    if (data.solved && !saved[lab.id]?.solved) {
      save(lab.id, {solved:true});
      if (lab === current) toast(done(lab.id)?"Lab complete":"Challenge solved · Try the knowledge check");
      renderRail();
    }
  } catch (error) {
    s.error = !hosted && error.message === "Failed to fetch" ? "The server is offline. Restart python3 learn.py and try again." : error.message;
  } finally {
    s.busy = false;
    if (current === lab && view === "experiment") {
      results();
      const result = $("#output .error") || $("#output .readout");
      if (userRun && result && result.getBoundingClientRect().top < -15) {
        result.scrollIntoView({block:"start"});
      }
    } else if (current === lab && view === "walkthrough") refreshChecklist();
  }
}

function actions() {
  const s = here();
  const disabled = !s.run || s.busy ? "disabled" : "";
  $("#tools").innerHTML = `
    <button class="plain jump" id="jump">${icon("tune",15)}Controls</button>
    <button class="plain" id="pin" aria-pressed="${!!s.pinned}" ${disabled}>${icon("pin",15)}${s.pinned?"Unpin":"Pin run"}</button>
    <button class="plain" id="export" title="Save the last run as JSON" ${disabled}>${icon("download",15)}Export</button>`;
  $("#jump").onclick = () => {
    $("#controls").scrollIntoView({block:"start"});
    $("#preset").focus({preventScroll:true});
  };
  $("#pin").onclick = () => {
    s.pinned = s.pinned ? null : s.run;
    results();
    toast(s.pinned ? "Pinned · Change one input and run again" : "Comparison removed");
  };
  $("#export").onclick = () => {
    const blob = new Blob([JSON.stringify(s.run, null, 2)], {type:"application/json"});
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${current.id}-run.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 2000);
    toast("Run exported · Replay it with --config");
  };
}
function compare(s) {
  if (!s.pinned) return "";
  const previous = s.pinned.params;
  const diffs = Object.keys(previous).filter(key => s.run.params[key] !== previous[key]);
  const title = diffs.length ? "Changes since pinned run" : "Pinned run";
  return `<details class="panel comparison">
    <summary>${icon("compare")} ${title}<span>${diffs.length} inputs changed</span></summary>
    <div class="body">
      ${diffs.length?tableHTML(["Input","Pinned","Current"],diffs.map(k=>[current.fields[k].label,previous[k],s.run.params[k]])):"<p>Change a control and run again to compare results.</p>"}
      <p>First output from the pinned run</p>${blockHTML(s.pinned.blocks[0],true)}
      <button class="secondary" type="button" id="restore" ${s.busy?"disabled":""}>${icon("reset",15)}Restore pinned inputs</button>
    </div></details>`;
}
function challenge() {
  const s = here(), progress = saved[current.id] || {};
  return `<section class="panel challenge ${progress.solved?'solved':''}">
    <div class="marker">${icon(progress.solved?"check":"target",22)}</div><div>
      <h2>${s.run?.solved ? "Challenge solved" : progress.solved ? "Solved in an earlier run" : "Your challenge"}</h2>
      <p>${esc(current.challenge)}</p>
      <div class="row flex-wrap">
        <button class="plain hint" aria-expanded="false" aria-controls="hint">${icon("bulb",15)}<span>Show hint</span></button>
        <button class="plain next-quiz" id="go-quiz">${progress.answered?"Review quiz":"Knowledge check"} ${icon("arrow",15)}</button>
      </div>
      <p id="hint" hidden>${esc(current.hint)}</p>
    </div></section>`;
}
function results() {
  unwatchCharts();
  status();
  actions();
  const s = here(), data = s.run;
  const error = s.error ? `<div class="error" role="alert"><strong>Run stopped</strong><p>${esc(s.error)}</p>${data?"<small>The last successful result is shown below.</small>":""}</div>` : "";
  let body = "";
  if (data) {
    const metrics = Object.entries(data.metrics).map(([label,value]) => {
      const size = String(value).length > 8 ? "compact" : "";
      const old = s.pinned?.metrics[label];
      const formatted = typeof value === "number" && Number.isInteger(value) ? value.toLocaleString("en-GB") : value;
      return `<div><dt>${esc(label)}</dt><dd class="${size}">${esc(formatted)}</dd>
        ${s.pinned?`<small>${icon("pin",12)} ${esc(old ?? "—")}</small>`:""}</div>`;
    }).join("");
    body = `<section class="readout ${s.busy?'updating':''}">
      <dl class="metrics">${metrics}</dl>
      ${blockHTML(data.blocks[0],true)}
      <div class="insight">${icon("info",17)}<span>${esc(data.insight)}</span></div>
    </section>${compare(s)}`;
  } else if (s.busy) {
    body = `<div class="readout loading"><i class="spinner"></i><strong>${hosted ? "Opening" : "Running"} ${esc(current.id)}${hosted ? "" : " locally"}</strong><span>Preparing the first result…</span></div>`;
  }
  $("#output").innerHTML = error + body + challenge() + (data ? data.blocks.slice(1).map(b=>blockHTML(b)).join("") : "");
  $(".hint").onclick = () => {
    const hint = $("#hint");
    hint.hidden = !hint.hidden;
    $(".hint").setAttribute("aria-expanded", !hint.hidden);
    $(".hint span").textContent = hint.hidden ? "Show hint" : "Hide hint";
  };
  $("#go-quiz").onclick = () => {
    changeView("walkthrough");
    $("#quiz").scrollIntoView({block:"center"});
    $("#quiz h2").focus({preventScroll:true});
  };
  if ($("#restore")) $("#restore").onclick = () => {
    s.params = {...s.pinned.params};
    s.preset = "_custom";
    experiment();
    run(false);
  };
  watchCharts();
}

function tableHTML(headers, rows) {
  return `<div class="table-wrap"><table>
    <thead><tr>${headers.map(h=>`<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(row=>`<tr>${row.map(cell=>`<td class="${typeof cell==='number'?'figure':''}">${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function blockHTML(block, dark=false) {
  let body = "";
  switch (block.kind) {
    case "table": body = tableHTML(block.headers,block.rows); break;
    case "text": body = `<pre class="sample">${esc(block.content)}</pre>`; break;
    case "tokens":
      body = `<div class="token-set">${block.pieces.map(([word,label])=>`<span class="piece ${label==='ignored'?'dim':''}"><strong>${esc(word)}</strong><small>${esc(label)}</small></span>`).join("")}</div>`;
      break;
    case "bars":
      body = `<div class="bars">${block.pairs.map(([name,amount])=>`<div class="bar">
        <code>${esc(name)}</code><div><i style="width:${100*amount}%"></i></div>
        <span>${(100*amount).toFixed(1)}%</span></div>`).join("")}</div>`;
      break;
    case "timeline": {
      const max = Math.max(...block.tracks.map(([,start,len])=>start+len),0.001);
      body = `<div class="tracks">${block.tracks.map(([name,start,len,note])=>`<div class="track">
        <span>${esc(name)}</span><div title="${start} – ${+(start+len).toFixed(3)} ${esc(block.unit)}">
        <i class="${note==='ERROR'?'failure':''}" style="left:${100*start/max}%;width:${100*len/max}%"></i></div>
        <small>${len} ${esc(block.unit)} · ${esc(note)}</small></div>`).join("")}</div>`;
      break;
    }
    case "matrix": body = matrixHTML(block); break;
    case "chart": body = '<div class="plot"></div>'; break;
  }
  return `<section class="block ${dark?'':'panel'} ${block.kind}"><div class="block-head">
    <h2>${esc(block.title)}</h2>${block.kind==="chart"?'<output class="plot-value"></output>':""}
    </div>${body}</section>`;
}
function matrixHTML(b) {
  const n = b.labels.length, axis = b.labels.map(x=>`<small>${esc(x)}</small>`).join("");
  let html = "";
  if (b.causal) html += "<span></span>" + axis;
  b.rows.forEach((row,i) => {
    const label = b.causal ? b.labels[i] : b.labels[n-1-i];
    html += `<small>${esc(label)}</small>`;
    row.forEach((p,j) => {
      const masked = b.causal && j > i;
      const description = b.causal ?
        `Query ${i+1} → key ${j+1} · ${masked?"masked":(p*100).toFixed(2)+"%"}` :
        `x₁ = ${(j/(n-1)).toFixed(2)} · x₂ = ${(1-i/(n-1)).toFixed(2)} · P(1) = ${p.toFixed(3)}`;
      html += `<i data-caption="${esc(description)}" style="--p:${masked?0:0.06+0.94*p}"></i>`;
    });
  });
  if (!b.causal) html += "<span></span>" + axis;
  return `<div class="map ${b.causal?"attention":"boundary"}">
    <div class="matrix-grid" style="--n:${n};--space:${n>20?0:1}px">${html}</div>
    <div class="map-notes">
      <p>${esc(b.axes.join("\n"))}</p>
      <div class="row">0 <i class="ramp"></i> 1</div>
      <output>${b.causal?"Select a cell to see its attention weight.":"Select a cell to inspect the prediction."}</output>
    </div>
  </div>`;
}

// SVG coordinates are in CSS pixels. Redraw on resize to preserve text size.
const charts = new ResizeObserver(entries => {
  for (const entry of entries) if (entry.target.isConnected) drawChart(entry.target);
});
function unwatchCharts() { charts.disconnect(); }
function watchCharts() {
  $$(".plot").forEach(el => charts.observe(el));
  $$(".matrix-grid").forEach(grid => {
    const label = grid.closest(".map").querySelector("output");
    const inspect = e => { if (e.target.dataset.caption) label.textContent = e.target.dataset.caption; };
    grid.onpointerover = inspect;
    grid.onclick = inspect;
  });
}
function drawChart(el) {
  const s = here(), pinned = !!el.closest(".comparison");
  const index = pinned ? 0 : [...$("#output").querySelectorAll(".block:not(.comparison .block)")].indexOf(el.closest(".block"));
  const b = (pinned ? s.pinned : s.run)?.blocks[index];
  if (b?.kind !== "chart" || el.clientWidth === 0) return;
  const prev = !pinned && s.pinned?.blocks.find(other => other.kind === "chart" && other.title === b.title);
  const currentValues = b.values, baseline = prev?.values || [];
  const H = el.clientWidth < 430 ? 192 : 224, W = el.clientWidth;
  const x0 = 43, x1 = W-14, y0 = 15, y1 = H-34;
  const N = Math.max(currentValues.length, baseline.length);
  const maximum = Math.max(...currentValues, ...baseline, 1e-8);
  const scale = 10**Math.floor(Math.log10(maximum));
  const upper = Math.ceil(maximum / scale * 2) * scale / 2;
  const x = i => x0 + (x1-x0)*i/Math.max(1,N-1);
  const y = v => y1 - (y1-y0)*v/upper;
  const axisValue = v => v === 0 ? "0" : v >= 10000 || v < 0.001 ? v.toExponential(0).replace("+","") : String(+v.toPrecision(3));
  const path = values => values.map((v,i)=> `${i?"L":"M"}${x(i).toFixed(2)},${y(v).toFixed(2)}`).join(" ");
  const ink = "var(--plot)";
  const fillId = `shade-${index}-${pinned?"pin":"main"}`;
  const steps = upper/scale === 5 ? 5 : 4;
  let axes = "";
  for (let i=0;i<=steps;i++) {
    const v = upper*i/steps;
    axes += `<line x1="${x0}" x2="${x1}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity=".18" stroke-dasharray="${i?'3 4':'none'}" />
      <text x="${x0-10}" y="${y(v)+4}" text-anchor="end">${axisValue(v)}</text>`;
  }
  const labelCount = Math.max(2,Math.floor((x1-x0)/45));
  const increment = Math.max(1,Math.ceil((N-1)/labelCount));
  for (let i=0;i<N;i++) {
    if ((i%increment || (i !== 0 && N-1-i < increment*.7)) && i!==N-1) continue;
    axes += `<text x="${x(i)}" y="${y1+24}" text-anchor="middle">${b.start+i}</text>`;
  }
  const line = path(currentValues);
  const dots = currentValues.length <= 16 ? currentValues.map((v,i) =>
    `<circle cx="${x(i)}" cy="${y(v)}" r="3.7" fill="var(--surface)" stroke="${ink}" stroke-width="2"/>`).join("") : "";
  el.innerHTML = `<svg width="100%" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs><linearGradient id="${fillId}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${ink}" stop-opacity=".26"/><stop offset="1" stop-color="${ink}" stop-opacity=".012"/></linearGradient></defs>
    ${axes}
    <path d="${line} L${x(currentValues.length-1)} ${y1} L${x0} ${y1} Z" fill="url(#${fillId})"/>
    ${baseline.length?`<path d="${path(baseline)}" stroke="var(--baseline)" fill="none" stroke-width="2.5" stroke-dasharray="4 5"/>`:""}
    <path d="${line}" fill="none" stroke="${ink}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    <line class="cursor" y1="${y0}" y2="${y1}" stroke="currentColor" stroke-opacity=".38" stroke-dasharray="3 3"/>
    <circle class="point" r="5" fill="${ink}" stroke="var(--surface)" stroke-width="2"/>
  </svg>`;
  const output = el.closest(".chart").querySelector(".plot-value");
  const guide = el.querySelector(".cursor"), point = el.querySelector(".point");
  el.tabIndex=0;
  el.setAttribute("role","slider");
  el.setAttribute("aria-label", b.title+" · "+b.unit);
  el.setAttribute("aria-valuemin", b.start);
  el.setAttribute("aria-valuemax", currentValues.length-1+b.start);
  let selected = currentValues.length-1;
  function inspect(at) {
    selected = Math.max(0,Math.min(at,currentValues.length-1));
    const value = currentValues[selected];
    const label = `${b.unit} ${selected+b.start} · ${+value.toPrecision(5)}`;
    point.setAttribute("cx",x(selected));
    point.setAttribute("cy",y(value));
    guide.setAttribute("x1",x(selected));
    guide.setAttribute("x2",x(selected));
    output.innerHTML = (baseline.length ? '<span class="pin-legend">Pinned</span>' : "") + esc(label);
    el.setAttribute("aria-valuetext",label);
    el.setAttribute("aria-valuenow",selected+b.start);
  }
  el.onpointermove = el.onpointerdown = e => inspect(Math.round((e.clientX-el.getBoundingClientRect().left-x0)/(x1-x0)*(N-1)));
  el.onpointerleave = () => inspect(currentValues.length-1);
  el.onkeydown = e => {
    const keys = {ArrowLeft:selected-1,ArrowRight:selected+1,Home:0,End:currentValues.length-1};
    if (e.key in keys) {e.preventDefault();inspect(keys[e.key]);}
  };
  inspect(selected);
}

function refreshChecklist() {
  const progress = saved[current.id] || {};
  const task = (flag,label) => `<div class="row ${flag?'met':''}"><span>${flag?icon("check",15):""}</span>${label}</div>`;
  $("#checklist").innerHTML = `<h2>${done(current.id)?"Lab complete":"Finish this lab"}</h2>
    ${task(progress.solved,"Solve the challenge")}
    ${task(progress.answered,"Pass the knowledge check")}
    ${done(current.id) && current.number<labs.length ?
      `<a class="primary" href="#${labs[current.number].id}">Next lab ${icon("arrow")}</a>` :
      `<button class="primary" data-experiment>${icon("flask")} Back to experiment</button>`}`;
}
function walkthrough() {
  const q = current.quiz;
  const completed = saved[current.id]?.answered;
  $("#workspace").innerHTML = `<div class="work-grid"><div class="reading">
    <article class="panel lesson">
      ${current.walk.map(([title,paragraph],i) => `<section><span>${number(i+1)}</span><div>
        <h2>${esc(title)}</h2><p>${esc(paragraph)}</p>
      </div></section>`).join("")}
      <button class="secondary" data-experiment>Try it in the experiment ${icon("arrow")}</button>
    </article>
    <section class="panel quiz" id="quiz">
      <h2 tabindex="-1">${icon("help",20)} Knowledge check</h2>
      <p>${esc(q.question)}</p>
      <div class="options">${q.options.map((opt,i)=>`<button data-choice="${i}">
        <span>${String.fromCharCode(65+i)}</span>${esc(opt)}</button>`).join("")}</div>
      <p id="verdict" role="status" hidden></p>
    </section>
    <section class="panel make"><h2>${icon("code",20)} Make it yours</h2><p>${esc(current.edit)}</p>
      <button class="plain" data-source>Inspect the Python ${icon("arrow",16)}</button></section>
  </div><div class="aside-stack">
    <div class="panel" id="checklist"></div>
    <div class="panel notes"><h2><label for="notes">${icon("note")} My notes</label></h2>
      <textarea id="notes" rows="8" maxlength="8000" placeholder="What did you change? What surprised you?">${esc(saved[current.id]?.notes || "")}</textarea>
      <small>Saved only in this browser.</small>
    </div>
  </div></div>`;
  refreshChecklist();
  const answer = (i,first=false) => {
    const success = i === q.answer;
    $$("[data-choice]").forEach((b,n)=>{
      b.className = n===i ? (success ? "correct":"wrong") : "";
      b.setAttribute("aria-pressed",i===n);
    });
    const verdict = $("#verdict");
    verdict.hidden = false;
    verdict.className = success ? "correct":"wrong";
    verdict.textContent = success ? "Correct. "+q.why : "Try again. The walkthrough above has a clue.";
    if (success && !first && !saved[current.id]?.answered) {
      save(current.id, {answered:true});
      refreshChecklist();
      renderRail();
      toast(done(current.id) ? "Lab complete" : "Knowledge check passed");
    }
  };
  $$("[data-choice]").forEach((btn,i)=>btn.onclick=()=>answer(i));
  if (completed) answer(q.answer,true);
  $("#notes").oninput = e => save(current.id,{notes:e.target.value});
}
function highlight(source) {
  // Lightweight, offline highlighting. Escape every fragment, including comments.
  const tokens = /(#[^\n]*|\/\/[^\n]*|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\b(?:def|class|if|elif|else|try|except|finally|for|from|as|import|return|yield|in|is|not|and|or|while|with|break|raise|async|await|lambda|int|float|void|enum|char|const|True|False|None|true|false|null)\b|\b\d+(?:\.\d+)?\b)/g;
  return source.split("\n").map((line,i)=>`<span class="loc" data-n="${i+1}">${line.split(tokens).map((s,j)=>{
    if (j%2===0) return esc(s);
    const kind = /^#|^\/\//.test(s) ? "comment" : /^['"]/.test(s) ? "string" : /^\d/.test(s) ? "digit" : "word";
    return `<b class="${kind}">${esc(s)}</b>`;
  }).join("")}</span>`).join("\n");
}
async function copy(value) {
  try { await navigator.clipboard.writeText(value);toast("Copied"); }
  catch { toast("Select the text and use the copy shortcut."); }
}
async function source() {
  const lab = current;
  $("#workspace").innerHTML = `<div class="panel make"><h2>${icon("code",19)} Make it yours</h2>
    <p>${esc(lab.edit)}</p>
    <p class="small">${hosted ? "This is the example code used for this edition of the labs. To edit it, work in a local copy." : "This view reads the files on disk. Save edits in your editor, then run the experiment again. Refresh the page after changing lesson.json."}</p>
    <div class="row flex-wrap">
      <button data-experiment class="secondary">Back to experiment ${icon("arrow")}</button>
      <a class="plain ref" target="_blank" rel="noopener noreferrer" href="${esc(refURL(lab))}">Read the original source ${icon("external",15)}</a>
    </div>
    </div>
    <div class="panel codebox"><div id="files" class="row between">Reading source…</div>
    <pre id="source-text" tabindex="0"></pre></div>
    <div class="panel cli"><h2>Run from the project root</h2>
      <code>python3 ${esc(lab.id)}/demo.py --help</code>
      <code>python3 ${esc(lab.id)}/demo.py --config ~/Downloads/${esc(lab.id)}-run.json</code>
      <p class="small">The second command replays a JSON file you exported from this experiment.</p>
    </div>`;
  try {
    const files = hosted ? await hosted.source(lab.id) : await api("/api/source/"+lab.id);
    if (lab!==current || view!=="code") return;
    const names = Object.keys(files);
    $("#files").innerHTML = `<div class="row flex-wrap">${names.map((n,i)=>`<button class="plain" data-file="${i}">${esc(n)}</button>`).join("")}</div>
      <div class="row"><button class="icon" id="reload-code" aria-label="Reload source files" title="Reload source files">${icon("reset")}</button>
      <button class="icon" id="copy-code" aria-label="Copy code" title="Copy code">${icon("copy")}</button></div>`;
    const select = (i) => {
      const code = files[names[i]];
      $$("[data-file]").forEach((b,j)=>b.setAttribute("aria-pressed", i===j));
      $("#source-text").innerHTML = highlight(code);
      $("#source-text").scrollTo(0,0);
      $("#copy-code").onclick = () => copy(code);
    };
    $$("[data-file]").forEach((b,i)=>b.onclick=()=>select(i));
    $("#reload-code").onclick=()=>source();
    select(0);
  } catch(error) {
    if (lab===current && view==="code") $("#files").textContent = error.message;
  }
}

function syncProgress(event) {
  if (event.key!==storageKey && event.key!==null) return;
  const before = saved;
  saved = readProgress();
  if (!current) return;
  const id = current.id, prev = before[id] || {}, next = saved[id] || {};
  if (labs.some(l=>before[l.id]?.solved!==saved[l.id]?.solved || before[l.id]?.answered!==saved[l.id]?.answered)) {
    renderRail();
  }
  if (view==="experiment") {
    if (JSON.stringify(prev.presets)!==JSON.stringify(next.presets)) {
      if ($("#preset-dialog").open) {
        $("#preset-dialog").close();
        toast("Presets were updated in another tab. Reopen Save preset to see them.");
      }
      if (here().preset.startsWith("_saved-") && !personal().some(p=>"_saved-"+p.id===here().preset)) {
        here().preset = "_custom";
      }
      presetOptions();
    }
    if (prev.solved!==next.solved || prev.answered!==next.answered) results();
  } else if (view==="walkthrough") {
    if (prev.solved!==next.solved || prev.answered!==next.answered) refreshChecklist();
    if (document.activeElement!==$("#notes") && prev.notes!==next.notes) $("#notes").value = next.notes || "";
  }
}
async function start() {
  saved = readProgress();
  window.addEventListener("storage",syncProgress);
  $$("[data-icon]").forEach(el => el.innerHTML = icon(el.dataset.icon));
  $(".skip").onclick = e => {
    e.preventDefault();
    $("#workspace").focus();
    $("#workspace").scrollIntoView({block:"start"});
  };
  $("#open-menu").onclick = () => menu(true);
  $("#shade").onclick = $("#close-menu").onclick = () => {menu(false);$("#open-menu").focus();};
  $("#labs").onclick = e => {if (e.target.closest("a")) menu(false);};
  $("#how").onclick = () => {menu(false);$("#help").showModal();};
  $("#dismiss").onclick = $("#got-it").onclick = () => $("#help").close();
  $$("[data-view]").forEach(b=>b.onclick=()=>changeView(b.dataset.view));
  $("#workspace").onclick = e => {
    if (e.target.closest("[data-experiment], [data-source]")) {
      changeView(e.target.closest("[data-source]") ? "code":"experiment");
      $(".tabs-bar").scrollIntoView({block:"nearest"});
    }
  };
  document.addEventListener("keydown",e=>{
    if (e.key==="Escape" && document.body.classList.contains("menu-open")) {menu(false);$("#open-menu").focus();}
    if ((e.metaKey||e.ctrlKey) && e.key==="Enter" && view==="experiment" && !$("dialog[open]") && !$("#shade").offsetWidth) {
      e.preventDefault();
      $("#controls")?.requestSubmit();
    }
  });
  matchMedia("(max-width: 1080px)").addEventListener("change", () => menu(false));
  try {
    if (hosted) {
      $("#how-runs").textContent = "Starting values and built-in presets replay recorded results. Try comparing two runs with Pin run.";
      $("#how-code").innerHTML = "<strong>Explore the code.</strong> The Code view shows the original teaching files. Changes to your own copy stay on your computer.";
      $("#how-privacy").textContent = hosted.enabled ?
        "Custom runs send your inputs to Modal. Qwen runs inside the worker. Keep private details out of your inputs and exports." :
        "Live compute is offline. The recorded examples, walkthroughs, quizzes and code are available.";
    }
    labs = hosted ? await hosted.labs() : await api("/api/labs");
    window.addEventListener("hashchange",navigate);
    navigate();
  } catch (error) {
    $("#workspace").innerHTML = `<div class="error" role="alert">Could not open the labs. ${esc(error.message)}<p>${hosted ? "Check your connection and reload this page." : "Start python3 learn.py in the project folder and reload this page."}</p></div>`;
  }
}
start();
