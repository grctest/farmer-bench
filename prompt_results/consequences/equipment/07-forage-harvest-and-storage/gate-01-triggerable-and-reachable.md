# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `manage_forage` (`mow_forage`, `rake_forage`, `bale_forage`, test, budget), forage work orders via `registry-work-order-forage.ts#forageToolEntries`, `start_work_order` for roll/mulch/terminate, `buy_machine`, `configure_machine`, `calibrate_equipment`, `repair_machine` |
| Registration/availability predicate | machinery/field_work domains; `machineCapabilityVerdict` for `mow_forage`/`rake_forage`/`bale_forage`/`roll`/`mulch`/`terminate_cover` with crop scope and hp |
| Handler | `tools/registry-work-order-forage.ts#forageToolEntries`; `tools/registry/intercropping.ts#intercroppingToolEntries` |
| Engine mutation | `forage.ts#applyForageWorkOrderCompletion`, `#baleForage`; `crop-operations.ts#applyFieldOperationCompletion` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `forage.ts#advanceForageNight` |
| Persisted state | windrows, forage lots, tests, storage occupancy, bale moisture/quality, cover state |
| Observation/alert | `forageAlerts`, cut-window, moisture, combustion, feed-cover alerts |
| Recovery action | re-cut/rake/bale, dry, move storage, test, supplement, repair, custom hire |
| Buyer/disposal gate | `forageLotSaleBlockReason` on sale paths |
| Ledger/NAV settlement | bale/test/repair postings; herd feed cost |
| Exact source symbol | `forage.ts#applyForageWorkOrderCompletion` |
| Evidence class | source-verified |

**Verdict: PASS for reachability.** All four implements are non-opening, so each needs a purchase and a tractor first.
