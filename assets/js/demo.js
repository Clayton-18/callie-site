// Shared code for the demo forms (/demo/a one page, /demo/b step by step).
// Both send the same fields to the same endpoint and end on the same "your demo is ready" screen.
(function () {
  var API = location.hostname === "localhost" ? "http://localhost:8792/api/lead" : "https://app.callieanswers.com/api/lead";
  var DEMO_TEL = "+14697471396", DEMO_SHOW = "(469) 747-1396";
  // Meta Pixel. Empty = off. Put the Callie pixel ID here to turn it on (privacy + cookies pages already cover it).
  var PIXEL_ID = "1149812437662508";
  var form = document.getElementById("demo-form");
  if (!form) return;
  var variant = form.getAttribute("data-variant");
  var qs = new URLSearchParams(location.search);
  var started = 0;

  // Pixel events: PageView on load, DemoFormStart on first touch, Lead on submit. Each carries the form version.
  if (PIXEL_ID && !/^localhost$/.test(location.hostname)) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
    if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;
    s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", PIXEL_ID);
    window.fbq("track", "PageView");
  }
  function pixel(kind, name, params, opts) { if (window.fbq) window.fbq(kind, name, params, opts); }

  // Keep ad tracking (utm_*, fbclid) for the whole visit, even if the URL changes.
  var KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var track = {};
  try { track = JSON.parse(sessionStorage.getItem("callie_track") || "{}"); } catch (e) {}
  KEYS.forEach(function (k) { if (qs.get(k)) track[k] = qs.get(k); });
  try { sessionStorage.setItem("callie_track", JSON.stringify(track)); localStorage.setItem("callie_variant", variant); } catch (e) {}

  function touch() { if (!started) { started = Date.now(); pixel("trackCustom", "DemoFormStart", { form_version: variant }); } }
  form.addEventListener("input", touch, true);
  form.addEventListener("change", touch, true);

  // Mobile number: format as (214) 555-0100 while typing.
  var phone = form.querySelector("[name=phone]");
  if (phone) phone.addEventListener("input", function () {
    var d = phone.value.replace(/\D/g, "");
    if (d.length === 11 && d[0] === "1") d = d.slice(1);
    d = d.slice(0, 10);
    phone.value = d.length > 6 ? "(" + d.slice(0, 3) + ") " + d.slice(3, 6) + "-" + d.slice(6) : d.length > 3 ? "(" + d.slice(0, 3) + ") " + d.slice(3) : d;
    phone.removeAttribute("aria-invalid");
  });

  var agree = form.querySelector("[name=agree]");
  agree.addEventListener("change", function () { agree.removeAttribute("aria-invalid"); clearErr(); });

  // Same math as the server: missed calls a week x 4.33 weeks x half were jobs x job value.
  var JOB = { "under-150": [100, "$150"], "150-500": [300, "$300"], "500-1500": [900, "$900"], "1500-plus": [2000, "$2,000"] };
  var MISS = { "0-2": 1, "3-5": 4, "6-10": 8, "10-plus": 12 };
  function loss(job, missed) {
    if (!JOB[job] || !MISS[missed]) return 0;
    return Math.max(100, Math.round(MISS[missed] * 4.33 * 0.5 * JOB[job][0] / 100) * 100);
  }
  function money(n) { return "$" + n.toLocaleString("en-US"); }
  function val(name) {
    var el = form.querySelector("[name=" + name + "]:checked") || form.querySelector("[name=" + name + "]:not([type=radio])");
    return el ? el.value.trim() : "";
  }
  function industry() {
    var v = val("industry");
    if (v === "__other") v = (form.querySelector("[name=industry_other]") || {}).value || "";
    return v.trim();
  }

  var err = form.querySelector(".err");
  function showErr(msg) { err.textContent = msg; err.classList.add("on"); err.scrollIntoView({ block: "nearest", behavior: "smooth" }); }
  function clearErr() { err.classList.remove("on"); }

  // ---- Version B: one question per screen ----
  var steps = [].slice.call(form.querySelectorAll(".qstep"));
  var at = 0;
  function show(i) {
    steps[at].classList.remove("on"); at = i; steps[at].classList.add("on"); clearErr();
    var bar = form.querySelector(".prog .bar i"), n = form.querySelector(".prog .n");
    if (bar) bar.style.width = ((at + 1) / steps.length * 100) + "%";
    if (n) n.textContent = "Step " + (at + 1) + " of " + steps.length;
    if (at === 3) {
      var l = loss(val("job_value"), val("missed_calls"));
      var box = form.querySelector("#loss-preview");
      if (box && l) { box.querySelector("strong").textContent = "About " + money(l) + " a month"; box.hidden = false; }
    }
    var first = steps[at].querySelector("input.in");
    if (first && at > 0) setTimeout(function () { first.focus({ preventScroll: true }); }, 280);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function stepOk(i) {
    var s = steps[i], need = s.getAttribute("data-need");
    if (need === "industry") { if (!industry()) return "Pick one, or type what you do."; }
    if (need === "missed_calls" && !val("missed_calls")) return "Pick one.";
    if (need === "job_value" && !val("job_value")) return "Pick one.";
    if (need === "names") { if (!val("business_name")) return "Please add your business name."; if (!val("first_name")) return "Please add your first name."; }
    return "";
  }
  if (steps.length) {
    steps[0].classList.add("on");
    form.addEventListener("change", function (e) {
      var t = e.target;
      if (t.name === "industry") {
        var other = form.querySelector(".other");
        if (t.value === "__other") { other.classList.add("on"); other.querySelector("input").focus(); return; }
        other.classList.remove("on");
      }
      // A tapped tile moves on by itself.
      if (t.type === "radio" && steps[at].contains(t) && at < steps.length - 1) setTimeout(function () { show(at + 1); }, 220);
    });
    form.addEventListener("click", function (e) {
      if (e.target.closest(".next")) { e.preventDefault(); var m = stepOk(at); if (m) return showErr(m); show(at + 1); }
      if (e.target.closest(".back")) { e.preventDefault(); if (at > 0) show(at - 1); }
    });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && at < steps.length - 1 && e.target.tagName === "INPUT") {
        e.preventDefault(); var m = stepOk(at); if (m) return showErr(m); show(at + 1);
      }
    });
  } else {
    var ind = form.querySelector("[name=industry]");
    if (ind) ind.addEventListener("input", clearErr);
  }

  // ---- Submit (both versions) ----
  form.addEventListener("submit", function (e) {
    e.preventDefault(); clearErr();
    var data = {
      variant: variant, first_name: val("first_name"), business_name: val("business_name"), industry: industry(),
      phone: phone.value, job_value: val("job_value"), missed_calls: val("missed_calls"),
      consent: agree.checked, consent_version: "agree-2026-12-31", tz: (function () { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; } })(), website: val("website"), page: location.pathname, referrer: document.referrer,
      form_ms: started ? Date.now() - started : null, test: qs.get("test") === "1"
    };
    KEYS.forEach(function (k) { if (track[k]) data[k] = track[k]; });
    var miss = !data.first_name ? "Please add your first name." : !data.business_name ? "Please add your business name." :
      !data.industry ? "Please say what kind of business it is." : !data.job_value ? "Please pick an average job value." :
      !data.missed_calls ? "Please pick how many calls you miss." : phone.value.replace(/\D/g, "").length !== 10 ? "Please enter a 10-digit mobile number." :
      !agree.checked ? "Please check the box so Callie can call you." : "";
    if (miss) { if (/mobile/.test(miss)) phone.setAttribute("aria-invalid", "true"); if (/check the box/.test(miss)) agree.setAttribute("aria-invalid", "true"); return showErr(miss); }

    var btn = form.querySelector("[type=submit]"), label = btn.innerHTML;
    btn.disabled = true; btn.textContent = "Getting Callie…";
    fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (r) {
        if (!r.ok || !r.j.ok) throw new Error((r.j && r.j.error) || "Something went wrong. Please try again.");
        pixel("track", "Lead", { content_name: "demo-form-" + variant, form_version: variant }, r.j.lead_id ? { eventID: r.j.lead_id } : undefined);
        done(data, r.j.monthly_loss || loss(data.job_value, data.missed_calls), r.j.calling === true);
      })
      .catch(function (x) {
        btn.disabled = false; btn.innerHTML = label;
        showErr(x && x.message && x.message !== "Failed to fetch" ? x.message : "We couldn't reach our server. Check your connection and try again.");
      });
  });

  function done(d, l, calling) {
    var tpl = document.getElementById("done-tpl"), box = document.querySelector(".d-card");
    box.innerHTML = tpl.innerHTML;
    [].forEach.call(box.querySelectorAll("[data-when]"), function (el) { if (el.getAttribute("data-when") !== (calling ? "calling" : "ready")) el.remove(); });
    function set(sel, txt) { [].forEach.call(box.querySelectorAll(sel), function (el) { el.textContent = txt; }); }
    set("[data-first]", d.first_name);
    set("[data-biz]", d.business_name);
    set("[data-phone]", d.phone);
    set("[data-loss]", "About " + money(l) + " a month");
    if (JOB[d.job_value] && MISS[d.missed_calls]) set("[data-how]", "Based on about " + MISS[d.missed_calls] + " missed calls a week, half of them turning into jobs, at about " + money(JOB[d.job_value][0]) + " a job.");
    if (qs.get("test") === "1") { var tn = box.querySelector("[data-test]"); if (tn) tn.hidden = false; }
    box.querySelector(".call").setAttribute("href", "tel:" + DEMO_TEL);
    set("[data-num]", DEMO_SHOW);
    var t = document.querySelector(".trust"); if (t) t.hidden = true;
    window.scrollTo({ top: 0 });
    box.querySelector("h1").focus();
  }
})();
