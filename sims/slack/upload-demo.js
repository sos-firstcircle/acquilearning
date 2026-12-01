/* Request to upload onboarding documents in Slack (guided demo + practice). Slack and Finder look-alikes, fake data.
   Page sets window.UPLOAD_MODE = "practice" for the practice; otherwise it is the guided demo (narrator: Reyster, ticks d7-demo-upload).
   Flow: your team channel > Pins (Sophia Pesa's template) > paste + fill > Finder: select the files, New Folder with Selection, rename, Compress >
   attach the zip > send > react with the ticket (search the emoji picker) > "Raise a request" (only visible to you) > Jira thread >
   Sales Ops reactions (eyes, hourglass, eyes, check) with replies in the thread.
   Real Slack texts copied from screen recordings (Dec 1, 2026): the pinned template, the Raise a request prompt, the Jira bot message and its Status line. */
(function(){
  var PRACTICE = window.UPLOAD_MODE === "practice";
  /* Day 7 afternoon: locked until 1:00 PM Manila time on Dec 1, 2026 (admins and preview skip the lock). Change OPENS_AT to move it. */
  var OPENS_AT = new Date("2026-12-01T13:00:00+08:00");
  (function(){
    var admin = false; try { admin = !!(window.LMS && LMS.isAdmin && LMS.isAdmin()); } catch (e) {}
    if (admin || Date.now() >= OPENS_AT.getTime()) return;
    window.__locked = true;
  })();
  if (window.__locked) {
    document.body.innerHTML = '<div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;min-height:100vh;display:grid;place-items:center;background:#f6f8f8;padding:20px"><div style="background:#fff;border-radius:16px;padding:32px 36px;max-width:460px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.12)"><div style="font-size:44px">\ud83d\udd12</div><h2 style="margin:8px 0">This opens at 1:00 PM</h2><p style="color:#456;line-height:1.55;margin:0 0 18px">This activity is part of the Day 7 afternoon. It unlocks today at 1:00 PM (Manila time). Please come back then.</p><a href="../dashboard.html" style="display:inline-block;background:#0f2a2e;color:#fff;text-decoration:none;border-radius:8px;padding:10px 20px;font-weight:600">Back to Day 7</a></div></div>';
    return;
  }
  var $ = function(s){ return document.querySelector(s); };
  var esc = function(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){ return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var norm = function(s){ return String(s || "").toLowerCase().replace(/[^a-z0-9]/g, ""); };
  var digits = function(x){ return String(x || "").replace(/\D/g, "").replace(/^(0|63)/, ""); };
  var ME = "Hanna Test"; try { var u = LMS.user(); if (u && u.name) ME = u.name; } catch (e) {}
  var TEAM = "exbt1", CH = "acq-application-" + TEAM;
  var L = PRACTICE
    ? { name: "Mendoza Trucking Services", id: "305519", bvp: "complete", type: "B2C", email: "liza.mendoza@example.com", mobile: "09185550177", year: "2021", docs: ["ID.pdf", "BS.pdf", "Proof of Billing.pdf", "DTI.pdf", "Mayors Permit.pdf"] }
    : { name: "Dela Cruz Hardware", id: "301778", bvp: "partial", type: "B2B", email: "mario.delacruz@example.com", mobile: "09175550142", year: "2019", docs: ["AFS.pdf", "BS.pdf", "AOI.pdf", "SEC COR.pdf"] };
  var TPL_LINES = ["Lead Name: ", "Lead ID: ", "Request: be specific if for CLO or BVP (if for BVP-- partial or complete)", "B2B/B2C? ", "FC Account email address: ", "FC Account mobile number: ", "Year of registration: ", "Notes: "];
  var TPL = TPL_LINES.join("\n");
  var INSTR = /be specific if for CLO or BVP \(if for BVP-- partial or complete\)/i;
  var CHS = ["acq-am-onboarding", "acquisition-general", "general", "fc-random", CH, "it-support-requests", "fc-shoutout"];
  var PRIV = {}; PRIV[CH] = 1;
  var tm = function(){ return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };
  var toast = function(m){ var t = $("#toast"); t.textContent = m; t.style.display = "block"; clearTimeout(toast.h); toast.h = setTimeout(function(){ t.style.display = "none"; }, 2600); };

  /* ---------- state ---------- */
  var cur = "acq-am-onboarding", tab = "messages", sent = null, threadOpen = false, forceBar = false, attached = null, sentFile = null;
  var MSGS = [
    { id: "h1", who: "HubSpot", app: true, t: "9:08 AM", html: "Hi Justin Masilang, lead 376314's AFS needs resubmission.<br><b>Company name:</b> BC Architects Design Corp<br><b>RCL Application Status:</b> 0 - Preliminary CLO Assessment (RiskOps)" },
    { id: "h2", who: "HubSpot", app: true, t: "9:41 AM", html: "@Romeo Jerome Limas<br>Congratulations! GOLDEN ARROW ELECTROCARE CORPORATION is now BA-verified." }
  ];
  var R = [];           /* thread replies */
  var RX = [];          /* reactions on my request */
  var STATUS = "Open";
  var JIRA_ID = "ACQBVP-6915";
  var EMO = [["😀", "grinning smile happy"], ["😂", "joy laugh"], ["😊", "blush smile"], ["😍", "heart eyes love"], ["😎", "sunglasses cool"], ["🤔", "thinking"], ["😅", "sweat smile"], ["😢", "cry sad"], ["😡", "angry"], ["🙏", "pray thanks please"], ["👍", "thumbsup +1 yes"], ["👎", "thumbsdown -1 no"], ["👏", "clap"], ["🙌", "raised hands"], ["💪", "muscle strong"], ["👌", "ok hand"], ["🤝", "handshake deal"], ["👋", "wave hi"], ["❤️", "heart love"], ["🔥", "fire"], ["⭐", "star"], ["🎉", "tada party"], ["🎊", "confetti"], ["💯", "100"], ["✨", "sparkles"], ["🚀", "rocket"], ["💡", "bulb idea"], ["📌", "pushpin pin"], ["📎", "paperclip"], ["📁", "file folder"], ["📂", "open file folder"], ["📄", "page document"], ["📝", "memo note"], ["📋", "clipboard"], ["📞", "telephone call"], ["📧", "email"], ["📅", "calendar date"], ["⏰", "alarm clock"], ["⌛", "hourglass sand"], ["🔔", "bell"], ["🔒", "lock"], ["🔑", "key"], ["🧾", "receipt"], ["🎟️", "admission tickets ticket"], ["🎫", "ticket yellow ticket"], ["🏷️", "label tag"], ["💰", "money bag"], ["💵", "dollar cash"], ["🏦", "bank"], ["🏠", "house home"], ["🏢", "office building"], ["🚗", "car"], ["✈️", "airplane"], ["☕", "coffee"], ["🍕", "pizza"], ["🎂", "cake birthday"], ["🌟", "glowing star"], ["☀️", "sun"], ["🌧️", "rain"], ["🌈", "rainbow"], ["⚡", "zap lightning"], ["✅", "white check mark done"], ["☑️", "ballot box check"], ["❌", "x cross"], ["⚠️", "warning"], ["❓", "question"], ["❗", "exclamation"], ["👀", "eyes"], ["🧐", "monocle"], ["🐶", "dog"], ["🐱", "cat"], ["🐢", "turtle"], ["🦄", "unicorn"], ["🌸", "blossom flower"], ["🍀", "clover luck"]];
  var flags = {}, counts = { wrongCh: 0, wrongEmo: 0, mainAfter: 0, pickWrong: 0 };

  /* ---------- Mac Dock (Finder first, Slack is the current app) ---------- */
  function pie(cx, cy, r, a0, a1, col){
    var p = function(a){ var t = a * Math.PI / 180; return [(cx + r * Math.cos(t)).toFixed(2), (cy + r * Math.sin(t)).toFixed(2)]; }, A = p(a0), B = p(a1);
    return '<path d="M' + cx + ' ' + cy + ' L' + A[0] + ' ' + A[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + B[0] + ' ' + B[1] + ' Z" fill="' + col + '"/>';
  }
  function dockHtml(){
    var sq = function(x, y, c){ return '<rect x="' + x + '" y="' + y + '" width="11" height="11" rx="3" fill="' + c + '"/>'; };
    var petals = ""; ["#f9c846", "#f59e3c", "#ef5d5d", "#d65a9c", "#8b63c9", "#4a8df0", "#4cc1c8", "#6bc66b"].forEach(function(c, i){ petals += '<ellipse cx="28" cy="18" rx="6" ry="10" fill="' + c + '" opacity=".8" transform="rotate(' + (i * 45) + ' 28 28)"/>'; });
    var ico = {
      finder: '<svg viewBox="0 0 56 56"><defs><linearGradient id="fl" x1="0" x2="1"><stop offset="0" stop-color="#5ab4ff"/><stop offset="1" stop-color="#1d6df0"/></linearGradient></defs><rect width="56" height="56" rx="13" fill="#e9eef7"/><path d="M0 13a13 13 0 0 1 13-13H30c-3 8-3 30 0 56H13A13 13 0 0 1 0 43z" fill="url(#fl)"/><rect x="15" y="16" width="3" height="9" rx="1.5" fill="#123"/><rect x="37" y="16" width="3" height="9" rx="1.5" fill="#123"/><path d="M14 36q14 11 28 0" stroke="#123" stroke-width="3" fill="none" stroke-linecap="round"/></svg>',
      launchpad: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#dcd8d3"/>' + sq(10, 10, "#7ed957") + sq(22.5, 10, "#f9b233") + sq(35, 10, "#f58a2a") + sq(10, 22.5, "#e0392b") + sq(22.5, 22.5, "#b5b5b8") + sq(35, 22.5, "#f2546e") + sq(10, 35, "#9b4fd1") + sq(22.5, 35, "#2f8ff0") + sq(35, 35, "#3fd0a5") + '</svg>',
      settings: '<svg viewBox="0 0 56 56"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9b9bd"/><stop offset="1" stop-color="#76767b"/></linearGradient></defs><rect width="56" height="56" rx="13" fill="url(#sg)"/><circle cx="28" cy="28" r="19" fill="none" stroke="#4a4a4f" stroke-width="7" stroke-dasharray="5.2 5.2"/><circle cx="28" cy="28" r="15" fill="#5a5a60"/><circle cx="28" cy="28" r="10" fill="#cfcfd3"/><circle cx="28" cy="28" r="4" fill="#55555b"/></svg>',
      photos: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#fff"/>' + petals + '</svg>',
      notes: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#f4f3ee"/><path d="M0 13a13 13 0 0 1 13-13h30a13 13 0 0 1 13 13v6H0z" fill="#f7c93c"/><rect x="8" y="28" width="40" height="1.6" fill="#cfcdc6"/><rect x="8" y="37" width="40" height="1.6" fill="#cfcdc6"/><rect x="8" y="46" width="40" height="1.6" fill="#cfcdc6"/></svg>',
      chrome: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#f2f2f2"/>' + pie(28, 28, 21, 210, 330, "#ea4335") + pie(28, 28, 21, 330, 450, "#fbbc05") + pie(28, 28, 21, 90, 210, "#34a853") + '<circle cx="28" cy="28" r="10.5" fill="#fff"/><circle cx="28" cy="28" r="8" fill="#4285f4"/></svg>',
      safari: '<svg viewBox="0 0 56 56"><defs><linearGradient id="sf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5cc3ff"/><stop offset="1" stop-color="#1f6fe5"/></linearGradient></defs><rect width="56" height="56" rx="13" fill="#f2f2f2"/><circle cx="28" cy="28" r="21" fill="url(#sf)"/><circle cx="28" cy="28" r="21" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="1 4.2"/><polygon points="41,15 31,31 25,25" fill="#ee3b2e"/><polygon points="15,41 25,25 31,31" fill="#f4f4f4"/></svg>',
      slack: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#fff"/><rect x="26" y="9" width="7" height="19" rx="3.5" fill="#2eb67d"/><rect x="28" y="26" width="19" height="7" rx="3.5" fill="#ecb22e"/><rect x="23" y="28" width="7" height="19" rx="3.5" fill="#e01e5a"/><rect x="9" y="23" width="19" height="7" rx="3.5" fill="#36c5f0"/><circle cx="17" cy="14" r="3.6" fill="#36c5f0"/><circle cx="42" cy="17" r="3.6" fill="#2eb67d"/><circle cx="39" cy="42" r="3.6" fill="#ecb22e"/><circle cx="14" cy="39" r="3.6" fill="#e01e5a"/></svg>',
      viber: '<svg viewBox="0 0 56 56"><rect width="56" height="56" rx="13" fill="#7360f2"/><path d="M28 12c-9 0-15 5-15 13.5 0 5 2 8.5 5.500 10.500V44l7-5c.9.2 1.700.3 2.500.3 9 0 15-5 15-13.800S37 12 28 12z" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 19c1 5 5 10 12 12l2.500-2.500-3.500-3-2 1.500c-2-1-3.500-2.500-4.500-4.500l1.500-2-3-3.500z" fill="#fff"/></svg>'
    };
    var order = [["finder", 1, "Finder"], ["launchpad", 0, "Launchpad"], ["settings", 0, "System Settings"], ["photos", 0, "Photos"], ["notes", 0, "Notes"], ["chrome", 0, "Google Chrome"], ["safari", 0, "Safari"], ["slack", 1, "Slack"], ["viber", 0, "Viber"]];
    return '<div id="dock"><div class="dk">' + order.map(function(o){ return '<button class="dki" ' + (o[0] === "finder" ? 'id="fbtn" ' : 'data-app="' + o[2] + '" ') + 'title="' + o[2] + '">' + ico[o[0]] + (o[1] ? '<i class="rd"></i>' : "") + '</button>'; }).join("") + '</div></div>';
  }

  /* ---------- page ---------- */
  var st = document.createElement("style");
  st.textContent = "#ws{grid-template-columns:240px minmax(0,1fr) !important}#thr{position:fixed !important;top:32px;right:340px;bottom:0;width:400px !important;z-index:50;box-shadow:-8px 0 28px rgba(0,0,0,.28);border-left:1px solid #bbb}" +
    "#cwrap textarea{position:relative;z-index:1;line-height:1.45;font-size:14px}#cback{position:absolute;inset:0;padding:10px 12px;white-space:pre-wrap;word-wrap:break-word;overflow:hidden;color:transparent;line-height:1.45;font:14px/1.45 -apple-system,\"Segoe UI\",Helvetica,Arial,sans-serif;pointer-events:none}#cback mark{background:#ffc98a;color:transparent;border-radius:4px;padding:1px 0}.mt .at{background:#ffc98a !important;color:#1264a3}" +
    "#compose.dropping{outline:3px dashed #f5a623;outline-offset:2px;background:#fff8e6}" +
    ".tbar{display:none;position:absolute;right:18px;top:-16px;background:#fff;border:1px solid #ccc;border-radius:8px;padding:2px 4px;gap:2px;box-shadow:0 2px 8px rgba(0,0,0,.18);z-index:5}.msg:hover .tbar,.tbar.show{display:flex}.tbar button{border:0;background:none;font-size:16px;padding:3px 7px;border-radius:6px;cursor:pointer}.tbar button:hover{background:#eee}" +
    ".rx{display:flex;gap:6px;margin-top:6px;flex-wrap:wrap}.rx .chip{border:1px solid #1264a3;background:#e8f5fa;border-radius:999px;padding:1px 9px;font-size:13px}" +
    ".jira{border-left:4px solid #ddd;padding-left:10px;margin-top:4px}.jira .stt{margin-top:6px;color:#616061;font-size:13px}.jira .sq{display:inline-block;width:12px;height:12px;border-radius:3px;vertical-align:-1px;margin-right:4px}.jira .row2{margin-top:8px;font-size:13px;color:#616061;border-top:1px solid #ddd;padding-top:8px}.jira .row2 a{color:#1264a3}.jira .avs{display:inline-grid;place-items:center;width:20px;height:20px;border-radius:5px;color:#fff;font-size:11px;font-weight:700;vertical-align:middle}.jira .jb{margin-top:8px;display:flex;gap:8px}.jira .jb span{border:1px solid #bbb;border-radius:6px;padding:4px 14px;font-weight:700;font-size:13px}.jira .jb span.g{background:#007a5a;border-color:#007a5a;color:#fff}" +
    ".fcard{display:inline-flex;gap:8px;align-items:center;border:1px solid #ccc;border-radius:8px;padding:6px 10px;margin-top:6px;background:#fff;font-size:13px}" +
    "#catt{display:none;padding:8px 10px 0}#catt .chip2{display:inline-flex;gap:8px;align-items:center;border:1px solid #ccc;border-radius:8px;padding:6px 10px;background:#f8f8f8;font-size:13px}#catt .chip2 b{cursor:pointer;color:#999}" +
    "#pinv{padding:12px 18px;overflow:auto;flex:1}#pinv .pm{background:#fffbe8;border:1px solid #f0e2a8;border-radius:8px;padding:10px 14px}#tplblk{margin:6px 0;padding:6px 8px;border-radius:6px;cursor:pointer;line-height:1.55}#tplblk:hover{background:#e8f1fb}#tplblk.sel{background:#b3d4fc}" +
    "#ws{height:calc(100% - 32px - 76px) !important}#thr{bottom:76px !important}#dock{position:fixed;left:0;right:0;bottom:0;height:76px;display:flex;align-items:center;justify-content:center;background:linear-gradient(#2a2a30,#1b1b20);z-index:30}#dock .dk{display:flex;gap:10px;padding:6px 14px;border-radius:18px;background:rgba(255,255,255,.14)}.dki{width:52px;height:52px;border:0;border-radius:13px;padding:0;background:none;cursor:pointer;position:relative}.dki svg{width:52px;height:52px;display:block}.dki .rd{position:absolute;left:50%;bottom:-8px;width:4px;height:4px;margin-left:-2px;border-radius:50%;background:#ddd}body.has-g #dock{right:340px}" +
    "#mention{display:none;position:absolute;left:10px;bottom:100%;margin-bottom:4px;background:#fff;border:1px solid #ddd;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.25);z-index:40;min-width:320px;overflow:hidden}#mention .mi{padding:8px 14px;cursor:pointer;display:flex;gap:10px;align-items:center}#mention .mi:hover,#mention .mi.on{background:#1264a3;color:#fff}#mention small{opacity:.8}" +
    "#cbub{display:none;position:fixed;right:360px;top:48px;width:300px;background:#fff;border:1px solid #ddd;border-left:5px solid #2eb67d;border-radius:12px;box-shadow:0 10px 36px rgba(0,0,0,.35);padding:12px 14px;z-index:55;font-size:14px}#cbub .cf2{display:inline-flex;gap:8px;align-items:center;border:1px solid #ccc;border-radius:8px;padding:5px 10px;margin-top:6px;background:#f8f8f8}" +
    "#raise .box{width:460px !important}#raise .sel{border:2px solid #1264a3;border-radius:8px;padding:9px 12px;display:flex;justify-content:space-between;cursor:pointer;box-shadow:0 0 0 3px rgba(18,100,163,.25);color:#666}#raise .opts{border:1px solid #ddd;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.25);margin-top:4px;overflow:hidden}#raise .opts div{padding:9px 14px;cursor:pointer}#raise .opts div:hover{background:#2c63a1;color:#fff}#raise label{font-weight:700;display:block;margin:10px 0 4px}#raise .fld{border:1px solid #868686;border-radius:8px;padding:9px 12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#raise .acts2{display:flex;justify-content:flex-end;gap:10px;border-top:1px solid #eee;margin-top:16px;padding-top:12px}" +
    "#newpill{display:none;position:absolute;top:56px;left:50%;transform:translateX(-50%);background:#2c63a1;color:#fff;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:600;cursor:pointer;z-index:6;box-shadow:0 2px 8px rgba(0,0,0,.3)}" +
    "#fin{display:none;position:fixed;left:50%;top:70px;transform:translateX(-50%);width:660px;max-width:calc(100vw - 380px);background:#fff;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.5);z-index:80;overflow:hidden;font-size:13px;user-select:none}#fin .tb2{background:#ececec;padding:8px 12px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #d0d0d0;font-weight:600;color:#444}#fin .dot{width:12px;height:12px;border-radius:50%;display:inline-block}#fin .dot.r{background:#ff5f57;cursor:pointer}#fin .dot.y{background:#febc2e}#fin .dot.gr{background:#28c840}" +
    "#fin .hd2,#fin .frow{display:grid;grid-template-columns:1fr 80px 110px;padding:3px 12px;align-items:center}#fin .hd2{color:#888;border-bottom:1px solid #eee;font-size:12px}#fin .frow{height:24px}#fin .frow.on{background:#0a64f0;color:#fff}#fin .frow input{font:inherit;width:100%;border:2px solid #0a64f0;border-radius:3px;padding:0 3px}#fin #finl{min-height:190px;padding-bottom:12px}" +
    "#fmenu{display:none;position:fixed;background:rgba(246,246,246,.98);border:1px solid #ccc;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.35);padding:4px 0;min-width:240px;z-index:95;font-size:13px}#fmenu div{padding:3px 16px;cursor:default}#fmenu div:hover{background:#0a64f0;color:#fff}#fmenu hr{border:0;border-top:1px solid #ddd;margin:4px 0}" +
    "#emo{width:340px !important}#emo .grid{display:flex;flex-wrap:wrap;gap:4px;max-height:210px;overflow:auto;margin-top:8px}#emo .grid button{font-size:22px;border:0;background:none;border-radius:6px;padding:2px 5px;cursor:pointer}#emo .grid button:hover{background:#e8f1fb}" +
    "#pick{display:none;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:70;align-items:center;justify-content:center}#pick .box{width:560px;max-width:calc(100vw - 380px);background:#f1f1f1;border-radius:10px;overflow:hidden;font-size:13px}#pick .bar{padding:10px 14px;background:#e9e9e9;border-bottom:1px solid #d0d0d0}#pick .prow{padding:6px 14px;background:#fff;border-bottom:1px solid #eee;cursor:pointer;display:grid;grid-template-columns:1fr 80px 110px}#pick .prow.on{background:#0a64f0;color:#fff}#pick .prow.dim{color:#aaa;cursor:default}#pick .bt{padding:10px 14px;display:flex;justify-content:flex-end;gap:8px}" +
    "#raise{display:none;position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:75;align-items:flex-start;justify-content:center;padding-top:14vh}#raise .box{background:#fff;border-radius:10px;width:420px;max-width:92vw;padding:16px 18px;box-shadow:0 14px 50px rgba(0,0,0,.45)}" +
    ".dobox{display:flex;gap:12px;align-items:center;background:#e8f6ec;border:2px solid #1c7a40;border-radius:10px;padding:8px 12px;margin:8px 0}.dobox .bx{font-size:44px;line-height:1;color:#1c7a40;font-weight:900}.dobox .tx{font-size:14px;line-height:1.4;color:#10401f;font-weight:600}" +
    ".qwrong{display:flex;gap:12px;align-items:center;background:#fdecee;border:2px solid #b3243a;border-radius:10px;padding:8px 12px;margin:8px 0}.qwrong .bx{font-size:48px;line-height:1;color:#b3243a;font-weight:900}.qwrong .tx{font-size:14px;line-height:1.4;color:#5a1020;font-weight:600}.qok{background:#e8f6ec;border:2px solid #1c7a40;border-radius:10px;padding:8px 12px;margin:8px 0;color:#10401f;font-weight:700}" +
    "#ld{display:none;position:fixed;top:56px;left:calc(50% - 170px);transform:translateX(-50%);background:#fff;border:1px solid #ddd;border-radius:12px;box-shadow:0 10px 36px rgba(0,0,0,.35);padding:14px 20px;z-index:300;align-items:center;gap:14px;font-weight:600;font-size:14px;pointer-events:none}#ld .sp{width:22px;height:22px;border:3px solid #ddd;border-top-color:#1264a3;border-radius:50%;animation:ldsp .8s linear infinite}@keyframes ldsp{to{transform:rotate(360deg)}}" +
    ".dontbox{display:flex;gap:12px;align-items:center;background:#fdecee;border:2px solid #b3243a;border-radius:10px;padding:8px 12px;margin:8px 0}.dontbox .bx{font-size:44px;line-height:1;color:#b3243a;font-weight:900}.dontbox .tx{font-size:14px;line-height:1.4;color:#5a1020;font-weight:600}.dontbox .tx small{display:block;font-weight:400;color:#7a3040}" +
    "#g ul{margin:0 0 12px;padding-left:20px;font-size:15px;line-height:1.55}#g ul li{margin:3px 0}";
  document.head.appendChild(st);

  document.body.innerHTML =
    '<div id="top"><div class="s">🔍 Describe what you are looking for</div></div>' +
    '<div id="ws"><aside id="chs"><h2>First Circle ⌄</h2><div class="sec">Channels</div>' + CHS.map(function(c){ return '<a class="ch" data-ch="' + c + '">' + (PRIV[c] ? "🔒" : "#") + " " + c + '</a>'; }).join("") + '</aside>' +
    '<main id="chan"><div class="hd"><span>👥 24</span><b id="chn"></b><div class="tabs"><i class="on" id="tabmsgs" style="cursor:pointer">Messages</i><i id="tabpins" style="cursor:pointer">📌 Pins</i><i>Files</i><i>Workflows</i></div></div>' +
    '<div id="msgs"></div><div id="pinv" style="display:none"></div>' +
    '<div id="compose"><div id="mention"></div><div class="tb"><b>B</b><i>I</i><u>U</u><s>S</s><span>🔗</span><span>☰</span></div><div id="catt"></div><div id="cwrap" style="position:relative"><div id="cback"></div><textarea id="cin" rows="1"></textarea></div><div class="cf"><button class="plus" id="cplus" title="Attach">＋</button><span>Aa</span><span id="cemo" title="Emoji" style="cursor:pointer">☺</span><button class="send" id="csend" disabled>➤</button></div>' +
    '<div id="plusmenu"><div data-pm="x">File, canvas, or list</div><div data-pm="x">Text snippet</div><div data-pm="up">Upload from your computer</div></div></div></main>' +
    '<aside id="thr"><div class="th"><span>Thread</span><button class="x" title="Close">×</button></div><div class="body" id="thb"></div>' +
    '<div class="comp"><div id="tatt" style="display:none;padding:8px 10px 0"></div><textarea id="tin" rows="1" placeholder="Reply to thread..."></textarea><div class="cf"><button class="plus" id="tplus" title="Attach">＋</button><span>Aa</span><button class="send" id="tsend" disabled>➤</button></div></div><div id="newpill">↓ 1 new message &nbsp;×</div></aside></div>' +
    '<div id="emo" style="display:none;position:fixed;z-index:60;background:#fff;border:1px solid #ddd;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:10px"><input id="emq" type="text" placeholder="Search for emoji" autocomplete="off" style="width:100%;border:1px solid #868686;border-radius:6px;padding:7px 10px;font:inherit;outline:0"><div class="grid" id="emr"></div></div>' +
    '<div id="pick"><div class="box"><div class="bar"><b>Downloads</b> <span style="color:#777">Click a file to select it.</span></div><div id="pickl"></div><div class="bt"><button class="sbtn" id="pcancel">Cancel</button><button class="sbtn go" id="popen" disabled>Open</button></div></div></div>' +
    '<div id="raise"><div class="box"><div style="display:flex;justify-content:space-between;font-weight:700;font-size:17px">Raise a request <span>×</span></div><p style="color:#616061;margin:18px 0 28px">Loading...</p><div style="text-align:right"><span class="sbtn">Cancel</span></div></div></div>' +
    '<div id="fin"><div class="tb2"><span class="dot r" id="fclose" title="Close"></span><span class="dot y"></span><span class="dot gr"></span><span style="margin-left:10px">Downloads</span><span id="fact" title="Action" style="margin-left:auto;cursor:pointer;border:1px solid #bbb;border-radius:6px;padding:0 8px;background:#fff">⋯ ▾</span></div><div class="hd2"><span>Name</span><span>Size</span><span>Kind</span></div><div id="finl"></div></div><div id="fmenu"></div>' +
    dockHtml() +
    '<div id="cbub"></div><div id="ld"><span class="sp"></span><span id="ldt"></span></div><div id="toast"></div>';

  /* ---------- events ---------- */
  var H = {};
  function ev(n, d){ flags[n] = true; (H[n] || []).forEach(function(f){ try { f(d); } catch (e) { console.error(e); } }); }
  function on(n, f){ (H[n] = H[n] || []).push(f); }

  /* ---------- Slack: messages ---------- */
  function rxHtml(){ return RX.length ? '<div class="rx">' + RX.map(function(e){ return '<span class="chip" data-e="' + e + '">' + e + ' 1</span>'; }).join("") + '</div>' : ""; }
  function fileCard(f){ return f ? '<div class="fcard">' + (/\.png$/i.test(f) ? "🖼️" : "📦") + ' <b>' + esc(f) + '</b> <span style="color:#777">' + (/\.png$/i.test(f) ? "PNG" : "Zip") + '</span></div>' : ""; }
  function bar(){ return '<div class="tbar' + (forceBar ? " show" : "") + '"><button data-q="✅" title="white_check_mark">✅</button><button data-q="👀" title="eyes">👀</button><button data-q="⌛" title="hourglass">⌛</button><button data-picker="1" title="Add reaction">☺＋</button><button title="Forward" data-x="1">#➜</button><button title="Save" data-x="1">🔖</button><button title="More" data-x="1">⋮</button></div>'; }
  function myHtml(inThread){
    var lines = esc(sent || "").split("\n").join("<br>").replace("@sos", '<span class="at">@sos</span>');
    return '<div class="msg" id="' + (inThread ? "reqt" : "req") + '">' + bar() + '<div class="av me">' + esc(ME.charAt(0)) + '</div><div class="mb"><div class="mh"><b>' + esc(ME) + '</b><span class="t">' + sent_t + '</span></div><div class="mt">' + lines + '</div>' + fileCard(sentFile) + rxHtml() + (!inThread && R.length ? '<a class="rl" data-open="1">' + R.length + ' repl' + (R.length > 1 ? "ies" : "y") + '</a>' : "") + '</div></div>';
  }
  var sent_t = "";
  function jiraHtml(){
    var d = parse(sent || ""), flat = esc("Hi @sos requesting your assistance to upload " + L.bvp + " documents for BVP, thank you  Lead Name: " + d.name + " Lead ID: " + d.id + " B2B/B2C? " + d.type + " FC Account email address: " + d.email + " FC Account mobile number: ...");
    var col = { Open: "#bbb", Review: "#1264a3", "Waiting for AM": "#1264a3", Done: "#2eb67d" }[STATUS];
    return '<div class="jira"><i>[<a style="color:#1264a3">' + JIRA_ID + '</a>] ' + flat.replace("@sos", '<span class="at">@sos</span>') + '</i><div class="stt"><span class="sq" style="background:' + col + '"></span>Status: <i>' + STATUS + '</i></div><div class="row2"><span class="avs" style="background:#8a6d3b">' + esc(ME.charAt(0)) + '</span> Reporter: <a>' + esc(ME) + '</a> &nbsp; <span class="avs" style="background:#e8734a">S</span> Assignee: <a>Sales Operations</a></div><div class="jb"><span class="g">View</span><span>Change status</span></div></div>';
  }
  function repHtml(r, i){
    var last = i === R.length - 1;
    var who = r.who === "me" ? ME : r.who, ini = who.charAt(0);
    return '<div class="msg rep" id="rep' + i + '" data-rep="' + i + '"><div class="av ' + (r.who === "me" ? "me" : "bot") + '">' + esc(ini) + '</div><div class="mb"><div class="mh"><b>' + esc(who) + '</b>' + (r.app ? '<span class="app">APP</span>' : "") + '<span class="t">' + r.t + '</span></div><div class="mt">' + (r.jira ? jiraHtml() : r.html) + '</div>' + fileCard(r.file) + '</div></div>';
  }
  function ephHtml(){
    return '<div class="only">👁 Only visible to you</div><div class="msg" id="eph"><div class="av bot">A</div><div class="mb"><div class="mh"><b>Assist</b><span class="app">APP</span><span class="t">' + tm() + '</span></div><div class="mt"><span class="at">@' + esc(ME) + '</span> for additional help, raise a request below.</div><div style="margin-top:8px"><button class="sbtn" data-raise="1">Raise a request</button></div></div></div>';
  }
  function draw(){
    $("#chn").textContent = (PRIV[cur] ? "🔒 " : "# ") + cur;
    document.querySelectorAll("#chs .ch").forEach(function(a){ a.classList.toggle("on", a.dataset.ch === cur); });
    $("#cin").placeholder = "Message " + (PRIV[cur] ? "🔒" : "#") + cur;
    $("#tabmsgs").classList.toggle("on", tab === "messages"); $("#tabpins").classList.toggle("on", tab === "pins");
    $("#msgs").style.display = tab === "messages" ? "block" : "none"; $("#pinv").style.display = tab === "pins" ? "block" : "none";
    if (tab === "pins") drawPins();
    var out = "";
    if (cur !== CH) out = '<div class="msg"><div class="av bot">R</div><div class="mb"><div class="mh"><b>Reyster</b><span class="t">9:00 AM</span></div><div class="mt">Welcome to the channel! This is not the channel for document upload requests. Use your team\'s #acq-application channel.</div></div></div>';
    else {
      out = MSGS.map(function(m){ return '<div class="msg"><div class="av bot">' + m.who.charAt(0) + '</div><div class="mb"><div class="mh"><b>' + m.who + '</b><span class="app">APP</span><span class="t">' + m.t + '</span></div><div class="mt">' + m.html + '</div></div></div>'; }).join("");
      if (sent) out += myHtml(false);
      if (flags.ticket && !flags["jira-created"]) out += ephHtml();
    }
    var keep = $("#msgs").scrollTop;
    $("#msgs").innerHTML = out; $("#msgs").scrollTop = 1e6; void keep;
    wire(); if (threadOpen) drawThread();
    var cs = $("#csend"); cs.disabled = !($("#cin").value.trim() || attached);
  }
  function wire(){
    document.querySelectorAll("[data-q]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); toast("Not this one. Open the emoji picker (the smiley with the plus) and search for the ticket."); counts.wrongEmo++; ev("emoji-wrong", b.dataset.q); }; });
    document.querySelectorAll("[data-picker]").forEach(function(b){ b.onclick = function(e){ e.stopPropagation(); openEmo(b); }; });
    document.querySelectorAll("[data-open]").forEach(function(a){ a.onclick = function(){ openThread(); }; });
    document.querySelectorAll("[data-raise]").forEach(function(b){ b.onclick = function(){ raise(); }; });
  }
  function drawThread(){
    if (!sent) return;
    $("#thb").innerHTML = myHtml(true) + '<div class="cnt">' + (R.length ? R.length + " repl" + (R.length > 1 ? "ies" : "y") : "") + '</div>' + R.map(repHtml).join("");
    wire();
  }
  function openThread(){ threadOpen = true; $("#thr").classList.add("open"); drawThread(); ev("thread-open"); }
  $("#thr .x").onclick = function(){ $("#thr").classList.remove("open"); threadOpen = false; };

  /* ---------- tabs, channel, pins ---------- */
  $("#chs").onclick = function(e){ var a = e.target.closest(".ch"); if (!a) return; if (cur === CH && a.dataset.ch !== CH) { toast("Stay in your team channel while you do this exercise."); return; } cur = a.dataset.ch; tab = "messages"; draw(); ev("channel", cur); };
  $("#tabmsgs").onclick = function(){ tab = "messages"; draw(); ev("tab-messages"); };
  $("#tabpins").onclick = function(){ if (cur !== CH) { toast("Open your team's channel first."); return; } tab = "pins"; draw(); ev("pins"); };
  function drawPins(){
    $("#pinv").innerHTML = '<div style="font-size:13px;color:#616061;margin-bottom:8px">Pinned messages</div><div class="pm"><div style="font-size:12px;color:#616061">📌 Pinned by Sophia Pesa</div><div style="margin:4px 0"><b>Sophia Pesa</b> <span style="color:#616061;font-size:12px">set the channel description: Kindly send request as follows:</span></div>' +
      '<div id="tplblk" title="Click to select and copy">' + TPL_LINES.map(function(l){ return esc(l.trim()); }).join("<br>") + '</div><div>Dont forget to create a ticket!</div></div><div style="font-size:12px;color:#777;margin-top:6px">Tip: select the template lines and copy them (Cmd/Ctrl + C).</div>';
    $("#tplblk").onclick = function(){ this.classList.add("sel"); toast("Copied. Now go back to Messages and paste it (Cmd/Ctrl + V)."); ev("copied"); };
  }

  /* ---------- composer ---------- */
  var cin = $("#cin");
  function backdrop(){ var b = $("#cback"); if (!b) return; b.innerHTML = esc(cin.value).replace(/@sos\b/g, "<mark>@sos</mark>") + "\n"; b.scrollTop = cin.scrollTop; b.style.height = cin.offsetHeight + "px"; }
  setInterval(backdrop, 120); cin.addEventListener("scroll", backdrop);
  cin.addEventListener("input", function(){ $("#csend").disabled = !(cin.value.trim() || attached); drawMention(); });
  var MEN = [["@sos", "Acqui - Sales OpS", "6 members"], ["@Sophia Pesa", "Sophia Pesa", ""], ["@Sophie Tan", "Sophie Tan", ""]], menIdx = 0;
  function drawMention(){
    var m = $("#mention"), v = cin.value, mt = v.match(/@(\w*)$/);
    if (!mt) { m.style.display = "none"; return; }
    var q = mt[1].toLowerCase(), items = MEN.filter(function(x){ return x[0].toLowerCase().indexOf("@" + q) === 0 || x[1].toLowerCase().indexOf(q) === 0; });
    if (!items.length) { m.style.display = "none"; return; }
    m.innerHTML = items.map(function(x, i){ return '<div class="mi" data-at="' + x[0] + '"><b>' + esc(x[0].replace("@", "")) + '</b><span>' + esc(x[1]) + ' <small>' + esc(x[2]) + '</small></span></div>'; }).join("");
    m.style.display = "block";
    m.querySelectorAll(".mi").forEach(function(it){ it.onmousedown = function(e){ e.preventDefault(); cin.value = cin.value.replace(/@\w*$/, it.dataset.at + " "); m.style.display = "none"; cin.focus(); if (it.dataset.at === "@sos") ev("mention"); $("#csend").disabled = false; }; });
  }
  cin.addEventListener("paste", function(e){
    if (flags.copied && !flags.pasted) { e.preventDefault(); cin.value = (cin.value.trim() ? cin.value.replace(/\s+$/, "") + "\n\n" : "") + TPL; cin.style.height = "220px"; $("#csend").disabled = false; ev("pasted"); drawMention(); }
  });
  cin.addEventListener("keydown", function(e){ if ((e.key === "Enter" || e.key === "Tab") && $("#mention").style.display === "block") { e.preventDefault(); var f = $("#mention .mi"); if (f) f.onmousedown(e); return; } if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMain(); } });
  $("#csend").onclick = sendMain;
  function field(re, text){ var m = text.match(new RegExp("^" + re + "[^\\n]*$", "mi")); return m ? m[0] : null; }
  function parse(t){
    var g = function(re, strip){ var l = field(re, t); if (l == null) return ""; return l.replace(new RegExp("^" + strip + "[ \\t:]*", "i"), "").trim(); };
    var req = g("Request", "Request").replace(INSTR, "").trim();
    return { name: g("Lead Name", "Lead Name"), id: g("Lead ID", "Lead ID"), req: req, type: g("B2B", "B2B\\/B2C\\??"), email: g("FC Account email", "FC Account email address"), mobile: g("FC Account mobile", "FC Account mobile number"), year: g("Year of registration", "Year of registration") };
  }
  function missing(t){
    var d = parse(t), miss = [], low = norm(t);
    if (!/requesting/i.test(t) || t.indexOf("@sos") < 0) miss.push("the first line (Hi @sos requesting ...)");
    if (low.indexOf(norm(L.name)) < 0) miss.push("Lead Name");
    if (t.indexOf(L.id) < 0) miss.push("Lead ID");
    var body = t.replace(INSTR, "").replace(/B2B\/B2C\??/gi, "");
    var other = L.bvp === "partial" ? /complete/i : /partial/i;
    if (!new RegExp(L.bvp, "i").test(body.replace(/documents? for BVP/i, "").replace(/upload/ig, "") + " " + d.req) || (other.test(d.req) && !new RegExp(L.bvp, "i").test(d.req))) miss.push("Request (BVP, " + L.bvp + ")");
    var wantB = L.type.toLowerCase(), otherB = wantB === "b2b" ? /b2c/i : /b2b/i;
    if (body.toLowerCase().indexOf(wantB) < 0 || (otherB.test(body) && body.toLowerCase().indexOf(wantB) < 0)) miss.push("B2B/B2C");
    if (t.toLowerCase().indexOf(L.email.toLowerCase()) < 0) miss.push("FC Account email");
    if (digits(t).indexOf(digits(L.mobile)) < 0) miss.push("FC Account mobile number");
    if (t.indexOf(L.year) < 0) miss.push("Year of registration");
    return miss;
  }
  function sendMain(){
    if (cur !== CH) { toast("This is not your team's channel."); counts.wrongCh++; ev("wrong-channel"); return; }
    var t = cin.value.trim(); if (!t && !attached) return;
    if (sent) { toast("Use the thread for updates."); counts.mainAfter++; ev("main-after"); return; }
    if (!attached) { toast("Attach the zip file of the documents first (+ in the message box)."); ev("send-nofile"); return; }
    if (!PRACTICE) { var miss = missing(t); if (miss.length) { toast("Check: " + miss.join(", ")); return; } }
    sent = t; sent_t = tm(); sentFile = attached.name; flags.sentFileName = attached.name;
    cin.value = ""; cin.style.height = ""; attached = null; $("#catt").style.display = "none"; $("#csend").disabled = true;
    draw(); ev("sent");
  }
  function drawAtt(){
    var c = $("#catt");
    if (!attached) { c.style.display = "none"; c.innerHTML = ""; return; }
    c.style.display = "block"; c.innerHTML = '<span class="chip2">📦 <b style="color:#1d1c1d;cursor:default">' + esc(attached.name) + '</b> <span style="color:#777">Zip · ' + attached.size + '</span> <b data-rm="1">×</b></span>';
    c.querySelector("[data-rm]").onclick = function(){ attached = null; drawAtt(); $("#csend").disabled = !cin.value.trim(); };
    $("#csend").disabled = false;
  }
  /* drag the zip from Finder into the message box (same result as + > Upload from your computer) */
  ["#compose", "#msgs"].forEach(function(sel){
    var el = $(sel);
    el.addEventListener("dragover", function(e){ e.preventDefault(); e.dataTransfer.dropEffect = "copy"; });
    el.addEventListener("dragenter", function(e){ e.preventDefault(); $("#compose").classList.add("dropping"); });
    el.addEventListener("dragleave", function(e){ if (!e.relatedTarget || !el.contains(e.relatedTarget)) $("#compose").classList.remove("dropping"); });
    el.addEventListener("drop", function(e){
      e.preventDefault(); $("#compose").classList.remove("dropping");
      var d = e.dataTransfer.getData("text/plain") || "";
      if (d.indexOf("zip:") !== 0) { toast("Drag the zip file from Finder."); return; }
      attached = { name: d.slice(4), size: "1.6 MB" }; drawAtt(); closeFinder(); ev("dropped"); ev("attached");
    });
  });
  $("#cplus").onclick = function(e){ e.stopPropagation(); if ($("#fin").style.display === "block") closeFinder(); var m = $("#plusmenu"); m.style.display = m.style.display === "block" ? "none" : "block"; ev("plus"); };
  $("#plusmenu").onclick = function(e){ var it = e.target.closest("[data-pm]"); if (!it) return; $("#plusmenu").style.display = "none"; if (it.dataset.pm === "up") openPick(); else toast("Use Upload from your computer."); };
  document.addEventListener("click", function(e){
    if (!e.target.closest("#plusmenu") && e.target.id !== "cplus") $("#plusmenu").style.display = "none";
    if (!e.target.closest("#emo") && !e.target.closest("[data-picker]") && e.target.id !== "cemo") $("#emo").style.display = "none";
    if (!e.target.closest("#fmenu")) $("#fmenu").style.display = "none";
  });
  /* attach: file picker of the Downloads folder */
  var pickSel = null, pickMode = "main", tAtt = null;
  function openPick(mode){ closeFinder(); pickMode = mode || "main"; pickSel = null; drawPick(); $("#pick").style.display = "flex"; ev(pickMode === "main" ? "picker" : "tpicker"); }
  function drawPick(){
    var rows = [];
    if (pickMode === "thread") rows.push({ n: "ID.png", size: "310 KB", kind: "PNG image", ok: 1 });
    if (F.zip) rows.push({ n: F.zip, size: "1.6 MB", kind: "ZIP archive", ok: pickMode === "main" ? 1 : 0 });
    if (F.folder) rows.push({ n: F.folder, size: "--", kind: "Folder" });
    if (!F.folder) L.docs.forEach(function(d){ rows.push({ n: d, size: "160 KB", kind: "PDF Document" }); });
    $("#pickl").innerHTML = rows.map(function(r){ return '<div class="prow' + (r.ok ? "" : " dim") + (pickSel === r.n ? " on" : "") + '" data-n="' + esc(r.n) + '" data-ok="' + (r.ok ? 1 : 0) + '"><span>' + esc(r.n) + '</span><span>' + r.size + '</span><span>' + r.kind + '</span></div>'; }).join("");
    $("#pickl").querySelectorAll(".prow").forEach(function(p){ p.onclick = function(){ if (p.dataset.ok !== "1") { toast(pickMode === "main" ? "Only the zip file can be attached here. Zip the documents in Finder first." : "Attach the ID the client sent: ID.png."); counts.pickWrong++; return; } pickSel = p.dataset.n; drawPick(); $("#popen").disabled = false; ev("picker-select"); }; });
    $("#popen").disabled = !pickSel;
  }
  $("#pcancel").onclick = function(){ $("#pick").style.display = "none"; };
  $("#popen").onclick = function(){
    $("#pick").style.display = "none"; closeFinder();
    if (pickMode === "main") { attached = { name: pickSel, size: "1.6 MB" }; drawAtt(); ev("attached"); }
    else { tAtt = { name: pickSel, size: "310 KB" }; drawTAtt(); ev("tattached"); }
  };
  function drawTAtt(){
    var c = $("#tatt");
    if (!tAtt) { c.style.display = "none"; c.innerHTML = ""; return; }
    c.style.display = "block"; c.innerHTML = '<span class="chip2" style="display:inline-flex;gap:8px;align-items:center;border:1px solid #ccc;border-radius:8px;padding:6px 10px;background:#f8f8f8;font-size:13px">🖼️ <b>' + esc(tAtt.name) + '</b> <span style="color:#777">PNG</span> <b data-trm="1" style="cursor:pointer;color:#999">×</b></span>';
    c.querySelector("[data-trm]").onclick = function(){ tAtt = null; drawTAtt(); };
    $("#tsend").disabled = false;
  }
  $("#tplus").onclick = function(e){ e.stopPropagation(); openPick("thread"); };
  /* the client sends the ID (pop-up bubble) */
  function showBubble(){ flags.idarrived = true; var b = $("#cbub"); b.innerHTML = '<b>💬 Client</b> <span style="color:#777">just now</span><br>Hi! Here is my ID.<br><span class="cf2">🖼️ <b>ID.png</b></span><div style="color:#2a7a52;font-weight:700;margin-top:6px">Client sent their ID!</div>'; b.style.display = "block"; }
  function hideBubble(){ $("#cbub").style.display = "none"; }

  /* ---------- emoji picker (full picker, search) ---------- */
  var emoBtn = null, emoMode = "react";
  $("#cemo").onclick = function(e){ e.stopPropagation(); openEmo(this, "compose"); };
  function openEmo(btn, mode){
    var r = btn.getBoundingClientRect(), p = $("#emo"); emoBtn = btn; emoMode = mode || "react"; p.style.display = "block"; p.style.top = Math.max(8, (r.bottom > innerHeight - 330 && mode === "compose") ? r.top - 290 : Math.min(r.bottom + 6, innerHeight - 330)) + "px"; p.style.left = Math.max(10, Math.min(r.right - 340, innerWidth - 700)) + "px";
    $("#emq").value = ""; drawEmo(""); setTimeout(function(){ $("#emq").focus(); }, 30); ev("emoji-open");
  }
  function drawEmo(q){
    q = q.toLowerCase().trim(); var res = EMO.filter(function(e){ return !q || e[1].indexOf(q) >= 0; });
    $("#emr").innerHTML = res.length ? res.map(function(e){ return '<button data-em="' + e[0] + '" title="' + e[1].split(" ")[0] + '">' + e[0] + '</button>'; }).join("") : '<span style="color:#777;font-size:13px">No emoji found.</span>';
    $("#emr").querySelectorAll("[data-em]").forEach(function(b){ b.onclick = function(){ pickEmo(b.dataset.em); }; });
    if (q) ev("emoji-search", q);
  }
  $("#emq").addEventListener("input", function(){ drawEmo(this.value); });
  function pickEmo(e){
    $("#emo").style.display = "none";
    if (emoMode === "compose") { cin.value += e; cin.focus(); $("#csend").disabled = false; return; }
    if (e !== "🎫") { toast("Not this one. Search for the ticket."); counts.wrongEmo++; ev("emoji-wrong", e); return; }
    if (RX.indexOf(e) < 0) RX.push(e);
    forceBar = false; flags.ticket = true; draw(); ev("ticket");
    setTimeout(function(){ draw(); ev("eph"); }, 700);
  }

  /* ---------- Raise a request (Jira), only visible to you ---------- */
  var REQ_TYPES = ["BVP Upload", "CC/CLO Request", "Referral Lead Upload", "SBA Upload", "Self-Gen Lead Upload"];
  function rhead(t){ return '<div style="display:flex;justify-content:space-between;align-items:center;font-weight:800;font-size:20px"><span style="display:flex;gap:12px;align-items:center"><span style="width:40px;height:40px;border-radius:50%;border:5px solid #1264a3;display:inline-block;box-sizing:border-box"></span>' + t + '</span><span style="font-size:22px;color:#555">×</span></div>'; }
  function raise(){ ev("raise"); showRaise(1); }
  function showRaise(stage){
    var r = $("#raise"), box = r.querySelector(".box"); r.style.display = "flex";
    if (stage === 1) {
      box.innerHTML = rhead("Raise a request") + '<label>What do you need help with?</label><div class="sel" id="rsel"><span>Select a request type</span><span>⌄</span></div><div class="opts" id="ropts" style="display:none">' + REQ_TYPES.map(function(t){ return '<div data-rt="' + t + '">' + t + '</div>'; }).join("") + '</div><div class="acts2"><span class="sbtn" id="rcancel">Cancel</span></div>';
      $("#rsel").onclick = function(){ var o = $("#ropts"); o.style.display = o.style.display === "none" ? "block" : "none"; ev("rsel-open"); };
      box.querySelectorAll("[data-rt]").forEach(function(o){ o.onclick = function(){
        if (o.dataset.rt !== "BVP Upload") { toast("Not this one. Documents to upload for BVP: choose BVP Upload."); counts.wrongType = (counts.wrongType || 0) + 1; return; }
        ev("req-type"); showRaise(2);
      }; });
    } else {
      var sum = (sent || "").split("\n")[0].replace("@sos", "<@U08ENR40DN3>");
      box.innerHTML = rhead("Create a work item") + '<label>Reporter</label><div class="fld" id="rrep"><span style="display:inline-grid;place-items:center;width:24px;height:24px;border-radius:5px;background:#8a6d3b;color:#fff;font-size:12px;font-weight:700;margin-right:8px;vertical-align:middle">' + esc(ME.charAt(0)) + '</span><b>' + esc(ME.split(" ")[0]) + '</b> <span style="color:#a67c3b">●</span> ' + esc(ME) + '</div><label>Summary</label><div class="fld" id="rsum">' + esc(sum) + '</div><div class="acts2"><span class="sbtn" id="rcancel">Cancel</span><button class="sbtn go" id="rsubmit">Submit</button></div>';
      $("#rsubmit").onclick = function(){
        $("#raise").style.display = "none"; if (flags["jira-created"]) return; flags["jira-created"] = true;
        R.push({ who: "Assist", app: true, t: "Just now", jira: true }); draw(); openThread(); ev("jira-created");
      };
    }
    var c = $("#rcancel"); if (c) c.onclick = function(){ $("#raise").style.display = "none"; toast("Click Raise a request again and finish the steps. The request is only created after you click Submit."); };
  }

  /* ---------- thread reply ---------- */
  var tin = $("#tin");
  tin.addEventListener("input", function(){ $("#tsend").disabled = !tin.value.trim(); });
  tin.addEventListener("keydown", function(e){ if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#tsend").onclick(); } });
  $("#tsend").onclick = function(){
    var t = tin.value.trim();
    if (flags.idarrived && !flags.replyDone) {
      if (!tAtt) { toast("Attach the ID first: click + in the reply box and choose ID.png."); return; }
      if (!t) { toast("Add a short message with the ID."); return; }
    }
    if (!t && !tAtt) return;
    R.push({ who: "me", t: tm(), html: esc(t), file: tAtt ? tAtt.name : null }); flags.replyFile = tAtt ? tAtt.name : null; tin.value = ""; tAtt = null; drawTAtt(); $("#tsend").disabled = true; hideBubble(); hidePill();
    draw(); drawThread(); $("#thb").scrollTop = 1e6; ev("reply", t); flags.replyDone = true;
  };
  function hidePill(){ $("#newpill").style.display = "none"; }
  $("#newpill").onclick = function(){ $("#thb").scrollTop = 1e6; hidePill(); };
  /* what Sales Ops does (played by the page) */
  var STMAP = { "👀": "Review", "⏳": "Waiting for AM", "✅": "Done" };
  function so(emoji, text, file){
    if (emoji) { RX = ["🎫", emoji]; STATUS = STMAP[emoji]; }
    if (text) R.push({ who: "Sales Operations", t: tm(), html: text });
    if (!threadOpen) openThread(); else { draw(); drawThread(); }
    $("#thb").scrollTop = 0;
    if (text) $("#newpill").style.display = "block";
  }
  function me(text, file){ R.push({ who: "me", t: tm(), html: esc(text), file: file }); draw(); drawThread(); }

  /* ---------- Finder ---------- */
  var F = { docs: L.docs.slice(), sel: [], folder: null, zip: null, stage: "files", renaming: false, down: false, anchor: -1 };
  var NAME_OK = function(v){ return norm(v).indexOf(norm(L.name)) >= 0 && /docs|documents/i.test(v); };
  function rowsF(){
    var r = [];
    if (F.stage === "files") F.docs.forEach(function(d, i){ r.push({ n: d, size: (120 + i * 37) + " KB", kind: "PDF Document", type: "doc" }); });
    if (F.folder) r.push({ n: F.folder, size: "--", kind: "Folder", type: "folder" });
    if (F.zip) r.unshift({ n: F.zip, size: "1.6 MB", kind: "ZIP archive", type: "zip" });
    return r;
  }
  var FR = [];
  function drawF(){
    FR = rowsF();
    $("#finl").innerHTML = FR.map(function(r, i){
      var on = F.sel.indexOf(r.n) >= 0;
      var nm = (F.renaming && r.type === "folder") ? '<input id="fren" value="' + esc(r.n) + '">' : esc((r.type === "folder" ? "📁 " : r.type === "zip" ? "🗜️ " : "📄 ") + r.n);
      return '<div class="frow' + (on ? " on" : "") + '" data-i="' + i + '" data-t="' + r.type + '"' + (r.type === "zip" ? ' draggable="true" style="cursor:grab"' : "") + '><span>' + nm + '</span><span>' + r.size + '</span><span>' + r.kind + '</span></div>';
    }).join("");
    var rows = document.querySelectorAll("#finl .frow");
    rows.forEach(function(row){
      row.ondragstart = function(e){ if (row.dataset.t !== "zip") { e.preventDefault(); return; } e.dataTransfer.setData("text/plain", "zip:" + FR[+row.dataset.i].n); e.dataTransfer.effectAllowed = "copy"; ev("drag-start"); };
      row.onmousedown = function(e){ if (e.button === 2 || e.ctrlKey || e.metaKey) return; if (F.renaming) return; if (row.dataset.t === "zip") { F.sel = [FR[+row.dataset.i].n]; paintSel(); return; } F.down = true; F.anchor = +row.dataset.i; if (F.sel.indexOf(FR[F.anchor].n) < 0 || F.sel.length < 2) { F.sel = [FR[F.anchor].n]; paintSel(); } e.preventDefault(); var cx = e.clientX, cy = e.clientY, ty = row.dataset.t; clearTimeout(lp); lp = setTimeout(function(){ if (F.down) { F.down = false; showMenu(cx, cy, ty); } }, 800); };
      row.onmouseenter = function(){ if (!F.down) return; clearTimeout(lp); var a = Math.min(F.anchor, +row.dataset.i), b = Math.max(F.anchor, +row.dataset.i); F.sel = FR.slice(a, b + 1).map(function(x){ return x.n; }); paintSel(); };
      row.oncontextmenu = function(e){ e.preventDefault(); if (F.sel.indexOf(FR[+row.dataset.i].n) < 0) { F.sel = [FR[+row.dataset.i].n]; paintSel(); } showMenu(e.clientX, e.clientY, row.dataset.t); };
      row.onclick = function(e){ if (e.metaKey || e.ctrlKey) { e.preventDefault(); if (F.sel.indexOf(FR[+row.dataset.i].n) < 0) { F.sel = [FR[+row.dataset.i].n]; paintSel(); } showMenu(e.clientX, e.clientY, row.dataset.t); } };
    });
    var inp = $("#fren");
    if (inp) { inp.focus(); inp.select(); inp.onkeydown = function(e){ if (e.key === "Enter") commitName(inp.value.trim()); }; inp.onblur = function(){ /* keep editing */ }; }
  }
  function paintSel(){
    document.querySelectorAll("#finl .frow").forEach(function(row){ row.classList.toggle("on", F.sel.indexOf(FR[+row.dataset.i].n) >= 0); });
    if (F.stage === "files" && F.sel.length === L.docs.length && L.docs.every(function(d){ return F.sel.indexOf(d) >= 0; })) ev("selected");
  }
  var lp = null;
  document.addEventListener("mouseup", function(){ clearTimeout(lp); if (F.down) { F.down = false; } });
  function selType(){ var r = FR.filter(function(x){ return F.sel.indexOf(x.n) >= 0; })[0]; return r ? r.type : "doc"; }
  /* other ways to open the menu: the Action button (...), the Menu key / Shift+F10 */
  $("#fact").onclick = function(e){ e.stopPropagation(); if (!F.sel.length) { toast("Select the file or folder first."); return; } var r = this.getBoundingClientRect(); showMenu(r.left - 200, r.bottom + 4, selType()); };
  document.addEventListener("keydown", function(e){ if ($("#fin").style.display === "block" && F.sel.length && (e.key === "ContextMenu" || (e.shiftKey && e.key === "F10"))) { e.preventDefault(); var r = $("#fin").getBoundingClientRect(); showMenu(r.left + 120, r.top + 120, selType()); } });
  function showMenu(x, y, type){
    var m = $("#fmenu"), items = [], docsSel = F.stage === "files" && F.sel.length && F.sel.every(function(n){ return L.docs.indexOf(n) >= 0; });
    var n = F.sel.length;
    if (type === "folder") items = ["Open in New Tab", "Move to Trash", "-", "Get Info", "Rename", "Compress “" + (F.folder || "") + "”", "Duplicate", "Make Alias", "Quick Look", "-", "Copy", "Share..."];
    else items = ["New Folder with Selection (" + n + " Item" + (n > 1 ? "s" : "") + ")", "Open", "Open With", "Move to Trash", "-", "Get Info", "Rename...", "Compress " + n + " Item" + (n > 1 ? "s" : ""), "Duplicate", "Make Alias", "Quick Look", "-", "Copy", "Share..."];
    m.innerHTML = items.map(function(t){ return t === "-" ? "<hr>" : '<div data-m="' + esc(t) + '">' + esc(t) + '</div>'; }).join("");
    m.style.display = "block"; m.style.left = Math.min(x, innerWidth - 270) + "px"; m.style.top = Math.min(y, innerHeight - 330) + "px";
    ev("menu-open");
    m.querySelectorAll("[data-m]").forEach(function(d){ d.onclick = function(e){ e.stopPropagation(); m.style.display = "none"; menuPick(d.dataset.m, type, docsSel); }; });
  }
  function menuPick(t, type, docsSel){
    if (/^New Folder with Selection/.test(t)) {
      if (!(docsSel && F.sel.length === L.docs.length)) { toast("Select only the " + L.docs.length + " documents of this lead first."); return; }
      F.stage = "foldered"; F.folder = "New Folder With Items"; F.renaming = true; F.sel = [F.folder]; drawF(); ev("foldered"); return;
    }
    if (/^Compress “/.test(t)) { if (!F.folder || F.renaming || !NAME_OK(F.folder)) { toast("Rename the folder first: " + L.name + " - Docs for Upload."); return; } F.zip = F.folder + ".zip"; F.sel = [F.zip]; drawF(); ev("zipped"); return; }
    toast("Not this one. Look for the option that creates a new folder with your selection" + (type === "folder" ? " (already done): choose Compress." : "."));
    counts.menuWrong = (counts.menuWrong || 0) + 1;
  }
  function commitName(v){
    if (!v) return;
    if (!NAME_OK(v)) { toast("Name it like this: " + L.name + " - Docs for Upload"); return; }
    F.folder = v; F.renaming = false; F.sel = [v]; drawF(); ev("named");
  }
  document.querySelectorAll(".dki[data-app]").forEach(function(b){ b.onclick = function(){ toast("Not needed for this exercise. Use Finder to zip the documents."); }; });
  function closeFinder(){ $("#fin").style.display = "none"; $("#fmenu").style.display = "none"; F.down = false; }
  $("#fbtn").onclick = function(){ if ($("#fin").style.display === "block") { toast("Finder is already open."); return; } $("#pick").style.display = "none"; $("#plusmenu").style.display = "none"; $("#emo").style.display = "none"; $("#fin").style.display = "block"; drawF(); ev("finder"); };
  $("#fclose").onclick = function(e){ e.stopPropagation(); closeFinder(); ev("fclosed"); };

  /* ---------- practice ---------- */
  function PRACTICE_RUN(){
    var P = { answers: [], t0: 0, phase: "intro", ticket: false, jira: false, reply: false };
    var T2 = CH;
    document.body.classList.add("has-g");
    var layer = document.createElement("div"); layer.id = "res"; document.body.appendChild(layer);
    var side = document.createElement("div"); side.id = "sit"; document.body.appendChild(side);
    var DET = "Client: <b>" + L.name + "</b> (lead " + L.id + ")<br>Type: " + L.type + "<br>FC account email: " + L.email + "<br>FC mobile: " + L.mobile + "<br>Registered in: " + L.year + "<br>Documents: " + L.docs.join(", ") + " (complete set, ready for upload)";
    var QS = [
      { q: "What does the hourglass emoji on your request mean?", c: ["Sales Ops is reviewing it", "Sales Ops is waiting for you (the AM) to send pending documents", "The request is done", "The request was rejected"], a: 1,
        w: ["Wrong. The eyes emoji means Sales Ops is reviewing. The hourglass means they are waiting for you.", null, "Wrong. The check mark means done. The hourglass means they are waiting for you.", "Wrong. There is no rejected emoji. The hourglass means Sales Ops is waiting for you (the AM) to send documents."] },
      { q: "Sales Ops asked for pending documents and the client sends them later. Where do you send them?", c: ["Create a new request with a new ticket emoji", "Reply in the same Jira thread, with the files", "A new message in the team channel", "A DM to riskops"], a: 1,
        w: ["Wrong. Creating a new ticket will trigger a duplicate request and push you back in the queue. One ticket per lead only. Reply in the same thread.", null, "Wrong. Sales Ops follows the thread of your request. Reply in that thread, not in a new message.", "Wrong. Don't DM riskops. They have different document policies. Sales Ops handles it in the thread."] },
      { q: "In your first 3 months, who uploads the client's documents to BVP?", c: ["You, right away", "Sales Operations, after you ask in your team channel", "The client", "Riskops, after you DM them"], a: 1,
        w: ["Wrong. In your first 3 months, don't upload on your own. Riskops has different document policies, and it creates back and forth. Ask Sales Ops.", null, "Wrong. The client doesn't upload. Sales Ops uploads for you after you ask.", "Wrong. Don't DM riskops. Ask Sales Ops in your team channel."] },
      { q: "The client sends only one of the pending documents. What do you do?", c: ["Wait until you have all of them", "Send it right away in the thread, because risk reviews per document", "Send it by DM to Sales Ops", "Ask the client to resend everything as a zip"], a: 1,
        w: ["Wrong. Risk reviews per document. Send each document as soon as you have it. Don't wait for the complete set.", null, "Wrong. Send it in the thread of the request, not by DM.", "Wrong. No need to resend everything. Just send the new document in the thread."] },
      { q: "You are sending a follow-up document in the thread. Do you add the ticket emoji to your reply?", c: ["Yes, so Sales Ops notices it", "No. Only the first message gets the ticket; the request already exists", "Yes, but only for zip files", "Only if it is urgent"], a: 1,
        w: ["Wrong. Only the first message gets the ticket. Another ticket emoji on a reply creates a duplicate request and pushes you back in the queue.", null, "Wrong. No ticket emoji on replies, whatever the file is.", "Wrong. No ticket emoji on replies, even if it is urgent."] },
      { q: "Two days later, the same lead has more documents to upload. Do you create a new request?", c: ["Yes, a new request for every upload", "No. Reply in the existing thread of that lead", "Yes, but in another channel", "No. Send the documents by email"], a: 1,
        w: ["Wrong. One ticket per lead only. A new request creates duplicates and pushes you back in the queue. Reply in the existing thread.", null, "Wrong. Never another channel or another request. Reply in the existing thread of the lead.", "Wrong. Not by email. Reply in the existing thread of the lead."] },
      { q: "When you first make the request, where do the client's documents go?", c: ["In a separate message sent after the request", "In the main request message, attached together with the template", "Only in the Jira thread", "By email to Sales Ops"], a: 1,
        w: ["Wrong. Don't send the documents in another message. Put them in the main request message, together with the template.", null, "Wrong. For the first request, attach the zip to the main message. The thread is for follow-ups.", "Wrong. Not by email. Attach the zip to the main request message."] }
    ];
    var msgs = function(arr){ return arr.map(function(x){ return '<div class="m sys">' + x + '</div>'; }).join(""); };
    function panel(title, body){ side.innerHTML = '<h4>' + title + '</h4>' + body + '<div class="acts"><button class="sbtn" id="pfin">Finish test</button></div>'; $("#pfin").onclick = finish; }
    function intro(){
      layer.style.display = "flex";
      layer.innerHTML = '<div class="box" style="width:560px"><div style="font-size:12px;letter-spacing:.5px;text-transform:uppercase;font-weight:700;color:#616061">Practice · not graded</div><h2 style="margin:4px 0 8px">Request to upload documents</h2>' +
        '<p style="font-size:15px;line-height:1.55;margin:0 0 10px">Your client sent all documents. Ask Sales Operations to upload them for BVP in Slack, the way you would really do it, including zipping the documents in Finder. Nothing tells you what to click. You are in team EXBT1.</p>' +
        '<p style="font-size:14px;line-height:1.55;margin:0 0 12px;color:#456">You get points for the channel, each part of the request, the zip, the ticket reaction, the Jira request, replying in the thread, and 7 short questions. Total: 100 points. Aim for 80 or more.</p>' +
        '<div style="background:#f4f8f8;border:1px solid #dde6e6;border-radius:10px;padding:10px 12px;margin:0 0 14px;font-size:13px;line-height:1.5;color:#345"><b>Honor code.</b> I will do this practice on my own. I will not ask anyone for help, and I will not share the situation or the answers.</div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center"><span><a href="../dashboard.html" style="font-size:13px;color:#1c6a66">Back to Day 7</a> · <a href="slack-upload-demo.html" style="font-size:13px;color:#1c6a66">Watch the demo first</a></span><button class="gbtn dark" id="pgo">Start</button></div></div>';
      $("#pgo").onclick = function(){ layer.style.display = "none"; P.t0 = Date.now(); P.phase = "send"; panel("Your situation", msgs(["Your client <b>" + L.name + "</b> just sent you all the onboarding documents. They are in your Downloads folder.", DET, "Ask Sales Operations to upload them for BVP in Slack."])); };
    }
    var showLoad = function(t){ $("#ldt").textContent = t; $("#ld").style.display = "flex"; }, hideLoad = function(){ $("#ld").style.display = "none"; };
    on("sent", function(){ panel("Your situation", msgs(["Request sent. Is it official yet? Do what is needed so Jira picks it up."])); });
    on("jira-created", function(){
      P.jira = true; panel("Your situation", msgs(["Jira created the request. Now wait for Sales Ops. Their status shows as reactions and replies."]));
      showLoad("Sales Ops is reviewing your request...");
      setTimeout(function(){ so("👀"); }, 2500);
      setTimeout(function(){ hideLoad(); so("⏳", "Hello! Here's the status of your docs!<br><b>uploaded</b><br>&bull; " + L.docs.slice(0, 3).join("<br>&bull; ") + "<br><b>pending</b><br>&bull; ID<br>Thank you!"); P.phase = "reply"; showBubble(); panel("Your situation", msgs(["Sales Ops needs more documents. Your client just sent you their ID (ID.png).", "Send it to Sales Ops. Do it the right way."])); }, 5000);
    });
    on("reply", function(){
      if (P.phase !== "reply") return;
      P.reply = !!flags.replyFile; P.phase = "wait2"; panel("Your situation", msgs(["Sent. Wait for Sales Ops again."]));
      showLoad("Sales Ops is reviewing your documents...");
      setTimeout(function(){ so("👀"); }, 2500);
      setTimeout(function(){ hideLoad(); so("✅", "All ok now! Sent for review."); quiz(0); }, 5000);
    });
    function quiz(n, fb){
      if (n >= QS.length) { finish(); return; }
      var q = QS[n]; P.phase = "quiz"; P.tries = P.tries || [];
      side.innerHTML = '<h4>Question ' + (n + 1) + ' of ' + QS.length + '</h4><div class="m sys">' + esc(q.q) + '</div>' + (fb ? '<div class="qwrong"><span class="bx">\u2715</span><span class="tx">' + esc(fb) + '</span></div>' : "") + q.c.map(function(c, k){ return '<div class="m" data-k="' + k + '" style="cursor:pointer;border:1px solid #ddd;background:#fff">' + esc(c) + '</div>'; }).join("") + '<div class="acts"><button class="sbtn" id="pfin">Finish test</button></div>';
      $("#pfin").onclick = finish;
      side.querySelectorAll("[data-k]").forEach(function(d){ d.onclick = function(){
        var k = +d.dataset.k;
        if (k === q.a) { P.answers[n] = q.a; side.querySelectorAll("[data-k]").forEach(function(x){ x.onclick = null; }); side.insertAdjacentHTML("afterbegin", '<div class="qok">\u2713 Correct!</div>'); setTimeout(function(){ quiz(n + 1); }, 900); }
        else { P.tries[n] = (P.tries[n] || 0) + 1; quiz(n, q.w[k] || "Wrong. Try again."); }
      }; });
    }
    function finish(){
      var items = [], d = sent ? parse(sent) : {}, tot = 0;
      var add = function(l, max, got, exp){ got = Math.max(0, got); items.push({ l: l, w: max, got: got, ok: got === max, exp: exp }); tot += got; };
      var yes = function(ok, w){ return ok ? w : 0; };
      add("Sent the request in your own team channel (#" + T2 + ")", 8, sent ? 8 - 4 * counts.wrongCh : 0, "#" + T2);
      add("First line: Hi @sos requesting ...", 4, yes(!!sent && /requesting/i.test(sent) && sent.indexOf("@sos") >= 0, 4), "Hi @sos requesting your assistance ...");
      add("Lead Name", 4, yes(!!sent && norm(sent).indexOf(norm(L.name)) >= 0, 4), L.name);
      add("Lead ID", 4, yes(!!sent && sent.indexOf(L.id) >= 0, 4), L.id);
      add("Request: BVP, " + L.bvp, 4, yes(!!sent && new RegExp(L.bvp, "i").test(d.req) && !/partial/i.test(L.bvp === "complete" ? d.req : ""), 4), "BVP, " + L.bvp);
      add("B2B/B2C: " + L.type, 4, yes(!!sent && new RegExp(L.type, "i").test(d.type) && (L.type === "B2C" ? !/b2b/i.test(d.type) : !/b2c/i.test(d.type)), 4), L.type);
      add("FC Account email address", 4, yes(!!sent && sent.toLowerCase().indexOf(L.email.toLowerCase()) >= 0, 4), L.email);
      add("FC Account mobile number", 4, yes(!!sent && digits(sent).indexOf(digits(L.mobile)) >= 0, 4), L.mobile);
      add("Year of registration", 4, yes(!!sent && sent.indexOf(L.year) >= 0, 4), L.year);
      add("Selected the documents and made a folder with them", 6, yes(!!flags.foldered, 6), "New Folder with Selection");
      add("Named the folder: " + L.name + " - Docs for Upload", 6, yes(!!F.folder && NAME_OK(F.folder), 6), L.name + " - Docs for Upload");
      add("Compressed the folder to a zip", 6, yes(!!F.zip, 6), "Compress");
      add("Attached the zip to the request", 8, yes(!!flags.sentFileName && /\.zip$/i.test(flags.sentFileName), 8), "the zip file");
      add("Yellow ticket reaction (searched in the emoji picker)", 8, flags.ticket ? 8 - 2 * counts.wrongEmo : 0, "the yellow ticket");
      add("Raise a request: BVP Upload, then Submit", 6, P.jira ? 6 - 2 * (counts.wrongType || 0) : 0, "BVP Upload, then Submit");
      add("Sent the ID in the thread with the file attached (not a new message)", 6, P.reply ? 6 - 3 * counts.mainAfter : 0, "reply in the Jira thread with ID.png attached");
      QS.forEach(function(q, k){ add("Q" + (k + 1) + ": " + q.q + (P.tries && P.tries[k] ? " (wrong " + P.tries[k] + "x before the right answer)" : ""), 2, yes(P.answers[k] === q.a, 2), q.c[q.a]); });
      var pass = tot >= 80;
      layer.style.display = "flex";
      layer.innerHTML = '<div class="box"><div style="font-size:12px;letter-spacing:.5px;text-transform:uppercase;font-weight:700;color:#616061">Practice result · not graded</div><div class="big ' + (pass ? "ok" : "no") + '">' + tot + ' / 100</div><div>' + (pass ? "Passed. Well done!" : "Below 80. Review the demo and try again.") + '</div><table>' + items.map(function(x){ return '<tr><td>' + (x.ok ? "✓" : "✗") + ' ' + esc(x.l) + (x.ok ? "" : '<br><small style="color:#616061">Expected: ' + esc(x.exp) + '</small>') + '</td><td class="r">' + x.got + ' / ' + x.w + '</td></tr>'; }).join("") + '</table><div style="display:flex;justify-content:space-between;align-items:center"><a href="../dashboard.html" style="font-size:13px;color:#1c6a66">Back to Day 7</a><span><a class="gbtn" href="slack-upload-demo.html">Review the demo</a> <button class="gbtn dark" id="prt">Try again</button></span></div></div>';
      $("#prt").onclick = function(){ location.reload(); };
      try { if (window.LMS && LMS.user && LMS.user() && !(LMS.preview && LMS.preview())) LMS.complete("d7-practice-upload", { score: tot, max: 100, passed: pass }); } catch (e) {}
    }
    window.__practiceFinish = finish;
    intro();
  }

  /* ---------- guided demo ---------- */
  function DEMO_RUN(){
    var META = { taskId: "d7-demo-upload", nextHref: "../dashboard.html", nextLabel: "Back to Day 7" };
    var DONT = function(t, sm){ return '<div class="dontbox"><span class="bx">\u2715</span><span class="tx">' + t + (sm ? '<small>' + sm + '</small>' : '') + '</span></div>'; };
    var DO = function(t){ return '<div class="dobox"><span class="bx">\u2713</span><span class="tx">' + t + '</span></div>'; };
    var CHK = '<div class="dm"><b>Client details</b><br>Lead Name: ' + L.name + '<br>Lead ID: ' + L.id + '<br>Request: BVP, ' + L.bvp + ' documents<br>B2B/B2C: ' + L.type + '<br>FC email: ' + L.email + '<br>FC mobile: ' + L.mobile + '<br>Year of registration: ' + L.year + '<br>Documents: ' + L.docs.join(", ") + '</div>';
    var FIRST = "Hi @sos requesting your assistance to upload " + L.bvp + " documents for BVP, thank you";
    var FOLDER_NAME = L.name + " - Docs for Upload";
    function fill(){
      var lines = TPL_LINES.slice();
      lines[0] += L.name; lines[1] += L.id; lines[2] = "Request: upload " + L.bvp + " docs for BVP"; lines[3] += L.type; lines[4] += L.email; lines[5] += L.mobile; lines[6] += L.year;
      cin.value = (cin.value.trim() || FIRST) + "\n\n" + lines.join("\n"); cin.style.height = "220px"; $("#csend").disabled = false;
    }
    var FA = "#fin, #fmenu";
    var STEPS = [
      { say: "Hi, I'm {T}! In this demo you'll learn how to ask Sales Operations to upload a lead's onboarding documents in Slack. Click Next." },
      { say: "First, the rule: don't upload documents on your own. Riskops has different document policies, and uploading by yourself can cause a lot of back and forth.", list: ["In your first 3 months, send the documents you got from the client to Sales Operations and ask for help."], after: "Click Next." },
      { say: "Every team has its own Slack channel for client onboarding and document status: #acq-application-<your team>. For example, if you are in EXBT1, your channel is #acq-application-exbt1. You only have access to your own team channel. In this demo you are in EXBT1. Click Next." },
      { target: '#chs .ch[data-ch="' + CH + '"]', hint: "Click #acq-application-exbt1 in the sidebar.", say: "Open your team channel.", until: function(){ return cur === CH; }, auto: function(){ cur = CH; tab = "messages"; draw(); } },
      { html: CHK, say: "Here's the situation. You got the documents of " + L.name + " from your client, and you need Sales Ops to upload them to BVP. Keep these details in mind. They stay on the right while you work. Click Next." },
      { target: "#cin", allow: "#compose", html: CHK, hint: "Type: " + FIRST, say: "First, start your message. Click the message box and type the first line: " + FIRST + ". When you type @sos, a list shows. Choose Acqui - Sales OpS (6 members). That tags Sales Ops.",
        until: function(){ return /@sos\b/.test(cin.value) && /requesting/i.test(cin.value); }, msg: function(){ var v = cin.value; if (!v) return ""; if (!/@sos\b/.test(v)) return "Tag @sos and pick Acqui - Sales OpS from the list."; return /requesting/i.test(v) ? "" : "Keep typing the first line."; }, auto: function(){ cin.value = FIRST; $("#csend").disabled = false; } },
      { target: "#tabpins", html: CHK, hint: "Click Pins above the messages.", say: "Now the template. Every team channel has a pinned message with it. Open Pins.", until: function(){ return tab === "pins"; }, auto: function(){ tab = "pins"; draw(); ev("pins"); } },
      { target: "#tplblk", html: CHK, hint: "Click the template to select and copy it.", say: "This is Sophia Pesa's pinned message. Select the template lines and copy them (Cmd or Ctrl + C). Note the reminder at the bottom: don't forget to create a ticket!", until: function(){ return !!flags.copied; }, auto: function(){ var b = $("#tplblk"); if (b) b.click(); } },
      { target: "#tabmsgs", html: CHK, hint: "Click Messages.", say: "Go back to Messages. Your first line is still there.", until: function(){ return tab === "messages"; }, auto: function(){ tab = "messages"; draw(); } },
      { target: "#cin", allow: "#compose", html: CHK, hint: "Click the message box and paste: Cmd + V (Ctrl + V on Windows).", say: "Click the message box and paste the template under your first line.", until: function(){ return !!flags.pasted; }, auto: function(){ cin.value = (cin.value.trim() ? cin.value.replace(/\s+$/, "") + "\n\n" : "") + TPL; cin.style.height = "220px"; flags.pasted = true; $("#csend").disabled = false; } },
      { target: "#cin", allow: "#compose", html: CHK, hint: "Fill in every line.", say: "Fill in each line from the client details on the right: lead name, lead ID, request (BVP and " + L.bvp + "), B2B or B2C, the FC account email and mobile number, and the year of registration. Notes are optional. It doesn't have to be perfect, but the details must be there.",
        until: function(){ return !!cin.value && missing(cin.value).length === 0; }, msg: function(){ var t = cin.value; if (!t) return ""; var m = missing(t); return m.length ? "Still to fix: " + m.join(", ") : ""; }, auto: fill },
      { target: "#fbtn", html: CHK, hint: "Click the Finder icon in the Dock (bottom of the screen).", say: "Almost ready. The documents must be sent as one zip file. Let's make it in Finder. Open Finder: it is the smiley icon in the Dock, at the bottom of your screen.", until: function(){ return !!flags.finder; }, auto: function(){ $("#fbtn").click(); } },
      { target: "#finl", allow: FA, html: CHK, hint: "Click and drag across all " + L.docs.length + " documents to select them.", say: "Select all the documents of this client: click on the first one, then drag across the others. All " + L.docs.length + " files should be highlighted.", until: function(){ return !!flags.selected; }, auto: function(){ F.sel = L.docs.slice(); paintSel(); } },
      { target: "#finl", allow: FA, hint: "Right click (two-finger click, Control + click, or press and hold) on the selected files, then choose New Folder with Selection.", say: "Right click on the selected files, then choose New Folder with Selection. Any way works: the right button of a mouse, a two-finger click on the trackpad, Control + click, or press and hold on the files. You can also use the ⋯ button at the top right of Finder.", until: function(){ return !!flags.foldered; }, auto: function(){ menuPick("New Folder with Selection (" + L.docs.length + " Items)", "doc", true); } },
      { target: "#finl", allow: FA, hint: "Type the folder name and press Enter: " + FOLDER_NAME, say: "The new folder's name is ready to edit. Rename it: the company name, a dash, then Docs for Upload. Example: " + FOLDER_NAME + ". Press Enter.", until: function(){ return !!flags.named; }, msg: function(){ var i = $("#fren"); return i && i.value && !NAME_OK(i.value) ? "Use the company name and 'Docs for Upload'." : ""; }, auto: function(){ commitName(FOLDER_NAME); } },
      { target: "#finl", allow: FA, hint: "Open the menu on the folder (right click, two-finger click, Control + click), then choose Compress.", say: "Now compress it into a zip. Open the menu on the folder the same way (right click, two-finger click, Control + click, press and hold, or the ⋯ button) and choose Compress.", until: function(){ return !!flags.zipped; }, auto: function(){ menuPick("Compress “" + F.folder + "”", "folder", false); } },
      { target: "#finl", say: "A zip file with the same name appeared. This is what you'll send to Sales Ops. Click Next." },
      { target: "#compose", allow: FA + ", #compose, #plusmenu, #pick, #fclose", hint: "Drag the zip into the message box, or use + and Upload from your computer.", say: "Now attach the zip to your message. There are two ways:", list: ["Drag the zip file from Finder and drop it in the message box.", "Or close Finder, click + in the message box, choose Upload from your computer, select the zip and click Open."], until: function(){ return !!flags.attached; }, auto: function(){ pickSel = F.zip; $("#pick").style.display = "none"; attached = { name: F.zip, size: "1.6 MB" }; drawAtt(); closeFinder(); ev("attached"); } },
      { target: "#compose", allow: "#compose", html: DO("Send the template and the zip together, in the same message.") + DONT("Don't send the documents in another message.", "Everything goes in the main message."), say: "Check the preview in the message box: your template is filled in and the zip is attached. Always check this before sending. Click Next." },
      { target: "#csend", allow: "#compose", hint: "Press Enter or click Send.", say: "Everything is ready. Send it.", until: function(){ return !!flags.sent; }, auto: function(){ sendMain(); } },
      { target: "#req", good: true, say: "Your request is posted. Now the important part: it is not a ticket yet. Remember the reminder in the pinned message: don't forget to create a ticket. You do that with the yellow ticket emoji. Click Next.", onEnter: function(){ forceBar = true; draw(); } },
      { target: "#req .tbar [data-picker]", hint: "Click the smiley with the plus on your message (Add reaction).", say: "Hover over your message. The quick reactions are not what you need. Click the Add reaction button (the smiley with the plus, on your message, not the one in the message box) to see all emojis.", until: function(){ return !!flags["emoji-open"]; }, onEnter: function(){ forceBar = true; draw(); }, auto: function(){ var b = document.querySelector("#req .tbar [data-picker]"); if (b) b.click(); } },
      { target: "#emo", allow: "#emo", hint: "Type ticket in the search box and click the yellow ticket.", say: "Search for the ticket emoji: type 'ticket' and click the yellow ticket. Careful: there are similar emojis, and other emojis don't create a request.", until: function(){ return !!flags.ticket; }, auto: function(){ pickEmo("🎫"); } },
      { target: "[data-raise]", allow: "#msgs", hint: "Click Raise a request.", say: "Assist (the Jira bot) sends you a message that only you can see: 'for additional help, raise a request below.' Click Raise a request. This is the part many AMs miss: without it, no request is created.", until: function(){ return !!flags.raise; }, auto: function(){ raise(); } },
      { target: "#rsel", allow: "#raise", hint: "Click the box, then choose BVP Upload.", say: "What do you need help with? Click the box and choose BVP Upload. Be careful: the other options are for other requests.", until: function(){ return !!flags["req-type"]; }, auto: function(){ ev("req-type"); showRaise(2); } },
      { target: "#rsubmit", allow: "#raise", hint: "Check the Reporter is you, then click Submit.", say: "Create a work item. Check the Reporter: it must be you. The Summary is your first line. Then click Submit. If you skip Submit, no request is created and Sales Ops will not see it.", until: function(){ return !!flags["jira-created"]; }, auto: function(){ var b = $("#rsubmit"); if (b) b.click(); } },
      { target: "#thb .jira", say: "Jira created a thread for your request, with a ticket number (ACQBVP). The status is Open and the assignee is Sales Operations. From here, just wait for Sales Ops to respond. Click Next." },
      { target: '#thb [data-e="👀"]', say: "Sales Ops reacts with the eyes emoji 👀. It means Sales Ops is reviewing your request. See the status on the Jira message change to Review. Click Next.", onEnter: function(){ so("👀"); } },
      { target: '#thb [data-e="⏳"]', say: "Next: the hourglass ⏳. It means Sales Ops is waiting for you (the AM) to send the pending documents. The status changed to Waiting for AM. Click Next.", onEnter: function(){ so("⏳", "Hello! Here's the status of your docs!<br><b>uploaded</b><br>&bull; AFS<br>&bull; BS<br>&bull; AOI<br>&bull; SEC cor<br><b>pending</b><br>&bull; ID<br>&bull; GIS<br>&bull; Sec cert<br>Thank you!"); } },
      { target: "#rep1", say: "Sales Ops usually replies in the thread with what is uploaded and what is still pending. Read it. Click Next.", onEnter: function(){ $("#thb").scrollTop = 1e6; hidePill(); } },
      { target: "#cbub", say: "Your client just sent their ID! (See the message at the top.) Click Next.", onEnter: function(){ showBubble(); } },
      { target: "#thr", allow: "#thr, #pick", hint: "Type: Hello! Here is the ID. Attach ID.png with +, then press Enter.", say: "The client sent only the ID for now, so just send it as a reply. Don't make a new message in the channel. Reply in this same thread.", list: ["Once you have a document, send it right away. Risk reviews per document, so you don't have to wait for the complete set.", "Type: Hello! Here is the ID.", "Click + in the reply box and add ID.png as an attachment, then send."],
        until: function(){ return !!flags.reply && !!flags.replyFile; }, msg: function(){ if (flags.reply) return ""; var t = tin.value.trim(); if (!tAtt) return "Attach ID.png: click + in the reply box."; return t ? "" : "Add the message: Hello! Here is the ID."; }, auto: function(){ tin.value = "Hello! Here is the ID."; tAtt = { name: "ID.png", size: "310 KB" }; $("#tsend").onclick(); } },
      { target: "#rep3", say: "Sales Ops replies again, and tells you what is still pending. Click Next.", onEnter: function(){ so(null, "Thank you! Received the ID. Still pending: GIS, Sec cert."); $("#thb").scrollTop = 1e6; hidePill(); } },
      { target: "#thb", html: DONT("Don't create a new request for the next uploads of the same lead.", "Just reply in this same thread.") + DONT("Don't add another \ud83c\udfab ticket emoji to your reply in the thread.", "Only the first message gets the ticket.") + DONT("Don't send the documents in a new message in the channel.", "Reply in the thread."), say: "Important reminders for every follow-up document you send after the first request. Read them well. Click Next." },
      { target: '#thb [data-e="👀"]', say: "To keep it short, imagine you sent the remaining documents as a zip, in the same thread. Sales Ops reacts with the eyes again 👀: they are reviewing your new documents. Click Next.", onEnter: function(){ me("Hello! Here are the remaining docs.", "remaining docs.zip"); so("👀"); } },
      { target: '#thb [data-e="✅"]', say: "Last: the check mark ✅ means done. Sales Ops replies that all is ok and the documents were sent for review. The status is Done. Click Next.", onEnter: function(){ so("✅", "All ok now! Sent for review."); } },
      { target: "#rep5", say: "That's the reply from Sales Ops. Any document revision later goes in this same thread. Click Next.", onEnter: function(){ $("#thb").scrollTop = 1e6; hidePill(); } },
      { end: true, say: "Let's recap.", list: ["Don't upload on your own. In your first 3 months, ask Sales Ops.", "Go to your own team channel: #acq-application-<team>.", "Type the first line and tag @sos (Acqui - Sales OpS). Then open Pins, copy Sophia Pesa's template, paste it and fill in every line.", "In Finder: select the documents, New Folder with Selection, rename it (Company - Docs for Upload), then Compress to a zip.", "Attach the zip: drag it from Finder into the message box, or use + and Upload from your computer. Check the preview, then send.", "Add the yellow ticket emoji (search 'ticket'). Then click Raise a request, choose BVP Upload, check the Reporter and click Submit.", "Use the Jira thread for everything after that. Send each document as soon as you have it. Don't wait for the complete set.", "Don't create a new request for later uploads of the same lead, don't add another ticket emoji to a reply, and don't send documents in a separate message. Documents go in the main message (first upload) or in the thread (follow-ups).", "Status reactions from Sales Ops: 👀 reviewing, ⏳ waiting for you, 👀 reviewing again, ✅ done."] }
    ];
    document.body.classList.add("has-g");
    var g = document.createElement("div"); g.id = "g"; document.body.appendChild(g);
    var i = 0, poll = null, lit = [];
    function clearHl(){ lit.forEach(function(e){ e.classList.remove("hl", "lift"); }); lit = []; }
    function show(n){
      i = n; var s = STEPS[i]; clearInterval(poll); clearHl(); if (flags.attached && $("#fin").style.display === "block") closeFinder();
      if (s.onEnter) { try { s.onEnter(); } catch (e) { console.error(e); } }
      var tries = 0;
      (function apply(){
        var t = s.target ? $(s.target) : null;
        if (s.target && !t && tries++ < 15) return setTimeout(apply, 80);
        if (t) { t.classList.add("hl"); lit.push(t); if (t.scrollIntoView) t.scrollIntoView({ block: "nearest" }); }
        if (s.allow) document.querySelectorAll(s.allow).forEach(function(e){ e.classList.add("lift"); lit.push(e); });
        drawG(s);
      })();
    }
    function drawG(s){
      var my = i, inter = !!s.until, last = !!s.end, say = s.say.replace(/\{T\}/g, "Reyster");
      var nav = '<small>' + (i + 1) + ' / ' + STEPS.length + '</small><span>';
      if (inter) nav += '<button class="btn" id="gs">Skip this step</button>';
      else if (last) nav += '<button class="btn" id="gr">Restart</button><a class="btn dark" href="' + META.nextHref + '">' + META.nextLabel + '</a>';
      else nav += '<button class="btn dark" id="gn">Next</button>';
      nav += '</span>';
      g.className = "br"; g.style.display = "flex";
      var list = s.list ? '<ul>' + s.list.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>' + (s.after ? '<div class="txt">' + esc(s.after) + '</div>' : "") : "";
      g.innerHTML = (s.good ? '<div class="good">✓ Good job!</div>' : "") + '<div class="who"><i>R</i><div><b>Reyster</b><small>Your trainer</small></div></div><div class="txt">' + esc(say) + '</div>' + list + (s.html || "") + (inter ? '<div class="try">Your turn: ' + esc(s.hint) + '</div><div id="gm" style="color:#b3243a;font-weight:600;font-size:14px;margin:-4px 0 10px"></div>' : "") + '<div class="nav">' + nav + '</div>';
      var q = function(x){ return document.getElementById(x); };
      if (q("gn")) q("gn").onclick = function(){ if (my === i) show(i + 1); };
      if (q("gr")) q("gr").onclick = function(){ location.reload(); };
      if (q("gs")) q("gs").onclick = function(){ if (my !== i) return; if (s.auto) s.auto(); setTimeout(function(){ if (my === i) { clearInterval(poll); show(i + 1); } }, 200); };
      if (inter) poll = setInterval(function(){ try { if (my !== i) return; if (s.msg) { var m = q("gm"); if (m) m.textContent = s.msg(); } if (s.until()) { clearInterval(poll); setTimeout(function(){ if (my === i) show(i + 1); }, 700); } } catch (e) {} }, 250);
      if (last) { try { if (window.LMS && LMS.user && LMS.user() && !(LMS.preview && LMS.preview())) LMS.complete(META.taskId); } catch (e) {} }
    }
    document.addEventListener("click", function(e){
      var s = STEPS[i]; if (!s) return;
      if (e.target.closest("#g") || e.target.closest("#fclose")) return;
      if (s.target) { var t = $(s.target); if (t && t.contains(e.target)) return; }
      if (s.allow && e.target.closest(s.allow)) return;
      if (!s.until && !s.target) { /* narration only */ }
      e.stopPropagation(); e.preventDefault(); g.classList.remove("shake"); void g.offsetWidth; g.classList.add("shake");
    }, true);
    show(0);
  }

  draw();
  if (PRACTICE) PRACTICE_RUN(); else DEMO_RUN();
})();
