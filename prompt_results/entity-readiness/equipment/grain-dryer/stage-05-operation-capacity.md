# Stage 5 — Operation and capacity

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: `planDryerBatch`, `dryerBatchHours` and `dryerBatchFuelGallons` exist and the `dryBatch` handler throttles a batch to `capacity × availableHours`, posts a fee, and merges overflow honestly. But `availableHours` is caller-controlled (schema-exposed), the fuel gallons are display-only, the controller uses unrelated math, and heat damage is applied only in the non-overflow branch and re-applies on a no-op re-dry.
- Economic result: arithmetic is source-checkable; profitability **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `planDryerBatch`/`dryerBatchHours`/`dryerBatchFuelGallons` agree with capacity and fuel | source-verified | `drying.ts:384-439,470-512`; `dryBatch` calls `planDryerBatch` `storage.ts:416-422` but `estimateDrying` uses the fixed 500 constant and 0.02 `drying.ts:100-107` | partial (two sources of truth — DRYER-001/003) |
| 500 bu/h ceiling throttles throughput | source-verified | `acceptedBu = min(qty, capacity × availableHours)` `drying.ts:496-499`; `PROVISIONAL_DRYER_AVAILABLE_HOURS=10` `storage.ts:52` | **fail**: caller can set `availableHours` arbitrarily (DRYER-002) |
| Controller automation runs the same math | source-verified | `autoGrainDrying` `automation-effects.ts:364-441` uses `AUTO_DRYER_PCT_PER_NIGHT=0.5`, `AUTO_DRYER_CENTS_PER_BU_POINT=1`, no shrink/grade/capacity | **fail** (DRYER-004) |
| Work-order binding for operator hours and fuel inventory | source-verified | `dryBatch` has no work-order creation, no fuel inventory consume, no operator-hour debit (`storage.ts:377-595`); controller uses no work order | **fail** (DRYER-003/005) |
| Idempotency of batch completion; interrupted batch rollback | source-verified | dispatcher content-addressed idempotency `runner/dispatcher.ts:774-820,838-867` dedups identical calls; no batch state machine exists to interrupt/rollback; lot mutation is atomic in one handler | partial |

## Full trace

- **Public tool/action + exact schema** — `manage_storage` `dry_batch`/`dry`, phase `M/A/E`, keys `lotId`, `targetMoisturePct`, `availableHours`, `dryingTempC`, `exposureHours`, `capacityBuPerHour`, `fuelLitresPerBu`, `rateCentsPerBu` (`tools/input-schema-fallbacks.json`). No separate `dryer_batch` tool [source-verified].
- **Registration / availability predicate** — single `manage_storage` entry (`storage.ts:1014-1043`), no availability predicate requiring a dryer (`tools/registry.ts:498-517`) [source-verified].
- **Handler** — `dryBatch` (`:377-595`): estimate profile `:392-405`, capacity plan `:408-422`, non-overflow branch `:423-507`, over-capacity branch `:508-594`, cash check `:450-459`/`:521-530` [source-verified].
- **Engine mutation** — lot quantity/moisture/grade/value replaced (`:475-486`, `:565-575`); `dryingFeePaidCents` accumulated on lot (`drying.ts:357-369`); ledger `storage`/`cash` fee once (`:460-474`, `:531-545`) [source-verified].
- **Scheduler / Night caller** — controller Night drying `engine/automation.ts:518-550` via `applyAutomationEffect` `automation-effects.ts:445-465`; manual batch is synchronous tool only [source-verified].
- **Persisted state + invariants** — lot fields in `state/storage-state.ts:21-49`; `assertStateInvariants` safe-integer quantity sweep `invariants.ts:892-902`; no dryer/batch record persisted [source-verified].
- **Observation / alert** — result data includes `acceptedBu`/`overflowBu`/`dryingHours`/`fuelGallons`/`ignoredArgs` (`storage.ts:488-505`, `:577-593`); `get_storage_status` gives pre-sale risk [source-verified].
- **Ledger / NAV settlement** — fee `storage` debit / `cash` credit per batch (`storage.ts:460-474`); controller `utilities`/`cash` (`automation-effects.ts:416-424`); lot value repriced at pre-dry unit price (`storage.ts:428-433`) [source-verified].
- **Exact source symbols** — `planDryerBatch` (`drying.ts:470-512`); `dryerBatchHours` (`:384-399`); `dryerBatchFuelGallons` (`:420-439`); `estimateDrying` (`:79-128`); `dryBatch` (`storage.ts:377-595`); `PROVISIONAL_DRYER_AVAILABLE_HOURS` (`:52`); `autoGrainDrying` (`automation-effects.ts:364-441`); `AUTO_DRYER_PCT_PER_NIGHT`/`AUTO_DRYER_CENTS_PER_BU_POINT` (`:305-308`); `idempotencyKey` (`dispatcher.ts:774-793`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | one dry_batch action with full schema [source-verified] |
| Reachable | Partially | reachable via wet lot; no asset/fuel prerequisite |
| Executed | Pass | real state + ledger mutation [source-verified] |
| Effective | Partially | shrink/cost real; capacity bypass and fuel display-only (DRYER-002/003) |
| Observable + recoverable | Partially | result data discloses accepted/overflow; no batch recovery path |
| Settled + durable | Partially | fee once; fuel never settles (DRYER-003) |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-002 (High), DRYER-003 (High), DRYER-004 (High), DRYER-006 (High). See `findings-and-fixes.md`.
