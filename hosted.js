"use strict";

// Loaded only by the Pages export. A missing API never sends input elsewhere.
window.hostedLabs = (() => {
  const script = document.currentScript;
  const endpoint = script.dataset.api;
  const version = new URL(script.src).search;
  let runs = {}, visits = [];
  async function read(path) {
    const response = await fetch("./data/" + path + ".json" + version, { credentials:"omit" });
    if (!response.ok) throw new Error("Could not load the examples. Reload this page to try again.");
    return response.json();
  }
  async function live(path, payload) {
    if (!endpoint) throw new Error("Live runs are offline. Choose a built-in example to continue.");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 130000);
    try {
      const response = await fetch(endpoint + "/api/" + path, {
        method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify(payload),
        credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal, redirect:"error"
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) {
        throw new Error(data?.error || "Live runs are unavailable. Try again later or choose a built-in example.");
      }
      return data;
    } catch (error) {
      if (error.name === "AbortError") throw new Error("This run took too long. Try a smaller experiment.");
      if (error instanceof TypeError) throw new Error("Could not reach Modal. The built-in examples still work.");
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
  function example(id, params) {
    return runs[id]?.find(item =>
      Object.keys(item.params).length === Object.keys(params).length &&
      Object.entries(item.params).every(([k, v]) => params[k] === v));
  }
  const visit = request => visits.find(item => item.request === request);
  return {
    enabled: Boolean(endpoint),
    async labs() {
      const course = await read("course");
      runs = course.runs;
      return course.labs;
    },
    source: id => read("source/" + encodeURIComponent(id)),
    example,
    run: (lab, params) => example(lab, params) || live("run", {lab, params}),
    async questions() {
      visits = await read("visits");
      return visits.map(item => item.request);
    },
    visit,
    check: message => visit(message) || live("capstone", {message})
  };
})();
