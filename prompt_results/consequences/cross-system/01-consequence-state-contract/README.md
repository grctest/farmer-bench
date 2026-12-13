# Consequence audit 01 — consequence state contract

Audits whether a farm failure is carried as persisted, stamped, replay-stable state rather than a transient flag, notice or advisory projection, across the shared seams in `src/farmbench/engine/state/`, `persistence/`, `ledger.ts`, `scoring.ts` and the refusal/observation gates.

## Scope

The state contract is the set of fields a consequence must own: cause identity, severity, progression, spread, persistence, recovery, valuation/refusal, settlement, observability and integrity/replay. Individual enterprises are coupling paths only. Evidence is the current source tree plus the non-test `lat.md/` documentation named in the prompt ([[state-model]], [[state-seams]], [[invariants]], [[scoring]], [[persistence]], [[tool-catalog]], [[tool-plumbing]], [[tools]]), with `README.md` and `CHANGELOG.md` as committed artifacts.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeat seeds 2 and 3) |
| Ruleset | `standard` |
| Opening scenario | canonical `standard` opening ([[src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID]]) |
| Observability / detail | `full` / livestock detail `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for carry-over; `realism_v1` only where zone/grid seams matter |

## Evidence classes

- **source-verified** — read directly in current `src/farmbench` source for this audit; every finding below is this class.
- **committed-artifact** — asserted by non-test `lat.md/` documentation or the repo tree (e.g. file absence).
- **historical** — prior `prompt_results/` text only; used to suggest probe ids, never to establish current status.
- **runtime-probed** — none. Runtime was **not re-probed**: no fixed-seed public-dispatcher probe was authorized for this batch, so no call, hash or behavioural claim is runtime evidence.

## Overall verdict

**Partially functional** on technical support; **Fully functional** on settlement/valuation durability.

Every contract surface resolves to a real persisted field with a live writer and a live reader at settlement/observation: `HerdState` ([[src/farmbench/engine/state/herd-state.ts#HerdState]]), `FieldState` ([[src/farmbench/engine/state/field-state.ts#FieldState]]), `InventoryLotState` ([[src/farmbench/engine/state/storage-state.ts#InventoryLotState]]), `HealthEpisodeState` ([[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]]) and `NoticeState` ([[src/farmbench/engine/state/record-state.ts#NoticeState]]). The invariant hub ([[src/farmbench/engine/state/invariants.ts#assertStateInvariants]]) validates bounds, uniqueness and ledger/cash parity on every validated tick and persisted read, and snapshot digests bind persisted state to bytes ([[src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl]], [[src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow]]).

The verdict is held below "Fully functional" by two Medium gaps: a sale-gate path where a caller-supplied distance outranks persisted premises distance and where a non-avian herd with an unresolved distance escapes an active control-zone block (`livestock-sale-gate.ts`), and a bounded care-task ring that can forget a same-day claim (`care.ts`). Three Low findings cover ledger-scoped neglect, a future/partial care stamp, and four implementation-map documents named by the contract that are absent from this checkout.

## Technical-support result

- Cause identity is persisted on the affected record: `InventoryLotState.sourceHerdId`/`origin` ([[src/farmbench/engine/state/storage-state.ts#InventoryLotState]]), `HealthEpisodeState.herdId`/`materialLotId` ([[src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState]]), `HerdState.movements` ([[src/farmbench/engine/state/herd-state.ts#HerdState]]).
- Severity is numeric and bounded: `HerdState.healthPct` (0..100 checked by [[src/farmbench/engine/state/invariants-livestock.ts#assertLivestock]]), `FieldState.compaction`/`weedSeedbank`/`herbicideCarryover` ([[src/farmbench/engine/state/invariants.ts#assertFieldChemicalState]]), `InventoryLotState.qualityGrade`.
- Progression runs on elapsed-time clocks: `wetHoldingHours` advanced by [[src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks]], `missedMilkings` advanced in [[src/farmbench/engine/livestock-tick.ts#advanceHerdForTick]], `weedSeedbank`/`herbicideCarryover` by [[src/farmbench/engine/soil.ts#advanceWeedSeedbank]]/[[src/farmbench/engine/soil.ts#decayHerbicideCarryover]].
- Persistence uses absolute day/year ordinals and idempotency stamps (`NoticeState.yearIndex`, `FieldState.serviceCreditPostedYearIndex`, `InventoryLotState.heatDamageApplied`, `HealthEpisodeState.startedYearIndex`).
- Spread resolves through persisted ids (`HealthEpisodeState.herdId`, `InventoryLotState.origin.herdId`, `HerdState.movements`), read by [[src/farmbench/engine/observe-alerts.ts#herdDecisionProjection]].
- Refusal is state-derived: [[src/farmbench/engine/food-safety.ts#lotConsumptionBlock]], [[src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate]], [[src/farmbench/engine/drying.ts#effectiveGradeForLot]].
- Caller attestation is discarded and echoed: [[src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS]], [[src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs]].
- Gaps: F1 (sale-gate distance authority), F2 (care-ring exactly-once), F3 (neglect ledger scope), F4 (future/partial care stamp), F5 (missing map docs).

## Economic result

- Settlement is single-authority and once-keyed: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] rejects a closed period, requires balanced entries and honours `onceKey`; [[src/farmbench/engine/scoring.ts#computeNav]] and [[src/farmbench/engine/scoring.ts#forcedLiquidationNav]] share one fold so a damaged asset is marked down on both bases; [[src/farmbench/engine/scoring.ts#scoreFarmRun]] and [[src/farmbench/engine/scoring.ts#bankruptcyReason]] consume the same state.
- Refusal and valuation consume the same persisted truth at every outlet audited: spot/elevator/direct/specialty/processing/donation/collateral all funnel through `lotConsumptionBlock`/`sharedOutletLotBlock` ([[src/farmbench/engine/food-safety.ts#sharedOutletLotBlock]]) or `livestockSaleGate`.
- Recovery is paid once and retains history: [[src/farmbench/engine/livestock-health.ts#recordTreatment]] writes `TreatmentRecord`s; [[src/farmbench/engine/drying.ts#dryGrainLot]] stamps `heatDamageApplied` so a repeated dry cannot double-haircut.
- No cash-minting or double-post path was found in the audited seams (source-verified); this is a source conclusion, not a runtime measurement.

## Coverage caveats

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` do **not** exist in this checkout although the evidence contract names them as the current implementation map (F5, committed-artifact). Claims routed through them are historical/unverified.
- Seeds 2/3, the 730-day boundary and `realism_v1` zone/grid rows were reasoned from source and invariants only; no replay was executed.
- Runtime behaviour (dispatcher probes, live providers, tests, lint, typecheck, `lat check`) was **not re-probed** per the batch rules.
- An older run existed in this folder; it was read as historical evidence for probe ids only and replaced by this audit. Its findings were re-verified against current source (see `findings-and-fixes.md`).
