# Gate 01 — Triggerable and reachable

Public forage, maintenance, and Night paths reach every timing, rain, moisture, scope, termination, breakdown, and safety case for all four implements.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_forage` with mow/rake/bale verbs; configure/calibrate/lay-up verbs | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries` |
| Registration/availability predicate | Scope and attachment checks refuse wrong crop and unconfigured binds | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/engine/machinery.ts#headerCoversCrop` |
| Handler | Forage completion handler settles lots, pricing, and blocks | `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion` |
| Engine mutation | Cut-window, bale-quality, and rain-grade math applied at completion | `src/farmbench/engine/forage.ts#forageCutWindow`, `src/farmbench/engine/forage.ts#forageBaleQualityFactor`, `src/farmbench/engine/harvest.ts#forageGradeAfterRain` |
| Scheduler/Night caller | Night withers, heats, and rots lots; machinery system burns fuel and wears | `src/farmbench/engine/forage.ts#advanceForageNight`, `src/farmbench/engine/machinery-system.ts#createMachinerySystem` |
| Persisted state | Implement condition/hours, order, field, lot moisture/grade, storage kind | `src/farmbench/engine/forage.ts#FORAGE_CROPS`, `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` |
| Observation/alert | Cut, moisture, combustion, storage, feed-cover, and service alerts | `src/farmbench/engine/forage.ts#forageAlerts` |
| Recovery action | Re-cut, re-bale, storage move, test, supplement, repair, custom hire | `src/farmbench/engine/forage.ts#testForageLot`, `src/farmbench/engine/machinery.ts#repairMachine` |
| Buyer/disposal gate | Blocked-lot notices and sale-block reasons at feed and sale | `src/farmbench/engine/forage.ts#forageBaleBlockedNotice`, `src/farmbench/engine/forage.ts#forageLotSaleBlockReason` |
| Ledger/NAV settlement | Ledger post; NAV and scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Fully functional

Evidence class: source-verified
