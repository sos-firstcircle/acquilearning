/* =========================================================
   First Circle Acquisition Learning Hub — lms.js
   Loaded by every page. Handles who's signed in and saving progress.

   RIGHT NOW: demo mode. Progress is saved in this browser only,
   so you can test everything offline or on GitHub Pages.

   LATER: fill in googleClientId + backendUrl (Apps Script) and set
   demo:false. Pages don't need to change — they keep calling
   LMS.complete() / LMS.saveResult() exactly the same way.
   ========================================================= */

/* TEMPORARY email login: load the access list that sits next to this file.
   To remove the stopgap, delete this line and shared/roster.js. */
try { document.write('<script src="' + document.currentScript.src.replace(/lms\.js(\?.*)?$/, "roster.js") + '"><\/script>'); } catch(e){}

window.LMS_CONFIG = {
  appName: "Acquisition Learning Hub",
  company: "First Circle",
  programDays: 10,

  demo: false,                        // true = fake demo user, progress in this browser only
  emailLogin: true,                   // TEMPORARY: sign in by typing an email on the list in shared/roster.js. Set false once Google sign-in is live.
  demoUser: { name: "Juan dela Cruz", email: "juan.delacruz@firstcircle.com", startDate: "2026-10-19" },

  googleClientId: "",                 // from Google Cloud (step 4 of the build)
  allowedDomain: "firstcircle.com",    // only these Google accounts can sign in
  loginUrl: "https://script.google.com/a/macros/firstcircle.com/s/AKfycbyiim2vlCwpd14ZNEMcwSjyiT9M7K8aENdRfQbYEu6aEEymHFDBeHXPUIITTva2eQEy4g/exec",                       // Google sign-in: the Apps Script deployment set to "Anyone within First Circle" (empty = button falls back to the email box)
  backendUrl: "https://script.google.com/macros/s/AKfycbxwD5hJK3xUM2YhMggINVN9j6n__9nFzdE1XM_U8yt3wq2DxJJa68NTtCW4oZpLJqZ0hA/exec",                     // Apps Script web app URL (step 4)
  // Catch-up: onboardees in these batches get a "Mark day done" button on the listed days
  // (for people who did those days before this site existed). Delete a line to turn it off.
  // Batches allowed to retake exams. Everyone else gets one attempt per exam.
  multiAttempt: ["000001", "000002"],
  generalRetake: ["d4-exam-connect-sim", "exam-acqui-day9"],   // graded sims anyone with General (Simulations) access can retake, ONLY when opened from the Simulations page (?from=sims). Same list as GENERAL_RETAKE in Code.gs
  codeLogin: ["000002"],              // shared-login batches that also need a personal access code (checked by the Sheet's "Codes" tab; the codes are never in this repo)
  honorCode: ["000002"],              // batches that share one login: exams ask for a typed name first (saved with the result as a Note)
  noReview: ["000002"],               // batches that can retake but cannot reopen their last answers/result
  viewAs: { "000001": "latest" },   // "latest" = the batch marked Latest in Settings > Batches. This batch sees the dashboard (days opening dates, day names, sessions) of another batch; everything else (retakes, grades) stays its own. Test batch for Hanna.
  catchUp: {},                        // e.g. { "101926": [1, 2, 3] }
  adminEmails: [],                    // who can open admin.html, e.g. ["tm.name@firstcircle.com"]

  calendar: {
    // Paste your TL's shared Google Calendar here (Settings → Integrate calendar → "Embed code" src link).
    embedSrc: "",
    // A link that opens the training calendar in Google Calendar.
    link: ""
  }
};

