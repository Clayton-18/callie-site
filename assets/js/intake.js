/* Setup form for new customers (/welcome/). Saves answers on the device as they type, shows follow-up questions,
   checks the required ones, then posts to the Callie server. */
(function () {
  var API = location.hostname === "localhost" ? "http://localhost:8792/api/intake" : "https://app.callieanswers.com/api/intake";
  var KEY = "callie-intake-v1";
  var form = document.getElementById("intake-form"); if (!form) return;
  var err = form.querySelector(".err"), btn = form.querySelector("button[type=submit]");
  var params = new URLSearchParams(location.search), started = Date.now();
  var HOLIDAYS = ["2026-01-01","2026-01-19","2026-05-25","2026-07-03","2026-09-07","2026-11-26","2026-12-25","2027-01-01","2027-01-18","2027-05-31","2027-07-05","2027-09-06","2027-11-25","2027-12-24","2028-01-01","2028-01-17","2028-05-29","2028-07-04","2028-09-04","2028-11-23","2028-12-25"];

  // Same rule as the server: end of the next business day, Dallas time.
  function readyBy() {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).split("-").map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    do { d.setUTCDate(d.getUTCDate() + 1); } while (d.getUTCDay() === 0 || d.getUTCDay() === 6 || HOLIDAYS.indexOf(d.toISOString().slice(0, 10)) >= 0);
    return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" }).format(d);
  }
  document.querySelectorAll("[data-ready]").forEach(function (el) { el.textContent = readyBy(); });

  // Follow-up questions: data-show="name=value|value2"
  function val(name) { var el = form.elements[name]; if (!el) return ""; if (el.length !== undefined && !el.tagName) { for (var i = 0; i < el.length; i++) if (el[i].checked) return el[i].value; return ""; } return el.value; }
  function refresh() {
    form.querySelectorAll("[data-show]").forEach(function (box) {
      if (box.getAttribute("data-show") === "transfer") { box.classList.toggle("on", needsTransfer()); return; }
      var parts = box.getAttribute("data-show").split("="), on = parts[1].split("|").indexOf(val(parts[0])) >= 0;
      if (parts[0] === "emergency_do" && val("emergency_take") === "no") on = false;
      box.classList.toggle("on", on);
    });
  }

  // The "put calls through to" number is needed if any call type goes to the owner's phone.
  function needsTransfer() {
    return (val("emergency_take") && val("emergency_take") !== "no" && val("emergency_do") === "transfer") || val("existing_calls") === "transfer" || val("person_calls") === "transfer";
  }

  // Keep answers on this device until the form is sent.
  function save() {
    var data = {}; Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === "website" || el.type === "submit") return;
      if (el.type === "radio") { if (el.checked) data[el.name] = el.value; } else if (el.type === "checkbox") data[el.name] = el.checked; else data[el.name] = el.value;
    });
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  function restore() {
    var data; try { data = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) {}
    if (!data) return;
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || !(el.name in data)) return;
      if (el.type === "radio") el.checked = el.value === data[el.name]; else if (el.type === "checkbox") el.checked = !!data[el.name]; else el.value = data[el.name];
    });
  }
  restore(); refresh();
  form.addEventListener("input", function () { refresh(); save(); });
  form.addEventListener("change", function () { refresh(); save(); });

  function digits(v) { return String(v || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); }
  function fail(msg, el) {
    err.textContent = msg; err.classList.add("on");
    form.querySelectorAll("[aria-invalid]").forEach(function (x) { x.removeAttribute("aria-invalid"); });
    if (el) { el.setAttribute("aria-invalid", "true"); el.focus({ preventScroll: true }); (el.closest(".f") || el).scrollIntoView({ behavior: "smooth", block: "center" }); }
    else err.scrollIntoView({ behavior: "smooth", block: "center" });
    return false;
  }
  function check() {
    var E = form.elements, emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!E.owner_name.value.trim()) return fail("Please add your name.", E.owner_name);
    if (!E.business_name.value.trim()) return fail("Please add your business name.", E.business_name);
    if (!emailRe.test(E.email.value.trim())) return fail("Please enter a valid email address.", E.email);
    if (digits(E.cell.value).length !== 10) return fail("Please enter your cell as a 10-digit number.", E.cell);
    if (!E.industry.value.trim()) return fail("Please tell us what kind of business it is.", E.industry);
    if (!val("spanish")) return fail("Please tell us how often Spanish-speaking customers call.", form.querySelector("[name=spanish]"));
    if (digits(E.business_phone.value).length !== 10) return fail("Please enter the number your customers call, as a 10-digit number.", E.business_phone);
    if (!E.carrier.value) return fail("Please pick your phone company (\"Not sure\" is fine).", E.carrier);
    if (!val("line_type")) return fail("Please pick what kind of line it is (\"Not sure\" is fine).", form.querySelector("[name=line_type]"));
    if (!val("line_admin")) return fail("Please tell us who can change the settings on that line.", form.querySelector("[name=line_admin]"));
    if (!val("answer_when")) return fail("Please pick when Callie should answer.", form.querySelector("[name=answer_when]"));
    if (!E.hours.value.trim()) return fail("Please add your business hours.", E.hours);
    if (!E.service_area.value.trim()) return fail("Please add the area you serve.", E.service_area);
    if (!E.services.value.trim()) return fail("Please list the services you offer.", E.services);
    if (!E.callback_when.value.trim()) return fail("Please tell us when callers can expect a call back.", E.callback_when);
    if (!val("emergency_take")) return fail("Please tell us whether you take emergency calls.", form.querySelector("[name=emergency_take]"));
    if (val("emergency_take") !== "no" && !val("emergency_do")) return fail("Please pick what Callie should do with an emergency call.", form.querySelector("[name=emergency_do]"));
    if (!val("existing_calls")) return fail("Please pick what Callie should do when an existing customer asks about a job.", form.querySelector("[name=existing_calls]"));
    if (!val("person_calls")) return fail("Please pick what Callie should do when someone asks for a specific person.", form.querySelector("[name=person_calls]"));
    if (!val("sales_calls")) return fail("Please pick what Callie should do with sales calls.", form.querySelector("[name=sales_calls]"));
    if (needsTransfer() && digits(E.transfer_phone.value).length !== 10) return fail("Please add the number Callie should put calls through to.", E.transfer_phone);
    var extra = E.summary_emails.value.split(/[\s,;]+/).filter(Boolean);
    if (extra.some(function (x) { return !emailRe.test(x); })) return fail("One of the extra summary emails doesn't look right.", E.summary_emails);
    if (!val("scheduler")) return fail("Please pick how you schedule jobs today.", form.querySelector("[name=scheduler]"));
    if (!E.confirm.checked) return fail("Please check the box above the button.", E.confirm);
    return true;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault(); err.classList.remove("on");
    if (!check()) return;
    var data = {}; Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === "submit") return;
      if (el.type === "radio") { if (el.checked) data[el.name] = el.value; } else if (el.type === "checkbox") data[el.name] = el.checked; else data[el.name] = el.value;
    });
    if (val("emergency_take") === "no") data.emergency_do = "";
    if (!needsTransfer()) data.transfer_phone = "";
    if (val("line_admin") !== "other") data.line_admin_name = "";
    data.session_id = params.get("session_id") || "";
    data.test = params.get("test") === "1";
    data.form_ms = Date.now() - started;
    btn.disabled = true; btn.textContent = "Sending…";
    fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.ok) throw new Error((res.j && res.j.error) || "Something went wrong. Please try again.");
        try { localStorage.removeItem(KEY); } catch (e) {}
        var tpl = document.getElementById("done-tpl").content.cloneNode(true);
        tpl.querySelector("[data-first]").textContent = data.owner_name.trim().split(/\s+/)[0];
        tpl.querySelector("[data-ready]").textContent = res.j.ready_by || readyBy();
        tpl.querySelector("[data-biz]").textContent = data.business_name.trim();
        tpl.querySelector("[data-email]").textContent = res.j.email || data.email.trim();
        tpl.querySelector(res.j.emailed ? "[data-when=not-emailed]" : "[data-when=emailed]").remove();
        var card = document.getElementById("card"); card.innerHTML = ""; card.appendChild(tpl);
        window.scrollTo({ top: 0, behavior: "smooth" }); var h = card.querySelector("h1"); if (h) h.focus({ preventScroll: true });
      })
      .catch(function (x) { btn.disabled = false; btn.textContent = "Send my setup details →"; fail(x.message || "Couldn't send. Check your connection and try again."); });
  });
})();
