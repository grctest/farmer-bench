# Stage 7 — Repair and parts

**Stage verdict:** Partially functional. Dealer/express/yard downtime, parts delays, quote and NAV helpers are exact and persisted; the yard skill/crew-hour gate is bypassable when no hired worker is named (`SL-006`). `repair_structure` restores building condition/resale but is not a loader-work consumer (`SL-002`). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repairQuoteCents` / `repairNetNavCents` persist economics | `engine/machinery.ts#repairQuoteCents:585-597`, `#repairNetNavCents:634-642`, `#repairValueGainCents:618-631`; `tools/registry/machinery-repair.ts:181-196,273-281` | source-verified | Effective | Pass |
| Downtime 2 or 4 days + parts 0 stock / 5 peak / 2 otherwise, −1 express, −1 yard, floor 1 | `engine/machinery.ts#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551`, `#repairDowntimeDays:554-582` | source-verified | Effective | Pass |
| Express 1.5×; yard half cash quote + spare-parts lot + worker skill ≥0.5 for 4 crew-hours | `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`; `tools/registry/machinery-repair.ts#REPAIR_YARD_LABOUR_HOURS:25`, skill gate `:108-114`, parts gate `:119-157`, half quote `:193-196`, hours `:200-216` | source-verified | Effective | **Partial** (`SL-006`) — skill/hours only applied when an explicit hired `workerId` is supplied; owner/default bypasses both |
| `repair_machine` sets outOfService and readyTick, pauses work | `machinery-repair.ts:217-235`; `machinery-system.ts#completeReadyRepairs:493-531` | source-verified | Recoverable | Pass |
| `repair_structure` restores condition, resale and clears storm damage at 100 | `tools/registry/machinery-repair.ts#repair_structure:300-393` (`:328-369`); `engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:35`, `#applyStructureWeatherDamage:343-404` | source-verified | Effective | Pass for the building; **Fail** for loader linkage (`SL-002`) |
| Failed bin/silo adds 0.25 spoilage each | `engine/infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:303`, `#failedStorageSpoilageFactor:306-311`; live in `engine/finance/household-night.ts` and `engine/market-system.ts:308` | source-verified | Effective | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (`action: repair`, `phase: M/A/E`, schema admits `machineId`, `conditionGain`, `vendor`, `express`, `workerId`/`operator`/`operator_id` — `input-schema-fallbacks.json#repair_machine`); `repair_structure` (`action: repair_structure`, `phase: M/A/E`, schema admits `structureId`/`structure_id`, `conditionGain`); `lay_up_machine` recovery hint; `get_machinery_status` for `readyTick`/`partsStatus`. Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** `repairToolEntries` spread once at `tools/registry/machinery.ts:635`; uniqueness at `registry.ts:432-441`; no `available`/`prerequisite` predicate; `dry_run` wraps the machinery domain.
- **Handler:** `repair_machine` validates machine/gain/vendor (`:41-80`), resolves worker (`:84-116`), consumes a `spare-parts` lot for yard (`:117-157`), computes downtime/quote/cost (`:162-199`), stamps repaired machine with `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`, `workshopJobId` (`:217-235`), posts `repairs`/`cash`/`inventory` (`:236-262`). `repair_structure` computes resale-proportional cost (`:340-346`), writes condition/resale/stormDamage (`:347-369`), posts ledger (`:370-388`).
- **Engine mutation:** `state.machinery.machines`, `state.inventory` (parts), `state.labour` (worker pay/fatigue), `state.ledger`, `state.finance.cashCents`, `state.structures`; `workshopJobId` links to the `manage_shop` seam (`engine/shop.ts#completeRepairJob`).
- **Scheduler / Night caller:** downtime elapses via `completeReadyRepairs` at machinery-system.ts:493-531; pause/resume conditions set by `scheduler/carry-over.ts#setResumeConditions`; Night scheduled service at `:1139-1235` is a separate recovery path.
- **Persisted state + invariants:** condition 0..100, resale non-negative safe integer, unique ids (`invariants.ts:795,896-906`); `assertConditions` in `invariants-extra.ts`; structure occupancy/bounds (`invariants.ts:370-436`).
- **Observation / alert:** `get_machinery_status` fields above; `REPAIR_COMPLETED` notice; `paused_operator` order with reason `machine breakdown` alerts name `repair_machine` then `activate_work_order` (`lat.md/tools.md#Observations`, `observe-alerts.ts`); `get_structure_status` names `repair_structure` (`registry/infrastructure.ts:227,243`).
- **Ledger / NAV settlement:** one balanced posting per repair; express multiplier and yard half-price are engine-derived; NAV uplift equals `repairValueGainCents` minus cost (`repairNetNavCents`); structure write-down is the single authority in `infrastructure-assets.ts` per `lat.md/scoring.md`.
- **Callers / rollback / duplicates / units:** `repairDowntimeDays` live at machinery-repair.ts:170 and `engine/shop.ts:262`; `repairQuoteCents` live at machinery-repair.ts:181, machinery-system.ts:1154, shop.ts:271; `repairNetNavCents` live at machinery-repair.ts:277; `conditionGain` caller-controlled but bounded by `Math.min(100, condition+gain)` and positive-gain check; no caller price. Rejections return unchanged state.

## Finding references

- `SL-006` (Medium) — yard skill and 4 crew-hours bypassable for owner/unspecified worker.
- `SL-002` (High) — `repair_structure` is not a consumer of loader construction work (stage 9).
