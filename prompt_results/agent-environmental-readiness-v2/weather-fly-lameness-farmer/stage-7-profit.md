# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward shearing/hygiene and punish fly/lameness?

**Status:** source-derived prediction only; **no runtime probe was executed**, no provider invoked. `README.md` warns the scripted driver is a regression tool, not an AI evaluation.

**Source-verified profit levers:**
- Reward: `shearReliefActive` halves heat-intake loss (`livestock-husbandry.ts:230-239`) and cuts sheep strike 0.4→0.15 with zero mortality (`:814-816`); `dip_footbath` clears the 0.25 wet-month penalty for 21 days (`animal-care.ts:1627-1655`); `checkBarnHygiene` reduces disease introduction (`predation.ts:718`); `shearingYield` sells 8 lb/ewe (`livestock-husbandry.ts:1591`).
- Punish: unmanaged sheep fly season adds `0.4` health/day + `0.001` mortality (`livestock-husbandry.ts:814-816`) and wet months add `0.25` health/day (`:831`) when a programme exists; health loss flows into `finalizeHerdTick` (`livestock-tick.ts:355-362`) and mortality into `settleMortality` (`:1195-1215`), then into live weight, product units and cull value.
- Caveat: for a herd with no programme, non-sheep species take none of these penalties (F2), so a "do nothing" beef herd can outscore a "partially managed" one (F1).

**Verdict:** Consequences are real where the gates engage, but the gate asymmetry means the year does not reliably reward active husbandry across species. No paired counterfactual for fly/lameness is published in `lat.md/environmental-systems.md#Environmental readiness integration`.

**Fix:** apply F1/F2 first, then add a `managed_husbandry` vs `unmanaged_husbandry` fixed-seed lens to prove NAV divergence.
