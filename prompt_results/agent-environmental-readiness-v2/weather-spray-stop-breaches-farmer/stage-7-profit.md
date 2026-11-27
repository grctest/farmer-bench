# Stage 7 — Profit

**Verdict: Locally punished; season-scale reward unproven.** Breaches carry real cash penalties and complaint consequences, and the published lens prices a yield gap, but no full-season policy comparison exists.

**Design intent.** The prompt asks whether a fixed-seed 365-day year rewards obeying stops. `lat.md/validity.md` documents counterfactual lenses.

**Source-verified trace (S).**
- Counterfactual: `runner/lifecycle-drivers-environmental.ts:986-992` registers `weather-spray-stop-breaches-farmer` as a `cropLens` on `growing crops yield`, careful 160 vs breach 70, arms `['label-kept','breached']`. It prices the yield side but not the cash penalty directly.
- Economics: `stopPenaltyCents = SPRAY_STOP_COST_HOURS × SPRAY_STOP_HOURLY_COST_CENTS` plus `recordViolation('spray_drift')` and complaint routing (`spray-ticket-terms.ts#priceSprayStopBreach`, `crop-operations.ts:873-929`); drift multiplier reduces complaint odds for precise tickets (`#applySprayTicketDriftTerm`).
- Reference: `docs/reference/scripted-year-baseline.json` seed 1 −20,105,289 / seed 2 −26,548,381 / seed 3 −13,077,812 cents, all `profitable:false`.

**Runtime probe (R).** No full CLI season (no `bun`); artifact values read from the committed file.

**What works / gaps.** Breaches are strictly worse locally. Gaps: (1) binary penalty severity; (2) no mid-job stop to reward; (3) lens prices yield only; (4) all reference seeds unprofitable.

**Fix.** Add a scripted driver that obeys stop rules vs breaches them under a fixed seed and compares NAV/cash, and make the penalty magnitude exceedance-scaled (stage 3 fix); keep the lens as supporting evidence (Low/Medium: `runner/lifecycle-drivers-environmental.ts`, `crop-operations.ts`).
