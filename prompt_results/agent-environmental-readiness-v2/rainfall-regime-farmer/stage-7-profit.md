# Stage 7 — Profit

**Verdict: NOT DEMONSTRATED for this lens.**

- Published reproducibility evidence (`docs/reference/scripted-year-baseline.json`, read directly) shows the deterministic `scripted_farm_year` driver on seed 1: `profitCents: -20105289`, `profitable: false`; seeds 2 and 3 are also negative. Root `README.md:3-5` states plainly that the scripted driver is a regression driver, not a playability or AI-evaluation proof. **This is source-verified from the committed artifact; this audit did not run a season.**
- No rainfall-regime counterfactual exists: there is no driver/tool that compares "read the regime and adapt" against "ignore it" under a fixed seed. The env lens registry (seed profiles) has no dedicated rainfall-regime scenario for this audit to point at.
- **Economic reachability of the edge is indirect but real:** rain changes fieldwork windows (`agronomy.ts:955-970`), ET-deficit yield (`yield.ts#etDeficitYieldFactor`), erosion and runoff debits (`agronomy.ts:1006-1031`). A profitable seed has not been published for a regime-aware strategy, so the agent cannot confirm the calibrated rainfall structure pays.

**Fix:** add a deterministic regime-aware counterfactual driver and publish a fixed-seed season where regime reading changes profit, with the anchor-gap readout corrected first (stage 3).

Design intent: `lat.md/design-decisions.md#Evidence over claims`; `lat.md/weather.md#Seed and rate authority`.
