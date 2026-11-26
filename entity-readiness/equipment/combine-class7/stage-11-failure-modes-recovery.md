# Stage 11 — Failure modes and recovery

**Stage verdict:** Partially functional. Most domain rejections are specific, non-destructive and name an enabling tool; grain-tank-full, 18% mismatch realization, accurate cold-start disclosure and combine-loss notices are the gaps. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Failure | Rejection code / source | Evidence class | Recovery path | Result |
|---|---|---|---|---|
| Breakdown during harvest | `MACHINE_OUT_OF_SERVICE` (`engine/scheduler/machine-capability.ts:74-92`, `tools/registry-work-order-activation.ts:113-128`); `pauseWorkOrder` reason `machine breakdown` (`machinery-system.ts:268-275`) | `source-verified` | `repair_machine`, `schedule_maintenance`, then `activate_work_order` | Pass |
| Empty / low tank | `FUEL_RESERVE_LOW` alert (`machinery.ts#lowFuelReserveObservation:889-905`), `dry` flag pauses active order as `machine refuel — tank dry` (`machinery-system.ts:276-288`), `TANK_FULL`/`TANK_CAPACITY`/`INSUFFICIENT_FUNDS` (`machinery-logistics.ts:251-257,343-357,359-367`) | `source-verified` | `refuel` | Pass in engine; observation panel stale (`CC7-010`) |
| Full grain tank | — | `source-verified` | advertised `unload_grain` | **Fail** — no state, gate, tool or code. `CC7-002` (High) |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` + `enablingTool: configure_machine` (`tools/registry-work-order-harvest.ts:128-139`, `machine-capability.ts:156-200`) | `source-verified` | `configure_machine` | Pass (fail-closed); 18% loss is disclosure-only (`CC7-009`) |
| Out-of-window settings | `COMBINE_SETUP_OUT_OF_BOUNDS` (`registry-work-order-harvest.ts:193-202`) for outside 0..30/400..1500/2..12; within bounds but outside `COMBINE_SETTING_WINDOWS` is accepted and priced by `combineLossFromSettings` | `source-verified` | re-book with settings | Pass; advertised windows not enforced (`CC7-001`) |
| Overdue calibration | `calibrationOverdue` true (`engine/calibration.ts:202-230`); 5% fuel uplift live (`machinery-system.ts:471-478`); `NOTICE-CALIBRATION-STATUS` present but graded-bushel effect dead | `source-verified` | `calibrate_equipment` | Partial (`CC7-001`) |
| Rock ingestion | `rockIngestionOutcome` 25,000¢ + 2 days (`harvest.ts:343-354`), `applyHarvestDowntime` `:357-374`, caller `crop-completion.ts:1003-1019` | `source-verified` | wait for `readyTick` / `repair_machine` | Pass |
| Muddy / frozen field | `FIELD_NOT_TRAFFICABLE` (`registry-work-order-harvest.ts:321-323`), `FROST_RISK` (`:255-267`) with `frostOverride`/`forecastMinC`, wear ×2.5/×1.6 | `source-verified` | `trafficOverride` / override | Pass |
| Cold-start refusal | engine `coldStartFailureRisk=0.25` and `FUEL_GELLING_RISK` notice (`machinery-system.ts:182-215,867-917`); status readout inverted (`tools/registry/machinery.ts:279-281`) | `source-verified` | `refuel` with `grade:'winter'` | Partial (`CC7-003`) |
| Missing parts | `PARTS_UNAVAILABLE` / `INSUFFICIENT_SKILL` (`machinery-repair.ts:119-157,108-114`) | `source-verified` | order parts / hire skilled worker | Pass |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool: release_lien` (`machinery.ts:526-539`, `machinery-auction.ts:158-173,348-363`) | `source-verified` | `release_lien` | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** all rejection paths are reached through the schemas established in stages 1–10; `activate_work_order`, `harvest_field`, `refuel`, `configure_machine`, `calibrate_equipment`, `repair_machine`, `schedule_maintenance`, `lay_up_machine`, `release_lien`, sale/auction tools. No `unload_grain` schema exists.
- **Registration / availability predicate:** uniqueness at `tools/registry.ts:432-441`; `hire_contractor` gated by `externalLaborAllowed` `:510-512`; enabling-tool integrity installed at `:444`; no shadow registrations found.
- **Handler:** each handler returns `{state: unchanged, code, data}` on rejection; the only non-pure mutation on refusal is `withCovenantMarker` for lien-blocked sale (`tools/registry/machinery.ts:532`).
- **Engine mutation:** accepted paths mutate as traced in stages 1–10; rejected harvest does not mint a lot because `applyCropWorkOrderCompletion` is only called after `maybeActivateCropWorkOrder` succeeds (`registry-work-order-harvest.ts:280-283`).
- **Scheduler / Night caller:** breakdown/fuel pauses and notices run in `createMachinerySystem.run` (`machinery-system.ts:262-309`); `completeReadyRepairs` at Night `:155`.
- **Persisted state + invariants:** unchanged state on rejection preserves `assertStateInvariants` (`engine/tick.ts:102-104`); no harness crash source-verified because handler exceptions are classified at `runner/dispatcher.ts:1390-1407`.
- **Observation / alert:** enabling tools surfaced in result `data` and in `engine/observe-alerts.ts#noticeEnablingTool`; `paused_operator` recovery alert documented in `lat.md/tools.md:24`.
- **Ledger / NAV settlement:** no posting on rejection; accepted recovery posts once as traced earlier.
- **Callers / rollback / duplicates / units:** duplicate registrations absent; all code strings are registered in `tools/tool-codes.ts`; rollback is by immutability (return original `state`). Source-only: rollback success not runtime-probed.

## Finding references

- `CC7-002` (High), `CC7-003` (High), `CC7-009` (Low), `CC7-010` (Low), `CC7-001` (High).
