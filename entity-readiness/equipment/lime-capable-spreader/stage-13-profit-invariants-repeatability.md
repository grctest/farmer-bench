# Stage 13 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable (source-only). All evidence `source-verified` / `committed-artifact`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Fixed-seed 365-day reconciliation is possible in principle | `runner/scripted.ts#runScriptedFarmYears`, `#runScriptedFarmYear`; `season/manager.ts#SEASON_HORIZON_DAYS`; `core/calendar.ts#DAYS_PER_CROP_YEAR` 365 / `TICKS_PER_CROP_YEAR` 1460; `engine/facade.ts#createRun` publishes seed via `run-config.ts#publishWeatherSeed` | `source-verified` / `committed-artifact` | Repeatable | Not executed — no dispatcher run authorised |
| All cost seams exist and post to the ledger | purchase `machinery.ts:463-483`; kit `machinery-configure.ts:340-358`; lease `machinery.ts:741-779`; lime `crop-operations.ts:370-389`; fuel/wear `scheduler/index.ts:1212-1253`; service `machinery-system.ts:1196-1212`; repair `machinery-repair.ts:236-262`; lay-up `machinery-system.ts:1012-1029`; resale `machinery.ts:559-610` | `source-verified` | Settled | Pass at source level — each cost has one engine posting path |
| Reference profitability does not prove spreader profitability | `README.md:3-5`, `lat.md/validity-evidence.md`, `docs/reference/scripted-year-baseline.json` (seed 3 profitable +431,722¢; seeds 1–2 unprofitable); `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` | `committed-artifact` | Economic | Not verifiable for this entity — scripted driver does not exercise this spreader; seed 1 is unprofitable |
| State persists across tick and year boundary | `tick.ts#runTick` + `CANONICAL_SYSTEM_ORDER:26-43`; `facade.ts#snapshot` (identity cache); `persistence/snapshot-storage.ts#writeSnapshotImpl`; `assertStateInvariants` on tick and read; `scheduler/carry-over.ts` (MACHINE_HOLD_DAYS, AUTO_CANCEL_PAUSED_DAYS, autoResumeDecision) | `source-verified` | Durable | Pass at source level — condition, hours, service stamp, `field.lime`, inventory and schedules are all persisted fields |
| Second-season memory of condition/hours/staleness | `machine.condition`, `engineHours`, `lastServiceEngineHours`, `coldExposureCount`, `field.lime.appliedYearIndex`; `soil-grading.ts#limeStaleStatus` (`seasonsSinceApplication`); `scoring.ts#scoreFarmRun` opening vs terminal | `source-verified` | Repeatable | Partial — condition/hours/service persist; lime staleness threshold (547.5 d) cannot mature in one 365-day season (`LCS-012`) |
| Guard paths fail safely | stage 12 matrix | `source-verified` | Repeatable | Partial — seven listed gaps (`LCS-001/002/003/005/008/011/015`) |
| Invariants survive every failure and retry | `state/invariants.ts#assertStateInvariants` hub (ledger cash = finance.cashCents, unique ids, safe integers, operation/effectData coupling, lime rate finite), per-domain modules | `source-verified` | Durable | Pass at source level; no failure path executed |

## Full end-to-end trace

- **Public tool / action + exact schema:** full-season path is `buy_machine` (or `lease_machine`) → `configure_machine` (`lime_spreader_kit`) → `apply_lime` (with `machineId`/`operator` to activate, or `activate_work_order` later) → `refuel` → `schedule_maintenance`/`repair_machine` → `lay_up_machine` → `sell_machine` or `list_machine_auction`/`settle_machine_auction`/`relist_machine_auction`; reads `get_field_status`, `get_soil_report`, `recommend_lime`, `get_machinery_status`, `get_profit_levers`. All generated closed schemas except `lay_up_machine`.
- **Registration / availability predicate:** `TOOL_REGISTRY` (`tools/registry.ts:380-429`) assembled from `machineryToolEntries`, `fieldWorkToolEntries`, `schedulerToolEntries`; uniqueness `:432-441`; provider visibility `:519-522`; phase/state availability `:498-517`; `registry-types.ts#isToolAvailableInPhase`.
- **Handler / engine mutation:** handlers at the file:line cited in stages 1–12; mutations are `applyEffects`/`postLedgerEntry`, `applyMachineWear`, `applyLimeWorkOrder`, `applyFieldOperationCompletion`, `sellMachine`, auction listings.
- **Scheduler / Night caller:** `runTick` → scheduler → agronomy → livestock → … → machinery → labor → markets → finance → scoring → observation (`tick.ts:26-43`); Night machinery passes at `machinery-system.ts:301-314`; finance settlement `finance-system.ts#createFinanceSystem`.
- **Persisted state + invariants:** `FarmState` core/extended seams (`state/types.ts#FarmState`); `assertStateInvariants` hub; snapshot write/read (`snapshot-storage.ts`); `core/money.ts#assertNonNegativeInteger` on sale quantities.
- **Observation / alert:** `buildObservation` (opportunities, deadlines, notices, paused orders, `pendingInputs`), `observe-alerts.ts#noticeEnablingTool`; fixed-seed run lifecycle drivers `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`.
- **Ledger / NAV settlement:** double-entry `ledger.ts#postLedgerEntry`; `scoreFarmRun` / `computeNav` / `forcedLiquidationNav`; machinery NAV bucket `scoring.ts:461-462`; forced-liquidation haircut `:658`.
- **Exact source symbols / evidence class:** all `source-verified` except the published baseline, which is `committed-artifact`; no `runtime-probed` claim.
- **Callers / rollback / duplicates / units / horizon / tick persistence:** all named helpers have live callers (except the dead lease guard `LCS-009` and the standard 500 km seam `LCS-010`); idempotency key in `dispatcher.ts#invokeToolCore` combines `callId` with a content hash; `MAX_END_DAY_TRANSITIONS` bounds sleep; horizon guard at `dispatcher.ts:1195-` holds `end_phase` at the final absolute day. The seven-day lead crossing the year boundary is `source-verified` arithmetic (`dayOrdinal` `machinery.ts:367-376`), not a dispatcher success.

## Economic result (separate from technical support)

- Source-level cost and settlement paths all exist, but no fixed-seed 365-day season was executed, so no purchase+kit+lime+fuel+service+repair+lay-up+resale P&L is claimed.
- The published reference is a `committed-artifact`: seed 3 profitable, seeds 1–2 unprofitable; it is not an audit of this spreader. Seed 1 was chosen for arithmetic only and does not prove profitability.
- `LCS-006`/`LCS-007` can overstate the asset's NAV basis relative to realisable cash; `LCS-001`/`LCS-015` can overstate the agronomic benefit booked for a pass that did not use a lime-capable spreader or incorporation. Both bias an unmeasured P&L upward, reinforcing "not verifiable".

## Finding references

- `LCS-006`, `LCS-007`, `LCS-001`, `LCS-015` bear directly on any profitability claim.
- `LCS-012` and `LCS-010` limit what a "second season" can demonstrate about staleness and distance-based service.
