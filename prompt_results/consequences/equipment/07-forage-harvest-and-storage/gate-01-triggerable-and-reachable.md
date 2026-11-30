# Gate 1 — Triggerable and reachable

Public forage, maintenance and Night paths reach every timing, rain, moisture, scope, termination, breakdown and safety case for all four implements.

## Trace

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action/schema | Forage work-order + maintenance tools registered | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` / order state |
| Availability predicate | Scope, capacity, configure and operator gates before work | `src/farmbench/engine/machinery.ts#checkMachineConfigure` / implement state |
| Handler | Forage completion handler applies cut/rake/bale effects | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` / field+lot state |
| Engine mutation | Grade, rain loss, heating, combustion, rot, cover effects | `src/farmbench/engine/forage.ts#forageBaleQualityFactor` + `src/farmbench/engine/harvest.ts#forageGradeAfterRain` / lots |
| Scheduler/Night caller | Night advances heating/combustion/rot; fleet pass charges wear/fuel | `src/farmbench/engine/forage.ts#advanceForageNight` + `src/farmbench/engine/machinery-system.ts#createMachinerySystem` / night state |
| Persisted state | Implement condition, lot moisture/grade, storage occupancy, feed cover | `src/farmbench/engine/forage.ts#forageCoverDays` + `FORAGE_STORAGE_CAPACITY_KG` / storage+feed |
| Observation/alert | Window, moisture, combustion, storage, feed-cover, repair notices | `src/farmbench/engine/forage.ts#forageAlerts` / notices with enabling tool |
| Recovery action | Re-cut, move storage, test, supplement, repair, custom hire | `src/farmbench/engine/forage.ts#testForageLot` + `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` / recovery state |
| Buyer/disposal gate | Block reason + sale block + price factor at feed/sale gates | `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` + `src/farmbench/engine/harvest.ts#foragePriceFactor` / sale state |
| Ledger/NAV settlement | Test/fuel/repair/feed/cash post once; NAV reconciles | `src/farmbench/engine/ledger.ts#postLedgerEntry` + `src/farmbench/engine/scoring.ts#computeNav` / ledger+NAV |

Verdict: PASS.
Evidence class: source-verified (no runtime probe; no tests/lint/typecheck/lat-check run).
