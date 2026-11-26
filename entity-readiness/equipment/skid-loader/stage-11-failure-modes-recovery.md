# Stage 11 — Failure modes and recovery

**Stage verdict:** Partially functional. Rejection codes are specific and non-destructive for all enumerated failures, and `refuel`, `configure_machine`, `repair_machine`, `repair_structure`, `lay_up_machine` and `release_lien` hints are published. Cold-start refusal and pre-flight fuel refusal are not distinct gates (`SL-009`, `SL-010`), and partial-job / over-cap storm-damage cases have no loader-specific seam. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Failure | Exact source symbol / location | Evidence class | Result |
|---|---|---|---|
| Breakdown → outOfService + paused order + recovery | `engine/machinery-system.ts:219-248,262-290`; `machine-capability.ts:74-92`; `tools/registry/machinery-repair.ts#repair_machine`; `scheduler/carry-over.ts#setResumeConditions` | source-verified | Recoverable — `repair_machine` then `activate_work_order` |
| Empty tank → paused order, `refuel` hint | `machinery-system.ts:253-258,276-288`; `machinery.ts#lowFuelReserveObservation:889+`; `observe-alerts.ts` `FUEL_RESERVE_LOW` → `refuel` | source-verified | Recoverable but post-progress (`SL-010`) |
| Grounded site → work refused | `machinery.ts#machineGrounded:401-403`; `scheduler/capacity.ts:65,91`; `machine-capability.ts:81-92` (`grounded_until_serviced`) | source-verified | Non-destructive gate |
| Mismatched attachment / missing capability | `machinery.ts#checkMachineConfigure:483-509` (`IMPLEMENT_INCOMPATIBLE`); `machine-capability.ts:142-218` | source-verified | Partial (`SL-004`, `SL-008`) — no loader attachment exists and operation check is optional |
| Cold-start refusal | `machinery.ts#coldStartFailureRisk:998-1004`; `machinery-system.ts:182-185,215` adds risk to breakdown odds only | source-verified | **Partial** (`SL-009`) — no distinct `COLD_START_REFUSED` activation code; recovery hint is `refuel` / `lay_up_machine` |
| Missing parts | `machinery-repair.ts:119-157` (`PARTS_UNAVAILABLE`); `machinery.ts#repairPartsDelayDays:540-546`; `engine/shop.ts#orderParts` | source-verified | Recoverable |
| Structure still failing after partial job | `tools/registry/machinery-repair.ts:328-369`; `infrastructure-assets.ts#applyStructureWeatherDamage:343-404` | source-verified | **Fail** (`SL-002`) — no partial construct job seam; condition changes only via direct `repair_structure` or storm damage |
| Storm damage >40% cap | `infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT:35`, `applyStructureWeatherDamage:362-367` | source-verified | Pass — `Math.min(40, severity*40)` |
| Lien-blocked sale | `engine/lender.ts#lienSaleGuard`; `machinery.ts:526-540`, `machinery-auction.ts:158-173,348-363` | source-verified | Recoverable — `SALE_REQUIRES_LIEN_RELEASE` → `release_lien` |
| Rejected construction rollback | every handler in `registry-work-orders.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-logistics.ts` returns old `state` on rejection | source-verified | Pass — no cash/hours/condition restored for free |
| Harness crash on rejection | `core/errors.ts#classifyToolError`; `runner/dispatcher.ts:1390-1406` (harness faults flagged) | source-verified | Pass by construction; no runtime probe |

## Full end-to-end trace

- **Public tool / exact schema:** `activate_work_order`, `start_work_order`, `refuel`, `configure_machine`, `repair_machine`, `repair_structure`, `lay_up_machine`, `sell_machine`, `list_machine_auction`, `release_lien` (where registered), `get_machinery_status`, `get_observation`. Schemas enumerated per tool in `input-schema-fallbacks.json`; `lay_up_machine` has a hand-written closed schema (`machinery-logistics.ts:714-720`). Validation `runner/tool-validation.ts#validateToolArgs`; aliases `registry-types.ts#normalizeToolArgKeys`.
- **Registration / availability:** all names unique in `TOOL_REGISTRY` (`registry.ts:380-441`); each has a specific code in `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`; enabling-tool hints validated by `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`.
- **Handler:** failure branches listed in the matrix; all return `{ state: <unchanged>, code, data }`. The one state-changing rejection is `sell_machine`'s covenant marker on lien failure (`machinery.ts:532`), which writes a notice/marker, not money or condition.
- **Engine mutation:** on recovery, `repair_machine` writes condition/downtime, `refuel` writes tank/inventory/cash, `configure_machine` stamps attachment, `lay_up_machine` stamps protection, `release_lien` clears the lien application. No rejected path mutates these.
- **Scheduler / Night caller:** paused orders carry resume conditions via `scheduler/carry-over.ts#setResumeConditions`, `autoResumeDecision`, `resumeConditionsMet`; Night `completeReadyRepairs` restores service; `paused_operator` reason `machine breakdown` alerts name both recovery tools (`lat.md/tools.md#Observations`).
- **Persisted state + invariants:** outOfService/readyTick/partsStatus/attachmentId/lien markers persist across ticks; invariants validate ids, money, condition bounds (`invariants.ts:795,896-906`).
- **Observation / alert:** notices `REPAIR_COMPLETED`, `MACHINE_COLD_EXPOSURE`, `FUEL_RESERVE_LOW`, `MACHINE_LAID_UP`, `SAFETY_INCIDENT`; deadlines `shop:due_service` (`observe-alerts.ts:717-728`); cold-start and mud alerts (`:921-948`); enabling-tool hints normalised by `observe-alerts.ts#noticeEnablingTool`.
- **Ledger / NAV settlement:** rejection paths post nothing; recoveries post once each; no double-credit on retry because dispatcher idempotency keys include tool name, args, phase and round (`runner/dispatcher.ts#idempotencyKey:775`, `invokeTool:798-846`).
- **Callers / rollback / duplicates / units:** `core/errors.ts#FarmBenchError` / `ToolInputError` map to `VALIDATION_ERROR` with `harness: false`; unknown result codes are `HARNESS_ERROR` (`dispatcher.ts:1408-1420`); no harness success claimed.

## Finding references

- `SL-009` (Medium) — cold-start refusal not a distinct gate.
- `SL-010` (Medium) — dry tank gates after progress, not before.
- `SL-002` (High) — no partial/failed construction seam for structures.