(function(){
  const C = window.LMS_CONFIG;
  const KEY = "amacademy";

  function read(k, fallback){ try { const v = localStorage.getItem(`${KEY}.${k}`); return v ? JSON.parse(v) : fallback; } catch(e){ return fallback; } }
  function write(k, v){ try { localStorage.setItem(`${KEY}.${k}`, JSON.stringify(v)); } catch(e){} }

  function currentUser(){
    if (C.demo) return read("user", null) || { ...C.demoUser };
    return read("user", null);          // set by index.html after Google sign-in
  }
  function dropPass(){ try { localStorage.removeItem(`${KEY}.gtoken`); } catch(e){} }
  function storedUser(){ return read("user", null); }
  function onSimPage(){ return /\/sims\//.test(location.pathname); }   // pages under sims/ (demos, practice, sim exams)
  /* Read lazily: roster.js loads just after this file. Returns { admins, learners, batches }. */
  const roster = () => { const r = window.LMS_ROSTER || {}, batches = r.batches || {};
    return { admins: r.admins || [], batches, learners: [].concat(...Object.values(batches)) }; };
  function batchOf(email){ const b = roster().batches, find = e => Object.keys(b).find(k => lc(b[k]).includes(e)) || "";
    const e = String(email||"").trim().toLowerCase(), plain = e.replace(/\+[^@]*@/, "@");
    if (plain !== e) { const pb = find(plain); return (C.codeLogin || []).includes(pb) ? pb : ""; }   // a coded person is shared+<id>@...
    const hit = find(e); if (hit) return hit;
    const su = storedUser(); return su && su.people && su.email === e ? (su.batch || "") : ""; }   // signed in from the People tab (Settings)
  /* Signed in from the People tab: their Access list (e.g. ["Department","General","112326"]). */
  function fromSims(){ try { return /[?&]from=sims\b/.test(location.search); } catch(e){ return false; } }   // opened from the Simulations page
  function accessOf(){ const u = storedUser(); return u ? ((u.people ? u.access : u.peopleAccess) || []).map(a => String(a).toLowerCase()) : []; }   // old-list sign-ins who are also on the People tab keep their Access in peopleAccess
  const lc = a => (a||[]).map(e => String(e).trim().toLowerCase());
  function isCompanyEmail(email){
    const d = String(C.allowedDomain||"").toLowerCase();
    return !!email && String(email).toLowerCase().endsWith("@"+d);
  }
  /* Temporary email login: must be on the roster. Google mode: any company email. */
  function isAllowed(email){
    if (!isCompanyEmail(email)) return false;
    if (!C.emailLogin) return true;
    const e = String(email).trim().toLowerCase();
    if (lc(roster().admins).includes(e) || lc(roster().learners).includes(e) || !!batchOf(e)) return true;
    const su = storedUser(); return !!su && !!su.people && su.email === e;   // signed in from the People tab
  }
  /* Decode the payload of a Google ID token (for display only; the backend does the real check). */
  function decodeJwt(t){
    try { const b = t.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
      return JSON.parse(decodeURIComponent(atob(b).split("").map(c=>"%"+c.charCodeAt(0).toString(16).padStart(2,"0")).join(""))); }
    catch(e){ return null; }
  }
  /* Send an event to the Apps Script backend (which writes to the Google Sheet). No-op in demo mode. */
  /* Talk to the Apps Script. Google's script server is usually quick (2-4s) but sometimes stalls, so:
     - every call gives up after a timeout and returns null (pages show an error instead of waiting forever);
     - reads (opts.retry) are "hedged": if no answer after 6s a second copy is sent alongside (and again at 14s),
       and the first good answer wins. Writes are sent once, so nothing is recorded twice. */
  function send(action, payload, opts){
    if (C.demo || !C.backendUrl) return Promise.resolve(null);
    opts = opts || {};
    const body = () => { let token = "", gtoken = ""; try { token = sessionStorage.getItem(`${KEY}.idtoken`) || ""; gtoken = localStorage.getItem(`${KEY}.gtoken`) || ""; } catch(e){}
      const u = (opts.as || currentUser() || {});
      return JSON.stringify({ action, token, gtoken, payload, email: u.email, name: u.name, code: u.code || "" }); };   // gtoken = Google sign-in pass (the backend trusts its email over the typed one)   // email/name are used only in the temporary email-list mode
    const once = ms => { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms);
      return fetch(C.backendUrl, { method:"POST", headers:{ "Content-Type":"text/plain;charset=utf-8" }, body: body(), signal: ctl.signal, keepalive: true })   // text/plain avoids a CORS preflight, which Apps Script can't answer
        .then(r => r.json()).then(j => { clearTimeout(t); if (j && !j.ok && (/^code-/.test(String(j.error)) || /^login-/.test(String(j.error)) || j.error === "removed") && !opts.as) codeKick(j.error); return j; }).catch(() => { clearTimeout(t); return null; }); };
    if (!opts.retry) return once(opts.timeout || 30000);
    return new Promise(resolve => {
      let finished = false, failed = 0; const delays = [0, 6000, 14000];
      const fin = v => { if (!finished) { finished = true; resolve(v); } };
      delays.forEach(d => setTimeout(() => { if (finished) return;
        once(25000).then(r => { if (r) fin(r); else if (++failed === delays.length) fin(null); }); }, d));
      setTimeout(() => fin(null), 34000);
    });
  }

  /* The Sheet said this person's access code is missing, wrong or switched off: sign them out and tell them why on the sign-in page. */
  let kicked = false;
  function codeKick(err){
    if (kicked) return; kicked = true;
    try { sessionStorage.setItem(`${KEY}.flash`, err === "removed" ? "Your access has been removed. Please contact Salesops." : /^login-/.test(String(err)) ? "Please sign in again with Google." : err === "code-inactive" ? "Your FC token is no longer active. Please contact Salesops." : "Please sign in again with your FC token.");
      localStorage.removeItem(`${KEY}.user`); localStorage.removeItem(`${KEY}.gtoken`); } catch(e){}
    location.href = (location.pathname.includes("/lessons/") || location.pathname.includes("/sims/") || location.pathname.includes("/exams/")) ? "../index.html" : "index.html";
  }

  /* Progress lives in the Google Sheet (so it follows the person to any browser). The browser copy is just a cache.
     sync() loads it and merges it in; LMS.ready resolves (to true if anything changed) when that's done. */
  function sync(){
    if (C.demo || !C.backendUrl || !currentUser()) return Promise.resolve(false);
    const email = currentUser().email;
    if (Date.now() - read("lastsync." + email, 0) < 20000) return Promise.resolve(false);   // synced a moment ago (another page): use the saved copy
    let visit = 0; try { if (!sessionStorage.getItem(`${KEY}.visit`)) { sessionStorage.setItem(`${KEY}.visit`, "1"); visit = 1; } } catch(e){}   // first page of this tab/window: logged as a visit (Login tracker)
    return send("myProgress", visit ? { visit:1 } : {}, { retry:true }).then(res => {
      if (!res || !res.ok) return false;
      write("lastsync." + email, Date.now());
      if (res.latest) write("latestBatch", String(res.latest));   // for viewAs "latest"
      const su = storedUser();
      if (res.me && su && su.people && su.email === email && res.me.people) {   // People tab changed (team, access, admin): keep the saved copy current
        const nu = { ...su, name: res.me.name || su.name, batch: res.me.batch || "", access: res.me.access || [], admin: !!res.me.admin, retake: !!res.me.retake };
        if (JSON.stringify(nu) !== JSON.stringify(su)) write("user", nu);
      } else if (res.me && su && !su.people && su.email === email) {            // signed in from the old lists: only their People-tab Access is kept (for General after Day 10); batch, name and rules stay as before
        const pa = res.me.people ? (res.me.access || []) : undefined;
        if (JSON.stringify(pa) !== JSON.stringify(su.peopleAccess)) { const nu = { ...su }; if (pa) nu.peopleAccess = pa; else delete nu.peopleAccess; write("user", nu); }
      }
      const key = progressKey(), local = read(key, {}), merged = {}, now = Date.now();
      (res.done || []).forEach(id => { merged[id] = { ...(local[id] || {}), status:"done", updated:(local[id] && local[id].updated) || 0 }; });
      Object.entries(res.results || {}).forEach(([id, r]) => { merged[id] = r; });
      Object.entries(local).forEach(([id, r]) => { if (!merged[id] && now - (r.updated || 0) < 60000) merged[id] = r; });   // very recent local change the Sheet may not have yet
      Object.entries(res.simBest || {}).forEach(([id, b]) => { const m = merged[id] || { status:"done", updated:0 }, l = local[id] || {};   // best practice try (Sim log); keep a newer local best
        merged[id] = { ...m, best: Math.max(Number(b.p) || 0, Number(l.best) || 0), tries: Math.max(Number(b.n) || 0, Number(l.tries) || 0) }; });
      const changed = JSON.stringify(merged) !== JSON.stringify(local);
      write(key, merged);
      return changed;
    }).catch(() => false);
  }
  /* Preview mode: an admin opening an exam with ?preview=1 can take it for real but nothing is saved or sent.
     The page still gets its result back, so the score shows at the end. */
  function isPreview(){ try { return new URLSearchParams(location.search).get("preview") === "1" && window.LMS.isAdmin(); } catch(e){ return false; } }
  /* "Fake security" for admins: after signing in they must type a password before the page shows.
     NOT real protection (the site is public and this runs in the browser); it only stops casual poking.
     The repo keeps a SHA-256 hash, not the password itself. To change it: replace ADMIN_GATE_HASH with the hash of the new password. */
  const ADMIN_GATE_HASH = "131d35aeef06649ddae6b8e4e822911b17a204b6f8b70a96970a32c3ac1b899f";
  function adminGate(){
    try {
      const u = currentUser();
      if (!u || C.demo || u.google || !window.LMS.isAdmin()) return;   // signed in with Google: no trainer password (typed-email admins still get it)
      if (sessionStorage.getItem(`${KEY}.adminok`) === u.email.toLowerCase()) return;
      const box = document.createElement("div");
      box.style.cssText = "position:fixed;inset:0;z-index:99999;background:#0F2A2E;display:flex;align-items:center;justify-content:center;font-family:system-ui,sans-serif";
      box.innerHTML = '<form style="background:#fff;border-radius:16px;padding:28px;width:340px;max-width:92vw;box-shadow:0 14px 50px rgba(0,0,0,.4)"><h2 style="margin:0 0 6px;font-size:20px">Trainer access</h2><p style="margin:0 0 16px;color:#5B6B6E;font-size:14px">Enter the trainer password to continue.</p><input type="password" autocomplete="off" placeholder="Password" style="width:100%;box-sizing:border-box;padding:11px 12px;border:1px solid #CFD9DB;border-radius:10px;font:inherit;margin-bottom:10px"><div class="e" style="color:#b3243a;font-size:13px;min-height:18px;margin-bottom:8px"></div><button type="submit" style="width:100%;padding:11px;border:0;border-radius:10px;background:#0E6F6A;color:#fff;font:inherit;font-weight:700;cursor:pointer">Continue</button><button type="button" class="so" style="width:100%;margin-top:8px;padding:9px;border:0;background:none;color:#5B6B6E;font:inherit;cursor:pointer">Sign out</button></form>';
      const mount = () => { document.body.appendChild(box); box.querySelector("input").focus(); };
      if (document.body) mount(); else document.addEventListener("DOMContentLoaded", mount);
      box.querySelector(".so").onclick = () => window.LMS.signOut();
      box.querySelector("form").onsubmit = async ev => {
        ev.preventDefault();
        const pw = box.querySelector("input").value;
        const h = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pw)))).map(b => b.toString(16).padStart(2, "0")).join("");
        if (h === ADMIN_GATE_HASH) { try { sessionStorage.setItem(`${KEY}.adminok`, u.email.toLowerCase()); } catch(e){} box.remove(); }
        else { box.querySelector(".e").textContent = "Wrong password."; box.querySelector("input").select(); }
      };
    } catch(e){}
  }
  function progressKey(){ const u = currentUser(); return `progress.${u ? u.email : "anon"}`; }

  const LMS = {
    config: C,

    /** Who's signed in. Returns null if nobody (non-demo). */
    user: currentUser,

    /** The saved user, or null. Unlike user(), never falls back to the demo user. */
    storedUser,

    /** The access list: { admins, learners, batches }, and which batch an email is in ("" for none). */
    roster, batchOf,
    /** The batch whose dashboard a batch sees (viewAs; "latest" = the Latest batch from Settings, remembered from the last sync). */
    viewOf(b){ const v = (C.viewAs || {})[b]; return v === "latest" ? (read("latestBatch", "") || b) : (v || b); },

    /** May the signed-in person retake exams? (batch in multiAttempt, retake batch, or an admin: admins always can) */
    canRetake(id){ const u = currentUser(); return !!u && ((C.multiAttempt || []).includes(batchOf(u.email)) || !!u.retake || window.LMS.isAdmin() || (!!id && fromSims() && (C.generalRetake || []).includes(id) && LMS.hasAccess("general"))); },

    /** Honor code (shared-login batches in C.honorCode): the exam intro shows a pledge and a name box; the name is saved with the result. */
    honorRequired(){ const u = currentUser(); return !!u && !u.code && (C.honorCode || []).includes(batchOf(u.email)) && !isPreview(); },   // not needed once the person signed in with their own code (their name is known)
    honorHtml(){
      return `<div class="note" id="honorBox" style="margin:14px 0"><b>Honor code</b><br>I will take this exam on my own, without notes, help or looking at the answers. Please type your full name.<br><input id="honorName" type="text" autocomplete="off" placeholder="Your full name" style="margin-top:8px;width:100%;max-width:320px;padding:9px 12px;border:1px solid #CBD5D7;border-radius:8px;font:inherit;font-size:14px"></div>`;
    },
    /** Wire the name box to the start button (disabled until a name is typed). Call after honorHtml() is on the page. */
    honorWire(btn){
      LMS.honorName = ""; const inp = document.getElementById("honorName"); if (!inp || !btn) return;
      const sync = () => { LMS.honorName = inp.value.trim().replace(/\s+/g, " "); btn.dataset.honor = LMS.honorName.length >= 3 ? "1" : ""; btn.disabled = btn.dataset.blocked === "1" || !btn.dataset.honor; };
      inp.addEventListener("input", sync); sync();
    },
    honorOk(){ return !LMS.honorRequired() || (LMS.honorName || "").length >= 3; },

    /** True if this email belongs to the allowed company domain. */
    isCompanyEmail,

    /** True if this email may sign in (company domain, and on the roster while emailLogin is on). */
    isAllowed,

    /**
     * Sign in with a Google ID token (the "credential" Google hands back).
     * Rejects if the account isn't on the company domain. The backend repeats the
     * check on its side, because anything in the browser can be bypassed.
     */
    async signInWithGoogle(credential){
      const claims = decodeJwt(credential);
      if (!claims || !isCompanyEmail(claims.email)) throw new Error("not-company");
      if (C.backendUrl) {
        try { sessionStorage.setItem(`${KEY}.idtoken`, credential); } catch(e){}
        const res = await send("verify", {});
        if (!res || !res.ok) { try { sessionStorage.removeItem(`${KEY}.idtoken`); } catch(e){} throw new Error(res && res.error || "backend"); }
      }
      write("user", { name: claims.name || claims.email, email: claims.email.toLowerCase(), picture: claims.picture || "", startDate: C.demoUser.startDate });
    },

    /** Back from the Google sign-in page with a pass (index.html#g=...). Asks the backend who this is.
        Resolves { needCode, email } (shared login: ask for the FC token next) or signs them in. Rejects with "not-on-list", "removed", "login-..." or "backend". */
    signInWithGooglePass(pass){
      try { localStorage.setItem(`${KEY}.gtoken`, pass); } catch(e){}
      return send("whoami", {}, { as: { email: "", name: "" }, retry: true }).then(res => {
        if (!res) throw new Error("backend");
        if (!res.ok && res.error === "code-required" && res.email) return { needCode: true, email: String(res.email).toLowerCase() };   // shared login: FC token next
        if (!res.ok) { dropPass(); throw new Error(res.error || "not-on-list"); }
        const email = String(res.email || "").toLowerCase(), me = res.me || {};
        const local = email.split("@")[0], nice = local.split(/[._-]/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
        if (batchOf(email) || lc(roster().admins).includes(email) || lc(C.adminEmails).includes(email))   // on the old lists: same rules as before
          write("user", { name: me.name || nice, email, batch: batchOf(email), google: true, startDate: C.demoUser.startDate });
        else if (me.people)
          write("user", { name: me.name || nice, email, batch: me.batch || "", access: me.access || [], admin: !!me.admin, retake: !!me.retake, people: true, google: true, startDate: C.demoUser.startDate });
        else { dropPass(); throw new Error("not-on-list"); }
        return { needCode: false, email };
      });
    },

    /** Temporary sign-in by typed email (stopgap until Google sign-in is live). */
    signInDemo(email){
      email = String(email).trim(); dropPass();
      if (!isAllowed(email)) throw new Error(isCompanyEmail(email) ? "not-on-list" : "not-company");
      if ((C.codeLogin || []).includes(batchOf(email)) && C.backendUrl && !C.demo) throw new Error("need-code");   // the sign-in page then asks for the code and calls signInWithCode
      const local = String(email).split("@")[0];
      const name = local.split(/[._-]/).map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(" ");
      write("user", { name, email:String(email).toLowerCase(), batch: batchOf(email), startDate: C.demoUser.startDate });
    },

    /** Shared-login batches: check the typed access code with the Sheet, then sign in as that person.
        Resolves on success; rejects with "code-invalid", "code-inactive" or "backend" (couldn't reach the Sheet). */
    signInWithCode(email, code, google){
      if (!google) dropPass();   // typed email: no Google pass (google=true keeps it: Google sign-in, then the FC token)
      email = String(email).trim().toLowerCase().replace(/\+[^@]*@/, "@"); code = String(code || "").trim().toUpperCase();
      const local = email.split("@")[0], fallback = local.charAt(0).toUpperCase() + local.slice(1);
      return send("checkCode", {}, { as: { email, name: fallback, code }, retry: true }).then(res => {
        if (!res) throw new Error("backend");
        if (!res.ok) throw new Error(/^code-/.test(String(res.error)) ? (res.error === "code-required" ? "code-invalid" : res.error) : "backend");
        const u = { name: res.coded ? (res.name || fallback) : fallback, email: res.coded ? res.email : email, batch: batchOf(email), startDate: C.demoUser.startDate };
        if (res.coded) u.code = code;                         // codes switched off in the Sheet: plain shared login, as before
        write("user", u);
      });
    },

    /** Not on the old lists: ask the Sheet's People tab (Settings). Resolves on success; rejects with "not-on-list", "removed" or "backend". */
    signInWithPeople(email){
      email = String(email).trim().toLowerCase(); dropPass();
      if (!isCompanyEmail(email)) return Promise.reject(new Error("not-company"));
      return send("whoami", {}, { as: { email, name: email }, retry: true }).then(res => {
        if (!res) throw new Error("backend");
        if (!res.ok) throw new Error(res.error === "removed" ? "removed" : "not-on-list");
        const me = res.me || {};
        if (!me.people) throw new Error("not-on-list");
        write("user", { name: me.name || email, email, batch: me.batch || "", access: me.access || [], admin: !!me.admin, retake: !!me.retake, people: true, startDate: C.demoUser.startDate });
      });
    },

    /** Send people to the sign-in page if they're not signed in. */
    requireSignIn(){
      if (!currentUser() || (!C.demo && !isAllowed(currentUser().email))){ location.href = (location.pathname.includes("/lessons/")||location.pathname.includes("/sims/")) ? "../index.html" : "index.html"; return false; }
      adminGate();
      return true;
    },

    /** May the signed-in person reopen an earlier attempt's result? (false for batches listed in noReview) */
    /** Last attempt's graded rows, kept in this browser only so "Review your answers" can show them again. */
    saveReview(id, g){ try { write("review." + ((currentUser()||{}).email||"") + "." + id, g); } catch(e){} },
    getReview(id){ return read("review." + ((currentUser()||{}).email||"") + "." + id, null); },
    canReview(){ const u = currentUser(); return !u || !(C.noReview || []).includes(batchOf(u.email)); },

    /** Existing AMs (batch "000002"): they get the simulations-and-practice dashboard instead of the 10-day path. */
    /** On the People tab with no batch, no General and no admin: only the Department page is for them. */
    deptOnly(){ const u = currentUser(); return !!u && !!u.people && !batchOf(u.email) && !accessOf().includes("general") && !window.LMS.isAdmin(); },
    isExisting(){ const u = currentUser(); return !!u && (batchOf(u.email) === "000002" || (!!u.people && !batchOf(u.email) && accessOf().includes("general"))); },

    /** People tab access: has(“general”), has(“team lead”), etc. (always false for people signed in from the old lists) */
    hasAccess(name){ return accessOf().includes(String(name).toLowerCase()); },
    /** Finished Day 10: ask the Sheet to add General to their access (People tab only). */
    grantGeneral(){ const u = currentUser(); if (!u || !(u.people || batchOf(u.email)) || accessOf().includes("general")) return Promise.resolve(null);   // People tab users, and old-list onboardees (the backend adds their People row if missing)
      if (LMS._granting) return LMS._granting;   // one request at a time (render() can run several times)
      return LMS._granting = send("grantGeneral", {}).then(res => { if (res && res.ok && res.changed) { const su = storedUser(), k = su.people ? "access" : "peopleAccess"; write("user", { ...su, [k]: [...(su[k] || []), "General"] }); } LMS._granting = null; return res; }); },

    isAdmin(){ const u = currentUser(); return !!u && (C.demo || [...lc(C.adminEmails), ...lc(roster().admins)].includes(u.email.toLowerCase()) || (!!u.people && !!u.admin)); },

    /** All progress for the signed-in person: { moduleId: {status, score, max, attempts, updated} } */
    progress(){ return read(progressKey(), {}); },

    /** Mark a module as opened (only if not already further along). */
    /** True when an admin is previewing an exam (?preview=1): nothing is recorded. */
    preview: isPreview,

    start(id){
      if (isPreview()) return;
      const p = LMS.progress();
      if (!p[id]) { p[id] = { status:"started", attempts:0, updated:Date.now() }; write(progressKey(), p); }
    },

    /** Mark a lesson as done (no score). */
    complete(id, tryInfo){
      if (isPreview()) return Promise.resolve({ status:"done" });
      const p = LMS.progress(), prev = p[id] || {};
      p[id] = { ...prev, status:"done", updated:Date.now() };
      const ti = tryInfo || {};
      if (ti.score != null && ti.max) { const pc = Math.round(ti.score / ti.max * 1000) / 10; p[id].best = Math.max(Number(prev.best) || 0, pc); p[id].tries = (Number(prev.tries) || 0) + 1; }   // practice: best try, shown on the Simulations tiles
      write(progressKey(), p);
      send("complete", { id });
      if (onSimPage() && (tryInfo || !(LMS._logged = LMS._logged || {})[id])) { if (!tryInfo) LMS._logged[id] = 1; LMS.simLog(id, tryInfo || {}); }   // every finished demo / practice try goes to the Sim log tab too (a demo's last step: once per page load)
      return Promise.resolve(p[id]);
    },

    /** Undo a tick (task unchecked, exam submission undone). */
    undo(id){
      if (isPreview()) return Promise.resolve(null);
      const p = LMS.progress();
      if (p[id] && !p[id].max) { delete p[id]; write(progressKey(), p); send("undo", { id }); }
      return Promise.resolve(null);
    },

    /** Save a scored attempt (quiz, sim, exam). Keeps every attempt and the best score. */
    saveResult(id, result){
      const p = LMS.progress(), prev = p[id] || { attempts:0, history:[] };
      const attempt = { score:result.score, max:result.max, passed:!!result.passed, at:Date.now() };
      const history = [...(prev.history||[]), attempt];
      const best = history.reduce((a,b)=> (b.score/b.max) > (a.score/a.max) ? b : a);
      const rec = { status:"done", score:best.score, max:best.max, passed:best.passed, attempts:history.length, history, updated:Date.now() };
      if (isPreview()) return Promise.resolve(rec);                 // admin preview: not recorded
      p[id] = rec;
      write(progressKey(), p);
      const honor = LMS.honorRequired() && LMS.honorName ? "Honor code: " + LMS.honorName + (result.details ? " | " : "") : "";
      send("saveResult", { id, score:result.score, max:result.max, passed:!!result.passed, attempt:history.length, sims:fromSims() ? 1 : 0, details:honor + (result.details || ""), breakdown:result.breakdown || "", notes:result.notes || "", items:result.items || "" });
      if (onSimPage()) LMS.simLog(id, { type:"Exam", score:result.score, max:result.max, passed:!!result.passed, result:result.passed ? "Passed" : "Not passed" });
      return Promise.resolve(p[id]);
    },

    /** Admin only: fetch all grades and progress from the Sheet. Needs the admin passcode set in the Apps Script. */
    /** Signed-in person's own grades (rows of the Grades tab for their email). */
    myGrades(){ return send("myGrades", {}, { retry:true }); },

    /** Site settings kept in the Sheet's Settings tab (e.g. "trainer"). setting() reads the cached copy; loadSettings() refreshes it. */
    setting(key, fallback){ const v = (read("settings", {}) || {})[key]; return v ? v : fallback; },
    loadSettings(){ return send("getSettings", {}, { retry:true }).then(res => { if (res && res.ok) write("settings", res.settings || {}); return res && res.ok ? res.settings : null; }); },
    setSetting(key, value){ return send("setSetting", { key, value }).then(res => { if (res && res.ok) write("settings", { ...(read("settings", {}) || {}), [key]: value }); return res; }); },

    /** Sessions from the salesops Google Calendar (events this person is a guest of; admins get all, with guests and batches). Cached in this browser so the page shows them at once. */
    calSessions(){ return read("cal." + ((currentUser()||{}).email||""), []); },
    syncCalSessions(){
      if (C.demo || !C.backendUrl || !currentUser()) return Promise.resolve(false);
      return send("calSessions", {}, { retry:true }).then(res => {
        if (!res || !res.ok) return null;   // null = couldn't read the calendar
        const before = JSON.stringify(LMS.calSessions()), list = res.sessions || [];
        write("cal." + currentUser().email, list);
        return JSON.stringify(list) !== before;
      }).catch(() => null);
    },
    /** One try of a sim (guided demo, lecture, practice or exam), any batch or none: a row in the Sheet's "Sim log" tab. Logged, not graded.
        info: { label, type, result, score, max, passed, details }. Type and result are worked out when left out. Nothing is sent in admin preview. */
    simLog(id, info){
      if (isPreview() || C.demo || !C.backendUrl || !currentUser()) return Promise.resolve(null);
      const i = info || {}, scored = i.score != null && i.max != null && i.max !== "";
      const type = i.type || (scored ? "Practice" : /demo/i.test(id) ? "Guided demo" : /lecture|tour/i.test(id) ? "Lecture" : "Task");
      const result = i.result || (scored ? (i.passed ? "Passed" : "Not yet") : "Done");
      return send("simLog", { id:String(id), label:i.label || String(document.title || "").split("|")[0].trim(), type, result, score:scored ? i.score : "", max:scored ? i.max : "", details:i.details || "" }).catch(() => null);
    },
    /** Admin only: sign-ins and first visits of the day (Logins tab) as [time, email, "signin"|"active"]; with sims, every Sim log row too. */
    adminTracking(sims){ return send("adminTracking", { sims:!!sims }, { retry:true }); },
    teamSims(logins, full){ return send("teamSims", { logins:!!logins, full:!!full }, { retry:true }); },   // Team Leads: their teams' sim activity (Grades > Simulations), or with logins=true their logins (Sessions)
    isTeamLead(){ return LMS.hasAccess("team lead"); },
    /** Admin only: every old hub Yes/No reply (Sessions tab; from before replies moved to Google Calendar). */
    adminRsvps(){ return send("adminRsvps", {}, { retry:true }); },

    chat(question){ return send("chat", { question }, { timeout: 60000 }); },
    /** Settings page (admins): People, Teams and Batches tabs. Org chart (anyone): directory(). */
    adminPeople(){ return send("adminPeople", {}, { retry:true }); },
    directory(){ return send("directory", {}, { retry:true }); },
    peopleAdd(rows){ return send("peopleAdd", { rows }); },
    peopleRemove(email){ return send("peopleRemove", { email }); },
    peopleUpdate(email, fields){ return send("peopleUpdate", { email, fields }); },
    teamsSave(teams){ return send("teamsSave", { teams }); },
    teamRename(from, to){ return send("teamRename", { from, to }); },
    peopleOrder(team, emails){ return send("peopleOrder", { team, emails }); },
    batchesSave(batches){ return send("batchesSave", { batches }); },
    adminData(passcode){ return send("adminData", { passcode }, { retry:true }); },

    signOut(){
      try { localStorage.removeItem(`${KEY}.user`); sessionStorage.removeItem(`${KEY}.idtoken`); localStorage.removeItem(`${KEY}.gtoken`); } catch(e){}
      location.href = "index.html";
    },

    /** Reset demo progress (handy while testing). */
    resetDemo(){ try { localStorage.removeItem(`${KEY}.${progressKey()}`); } catch(e){} location.reload(); },

    initials(name){ return String(name||"").trim().split(/\s+/).map(w=>w[0]||"").join("").slice(0,2).toUpperCase(); },
    firstName(name){ return String(name||"").trim().split(/\s+/)[0] || ""; }
  };

  window.LMS = LMS;
  LMS.sync = sync;
  document.addEventListener("DOMContentLoaded", () => {      // banner on preview pages
    if (!isPreview()) return;
    const b = document.createElement("div");
    b.style.cssText = "position:sticky;top:0;z-index:60;background:#FFF4DC;color:#6B4E00;font:600 13px/1.4 system-ui,sans-serif;padding:8px 16px;border-bottom:1px solid #F3E2B5;text-align:center";
    b.textContent = "Preview mode: nothing here is recorded. You still see your score at the end.";
    document.body.prepend(b);
  });
  LMS.settingsDone = currentUser() ? LMS.loadSettings() : Promise.resolve(null);   // trainer name etc. (cached for next time)
  LMS.syncDone = sync();    // resolves (true if anything changed) whenever the Sheet answers, however long it takes
  /* Attempts taken before per-question answers were recorded: this browser still holds the person's answers (kept for "Review answers").
     Send them up once so the Grades page charts can include them. The server only fills a Grades row whose Items cell is empty. */
  LMS.syncDone.then(() => { const u = currentUser(); if (!u || !u.email || !LMS.config.backendUrl || isPreview()) return;
    ["d3-exam-product-knowledge-1", "exam-product-knowledge-2", "exam-product-knowledge-3"].forEach(id => {
      const g = LMS.getReview(id), flag = "itemsSent." + u.email + "." + id;
      if (!g || !Array.isArray(g.rows) || read(flag, false)) return;
      Promise.resolve(send("backfillItems", { id, items: JSON.stringify({ rev: g.rows.map(r => [r.q, r.pts, r.mine]) }) })).then(res => { if (res && res.ok) write(flag, true); }).catch(() => {});
    }); }).catch(() => {});
  LMS.ready = Promise.race([LMS.syncDone, new Promise(r => setTimeout(() => r(false), 8000))]);   // pages that must wait on the Sheet wait at most 8s
})();
