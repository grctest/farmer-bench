# Gate 2 — Immediate and stateful

**Gate verdict: PASS for windrow/lot/inventory/ledger state; FAIL for fouling and spill state.**

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action | `manage_forage` (cut/rake/bale/test/sell/budget/status), `start_work_order`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `sell_forage` |
| Registration / availability | [[src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries]], [[src/farmbench/tools/registry/machinery.ts#machineryToolEntries]] |
| Handler | `manage_forage` handlers; [[src/farmbench/tools/registry-work-orders.ts]] |
| Engine mutation | [[src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion]] → `beginForageCut` / `baleForage`; [[src/farmbench/engine/forage.ts#advanceForageNight]] |
| Scheduler/Night caller | [[src/farmbench/engine/scheduler/index.ts#createSchedulerSystem]] completion; [[src/farmbench/engine/labor-system.ts#createLaborSystem]] calls `advanceForageNight` |
| Persisted state | `extendedSystems.forage.fields` (windrow moisture/quality/rain hits/status), `lots` (kg, value/kg, moisture, combustion risk, quality, unsaleable, depleted, tested RFV), `tests`, `budget`; hay/silage inventory lots; field `forageKgHa`, `pastureAcres`, `lastForageCut*`; machine condition/hours/calibration |
| Observation / alert | [[src/farmbench/engine/forage.ts#forageAlerts]]; bale-blocked notices; `FORAGE_COMBUSTION`; `FORAGE_FEED_COVER_SHORTFALL`; cover days |
| Recovery action | re-rake/re-bale, move storage, `testForageLot`, feed supplement, repair, custom hire, sell |
| Buyer / disposal gate | `sell_forage` (block, lien, hold, grade, RFV, spoilage); implement sale |
| Ledger / NAV | Storage cost at baling; test fee; combustion loss; emergency feed purchase; repair; lot value |
| Evidence class | source-verified |

## First persisted mutation

A `mow_forage` completion creates a `ForageFieldRecord` (curing windrow) and reduces standing forage. A bale completion mints a forage lot plus an inventory lot, posts the storage cost, and may stamp a combustion risk. Night curing changes moisture/quality and can mark the windrow ready.

## Failures

- No public action writes implement fouling or machine spill.
