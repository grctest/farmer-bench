# Findings and fixes — welfare-premium farmer (current-source re-run, 2026-11-29)

Re-derived by direct reads of current source at commit `b170effb`. Each prior gap was reopened against its current symbol; prior text is retained only as **historical** leads. No fix was applied and no regression executed. Material claims are **source-verified** or **committed-artifact**; runtime is **not re-probed**.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| WP-03 | Low | 6 | `PROCESSOR_WELFARE_MINIMUM = 50` is local to `livestock-health.ts` while the canonical floor is `WELFARE_MINIMUM_STANDARD` via `livestock-processing.ts`; both are 50 today but can drift. | `src/farmbench/engine/livestock-health.ts:289,313,344`; `engine/livestock-processing.ts:276`; `engine/livestock-welfare.ts:20` | source-verified | Import and use `WELFARE_MINIMUM_STANDARD` in the pickup outcome instead of duplicating the literal. | Pickup refusal tracks the canonical floor after a catalog change. | Pickup and delivery disagree on the floor. |
| WP-04 | Low | 5 | `processorPickupOutcome` receives the average `healthPct` of species herds, not `herdWelfare(...).score`, so pickup risk is a health proxy. | `src/farmbench/engine/livestock.ts:622-637`; `engine/livestock-health.ts#processorPickupOutcome:292` | source-verified | Pass `herdWelfare(state, herd).score` (with a documented no-herd default) into the pickup outcome. | A high-welfare, low-health herd is no longer refused on a welfare proxy. | Pickup risk still ignores the welfare band. |
| WP-05 | Low | 3 | Stale header comment claims stocking/grazing helpers have no tick/tool callers, contradicted by live callers. | `src/farmbench/engine/housing-grazing.ts:2-7`; callers `engine/livestock-tick.ts`, `engine/livestock-reserves.ts` | source-verified | Update the comment to reflect wired tick callers, retaining only genuine hay/silage caveats. | Comment matches the live call graph. | Auditors keep reading a live seam as dead. |

## Re-statused prior findings

- **WP-02 — RESOLVED (source-verified + committed-artifact).** The prior High "no real welfare-premium counterfactual; committed lens prices a corn premium and bypasses `welfareBand`/`farmMeetsWelfareStandard`" no longer reproduces in its lane sub-claim. `src/farmbench/validity/persona-lanes.ts:41,49` declares `v6-welfare-premium-farmer`; `runner/lifecycle-drivers-environmental.ts:1746` spreads it; `runner/scenario-library.ts:847-853` runs it; `lat.md/v6-remediation.md:19-23` documents it. Caveat (not a finding): the lane is `proxy:true`, injects a fixed-value `CF-PERSONA-LOT`, runs only `end_phase`, and is 90 days (`persona-lanes.ts:20,131,146`); it does not build welfare-differentiated herds or realize a premium.
- **WP-03/04/05 — STILL OPEN (source-verified).** Duplicated floor, health-proxy pickup and stale comment all re-read at `b170effb`.
- **WP-01 — CLOSED (re-verified).** Care feed is inventory-backed with balanced posting.

## Now-fixed / re-verified items

- **WP-01 (Critical) — FIXED (source-verified).** Care feed is inventory-backed and posts a balanced ledger entry (`engine/care.ts#creditCareReserves`; `tools/registry/animal-care.ts`); repeated `husbandry_task task=feed` without a real kg lot is rejected rather than minting NAV.
- **All-outlet sale gate — FIXED (source-verified).** `livestockSaleGate` (`engine/livestock-sale-gate.ts:290`) is applied across all outlets; caller price/grade/transport labels are echoed in `ignoredArgs` and cannot improve settlement.
- **Plant/settlement pricing — FIXED (source-verified).** Market outlets settle through `settledLotPriceCents`, so the welfare multiplier must be state-derived to affect cash.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 3 |
