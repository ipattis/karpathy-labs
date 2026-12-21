"use strict";

const $ = selector => document.querySelector(selector);
const hosted = window.hostedLabs;
const message = $("#message");
const submit = $("#submit");
const cases = $("#cases");
const steps = [...document.querySelectorAll("#path li")];
const scores = new Map();
let examples = [], busy = false;

async function api(request) {
  const options = request ? {method:"POST", headers:{"Content-Type":"application/json"},
                             body:JSON.stringify({message:request})} : {};
  const response = await fetch("/api/capstone", options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request failed. Check the terminal.");
  return result;
}
function updateCases() {
  for (const [i,button] of [...cases.children].entries()) {
    const example = examples[i];
    button.setAttribute("aria-pressed", example === message.value.trim());
    button.disabled = busy;
    const tag = button.firstChild, checked = scores.has(example);
    tag.textContent = checked ? (scores.get(example) ? "✓" : "×") : String(i+1).padStart(2,"0");
    tag.className = checked ? (scores.get(example) ? "pass" : "miss") : "";
    tag.setAttribute("aria-label", checked ? (scores.get(example) ? "Passed" : "Missed") : "Example "+(i+1));
  }
  const passed = [...scores.values()].filter(Boolean).length;
  $("#score").textContent = passed+" / "+examples.length+" passed";
}
function render(data) {
  const times = data.trace_ms, ticket = data.ticket;
  const checked = data.check;
  $("#decision").textContent = data.decision.replaceAll("_"," ");
  $("#reply").textContent = data.reply;
  $("#checked").textContent = "“"+data.request+"”";
  const mode = !hosted ? "" : hosted.visit(data.request) ? "Recorded · " : "Live · ";
  $("#elapsed").textContent = mode+times.visit+" ms";
  $("#metric").hidden = false;
  $("#metric").textContent = checked ?
    (checked.passed ? "✓ Match" : "Miss") + " · Expected "+checked.expected+" · DeepEval" :
    "Custom request · No reference label";
  if (checked) scores.set(data.request, checked.passed);

  const trace = [
    ["extract.ticket", ticket ? ticket.day+" · "+ticket.event+" · "+ticket.tickets+" requested"
      : "The model output did not pass the request checks.",
      "The message needs a clear day, event and ticket count before calling the model."],
    ["find.show", data.evidence || "No single passage confirmed this day and show.",
      "A validated ticket is needed to search the handbook."],
    ["mcp.seats_remaining", data.seats === undefined ? "The tool could not confirm availability."
      : data.seats+" remaining on "+ticket.day+" · "+ticket.tickets+" requested",
      "The seat tool needs a confirmed show."],
  ];
  trace.forEach(([key,detail,reason], i)=>{
    const ran = Object.hasOwn(times,key);
    const row = steps[i];
    row.className = ran ? "ran" : "skipped";
    row.querySelector("span").textContent = ran ? times[key]+" ms" : "Skipped";
    row.querySelector("p").textContent = ran ? detail : reason;
  });
  $("#raw").hidden = false;
  $("#raw pre").textContent = JSON.stringify(data,null,2);
}
function fail(error) {
  $("#error").textContent = !hosted && error.message === "Failed to fetch" ?
    "Restart python3 learn.py and reload this page." : error.message;
  $("#error").hidden = false;
  $("#error").scrollIntoView({block:"nearest"});
}
function onEdit() {
  updateCases();
  $("#error").hidden = true;
  const changed = $("#result").dataset.request && $("#result").dataset.request !== message.value.trim();
  submit.textContent = changed ? "Check new request" : "Check request";
}
$("#visit").onsubmit = async event => {
  event.preventDefault();
  if (busy) return;
  const request = message.value.trim();
  if (!request) return fail(new Error("Enter a visitor request first."));
  $("#error").hidden = true;
  busy = submit.disabled = message.readOnly = true;
  submit.textContent = !hosted ? "Checking locally…" : hosted.visit(request) ? "Loading example…" : "Checking on Modal…";
  $("#result").classList.add("updating");
  updateCases();
  try {
    const data = hosted ? await hosted.check(request) : await api(request);
    render(data);
    $("#result").dataset.request = request;
    const box = $("#result").getBoundingClientRect();
    if (box.top<0 || box.bottom>innerHeight) $("#result").scrollIntoView({block:"start"});
    $("#result").focus({preventScroll:true});
  } catch (error) {
    fail(error);
  } finally {
    busy = submit.disabled = false;
    message.readOnly = Boolean(hosted && !hosted.enabled);
    submit.textContent = "Check request";
    $("#result").classList.remove("updating");
    updateCases();
  }
};
async function start() {
  try {
    if (hosted) {
      $(".privacy").textContent = hosted.enabled ?
        "Practice questions replay saved results. Custom requests go to Modal. Use fictional details. No booking is made." :
        "Replay any practice question. Live requests are offline. No booking is made.";
      if (!hosted.enabled) {
        $("#intro p").textContent = "Choose a practice question and predict how far the assistant will get before it can answer.";
        $("#format").textContent = "Select one of the four examples below to inspect its recorded trace.";
      }
    }
    examples = hosted ? await hosted.questions() : (await api()).questions;
    for (const example of examples) {
      const button = document.createElement("button");
      button.type = "button";
      button.append(document.createElement("span"), document.createTextNode(example));
      button.onclick = () => {
        message.value = example;
        onEdit();
        message.focus({preventScroll:true});
        $("#visit").scrollIntoView({block:"nearest"});
      };
      cases.append(button);
    }
    message.value = examples[0] || "";
    message.readOnly = Boolean(hosted && !hosted.enabled);
    message.oninput = onEdit;
    submit.disabled = false;
    updateCases();
  } catch (error) {
    fail(error);
  }
}
start();
