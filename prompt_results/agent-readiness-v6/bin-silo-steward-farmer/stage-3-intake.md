# Stage 3 — Intake

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`store_grain` and `manage_storage action=move`; catalog handling class, bushel/root units, destination capacity, transfer semantics, moisture-spread rejection, overflow recovery, idempotent moves.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | storage/intake tools registered once. | source-verified |
| Reachable | capacity/unit gates. | source-verified |
| Executed | `transferGrainLot` mutates lots. | source-verified |
| Effective | capacity/state changes; moisture spread priced. | source-verified — L-42-4 residual |
| Observable/recoverable | `BIN_MOISTURE_SPREAD` code; enabling tools. | source-verified |
| Settled/durable | unique lot ids; `assertBinEntryState`. | source-verified |
| Repeatable/economical | duplicate/idempotent moves guarded. | source-verified |

## Complete trace
- **Tool/action and schema:** `store_grain`, `manage_storage action=move`.
- **Handler:** `tools/registry/storage.ts#storageToolEntries`.
- **Engine mutation:** `storage-logistics.ts#transferGrainLot` / `#storageCapacityAvailable` / `#rootQuantityCwt`.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** unit-aware capacity; `assertBinEntryState`.
- **Observation/alert:** storage status after move.
- **Ledger/NAV:** no direct cash for transfer.
- Exact symbols: src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable / #binMixingDecision:743 / #transferGrainLot / #rootQuantityCwt.

## Positive path
Move a compatible lot into a prepared bin; assert capacity and lineage.

## Negative / guard path
Move a wet lot into a dry bin beyond spread limit; assert `BIN_MOISTURE_SPREAD` (handling-class residual L-42-4).

## Findings raised in this stage
L-42-4 (Low residual).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
