/* Assembles window.LMS_DAYS from the per-day files. Loaded last by modules.js. Don't edit day content here.
   LMS_buildDays(batch) = the days as that batch sees them (byBatch in a day file + LMS_DAY_SHIFT in modules.js).
   LMS_DAYS = the signed-in person's own view; the dashboard's batch picker and the Grades page call LMS_buildDays for other batches. */
window.LMS_DAY_BATCH = (function(){ try { const u = window.LMS && LMS.user && LMS.user(), b = u ? LMS.batchOf(u.email) : ""; return LMS.viewOf ? LMS.viewOf(b) : (((LMS.config || {}).viewAs || {})[b] || b); } catch (e) { return ""; } })();   // the signed-in person's batch (viewAs applied)
window.LMS_buildDays = function(B){
  B = B || "";
  const own = d0 => { const x = window.LMS_DAY_DEFS[d0] || {}; return { ...x, ...((x.byBatch || {})[B] || {}) }; };   // byBatch: { "<batch>": { ...fields } } = that batch sees these fields instead
  return Array.from({ length: Math.max(10, ...Object.keys(window.LMS_DAY_DEFS).map(Number)) }, (_, i) => {   // days 11+ exist only for batches whose plan (LMS_PLANS in modules.js) lists them
    const day = i + 1;
    let sh = ((window.LMS_DAY_SHIFT || {})[B] || {})[day];   // LMS_DAY_SHIFT (modules.js): this batch sees another day's content here
    if (typeof sh === "number") sh = { from: sh };
    const { from, hold, ...extra } = sh || {}, base = from ? own(from) : extra.title ? {} : own(day);   // a shift entry with its own title replaces the day completely
    const d = { day, week: day <= 5 ? 1 : 2, title: "", brief: "", tasks: [], materials: [], ...base, ...extra };
    if (hold) d.hold = { ...(d.hold || {}), [B]: hold };
    d.exams = d.exams || (d.exam ? [d.exam] : []);   // a day file may set exam:{...} or exams:[{...}, ...]
    d.exam = d.exams[0];
    return d;
  });
};
window.LMS_DAYS = window.LMS_buildDays(window.LMS_DAY_BATCH);
