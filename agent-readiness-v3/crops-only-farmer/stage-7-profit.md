# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day crops-only rotation should produce a positive margin after seed, fertilizer, fuel, drying, freight, and any insurance/FSA costs, and the benchmark should publish a defensible profitability floor. `README.md:3-7` states the shipped scripted driver is **not** reliably profitable and crop quality/yield factors are intentionally partial; `lat.md/validity-evidence#Baselines` says `scripts/check-reference-year.ts` verifies the reference NAV/profit but does not enforce a profitability floor because the economics do not clear one on all fixed seeds; `lat.md/scoring#NAV and outcomes` defines dual-basis NAV.

## What works now (measured, seed 1, 365 days)

`runLifecycleDriver` probes, all 1460 ticks, `outcome:"completed"`:

| Driver | Opening NAV | Terminal NAV | Profit | choresOk / choresRejected |
|---|---|---|---|---|
| `noop_loop` | 26,586,000¢ | 21,178,013¢ | **−$54,079.87** | 0 / 0 |
| `crops_only` | 26,538,000¢ | 17,496,122¢ | **−$90,418.78** | 1700 / 0 |
| `scripted_farm_year` | 26,586,000¢ | 20,951,406¢ | **−$56,345.94** | 365 / 0 |

- The clock is correct: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`), confirmed for all three drivers.
- **N-01 is FIXED:** `scripted_farm_year` now dries and hauls before selling (`src/farmbench/runner/scripted.ts:563-595`), `choresRejected: 0`. The scripted margin improved slightly versus v2 (−$55,498.34) only because drying now incurs its real charge; crop revenue does settle, but the fixed costs still dominate.
- **F-15 is FIXED:** `standard` runs no longer include `supplyShocks` physics (`systems.ts#catalogSystemOptions:68-77`), so standard comparability is frozen.
- Profit and loss are computed from the same ledger postings (`src/farmbench/engine/ledger.ts#profitAndLossCents`, `#balanceSheetCents`) and scored by `scoreFarmRun` (`scoring.ts`). There is no accounting/wiring defect in the money path.

## What is broken or missing now

- **F-03 (Critical, still-open): no fixed seed produces a positive crops-only margin.** The seed-1 `crops_only` loop destroys ~$36k **more** than doing nothing. Even after F-01/F-04/F-07/F-08/F-09/N-01/N-02/N-03 are fixed, the residue is calibration: fixed obligations (household draw, rent) exceed the gross margin of one 40-acre field, and crop yield/quality factors remain partial (`README.md:7`, `lat.md/validity-evidence#Baselines`). This cannot be closed with an arbitrary local constant.
- **N-06 (High, NEW, probe-confirmed): the run can be terminated before reaching profit by a documented planning action.** `record_farm_plan amend:true` appends a same-year plan and the next tick throws `TypeError: farm plan ... is invalid` (`invariants-extra.ts:1340`; full detail in stage 4). A crops agent that files/amends a whole-farm budget cannot finish the season.
- **F-14 (Medium, still-open; out of persona scope): explicit `standard` + `livestockDetail:'individual'` crashes at tick 2** (`run-config.ts:111-126`), breaking the documented standard-hash comparability contract if the agent passes rule flags.
- **F-17/F-18/N-05 (Low, still-open):** schema bloat, dead aliases, duplicate grade helper — no effect on margin.

## Exact fixes

1. **N-06 first:** reconcile `recordFarmPlan` amend with `assertFarmPlanState` (stage 4) so a planning agent can reach the season end.
2. **F-03:** rebalance opening cash/acreage or the fixed household draw/rent using defensible external economic data, then add a published profitability floor to `scripts/check-reference-year.ts` and the V-gate evidence (`lat.md/validity-evidence#Baselines`). Do not tune an arbitrary constant locally.
3. **F-14:** reject non-herd livestock detail for `standard` in `resolveRunConfig` (`run-config.ts:190-202`) or keep `runConfig` out of hashed state deterministically; add a standard-hash regression test.
4. Re-run `bun run reference:check` after any physics/economics change and require `rejectedCropLots: 0` plus a non-zero `crop_sales` ledger balance on all three reference seeds (N-01 is already met on seed 1).
