# Stage 7 — Profit

**Verdict: locally punished; season-scale reward unproven.** Breaches carry real cash penalties and complaint consequences, and the published lens prices a yield gap, but no full-season policy comparison exists. **[source-verified] / [committed-artifact]**

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards obeying stops. `lat.md/validity.md` documents counterfactual lenses.

**Current source trace.**
- `runner/lifecycle-drivers-environmental.ts:986-992` registers `cropLens('weather-spray-stop-breaches-farmer','growing crops yield',160,70,['label-kept','breached'])` — yield only, not the cash penalty path. **[source-verified]**
- Economics: `stopPenaltyCents = SPRAY_STOP_COST_HOURS × SPRAY_STOP_HOURLY_COST_CENTS` plus `recordViolation('spray_drift')` and complaint routing; precise tickets reduce complaint odds via `#applySprayTicketDriftTerm`.
- `docs/reference/scripted-year-baseline.json`: seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`. **[committed-artifact]**

**Runtime probe.** No full CLI season (`bun` unavailable); artifact values read from the checked-in file.

**What works / gaps.** Breaches are strictly worse locally. Gaps: binary penalty severity; no mid-job stop to reward; lens prices yield only; all reference seeds unprofitable.

**Fix (Medium).** Add a scripted driver that obeys vs breaches stop rules under a fixed seed and compares NAV/cash; make penalty magnitude exceedance-scaled (stage 3); keep the lens as supporting evidence.
