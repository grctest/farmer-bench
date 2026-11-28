# Stage 4 — Holding

Stage verdict: **Fully functional by source**. Evidence: **source-verified**.

## Scope
`manage_storage action=aerate` and `get_storage_status`; airflow caps, equilibrium moisture, fan cost, dry-matter quantity/value conservation, wet-holding advancement, heating notices, repeated-call behavior.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | aerate action present once; aliases admitted. | source-verified |
| Reachable | cash gate + bounded airflow. | source-verified |
| Executed | `aerateGrainLot` mutates moisture/quantity/value. | source-verified |
| Effective | fan cost from published constant; heating priced at Night. | source-verified — H-42-1/M-42-2 fixed |
| Observable/recoverable | `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`. | source-verified |
| Settled/durable | balanced posting; quantity/value conserved. | source-verified |
| Repeatable/economical | repeated aeration converges to equilibrium. | source-verified |

## Complete trace
- **Tool/action and schema:** `manage_storage action=aerate`.
- **Handler:** `tools/registry/storage.ts#aerateStorage:977` (passes `AERATION_FAN_COST_CENTS_PER_HOUR`).
- **Engine mutation:** `drying.ts#aerateGrainLot:1228` / `#aerationEquilibriumMoisturePct:642`; `storage-logistics.ts#advanceWetHoldingClocks`.
- **Scheduler/Night caller:** `market-system.ts:411-435` prices heating shrink.
- **Persisted state/invariants:** dry-matter conservation; unique lot ids.
- **Observation/alert:** heating notices; `get_storage_status`.
- **Ledger/NAV:** `utilities` debit / `cash` credit once.
- Exact symbols: src/farmbench/engine/drying.ts#aerateGrainLot:1228; src/farmbench/tools/registry/storage.ts#aerateStorage:977; src/farmbench/engine/market-system.ts:411,419,431.

## Positive path
Aerate a wet lot; assert moisture falls, quantity/value conserved and one fan-cost posting.

## Negative / guard path
Supply a zero caller fan rate; assert it is ignored in favor of the published constant (H-42-1 fixed).

## Findings raised in this stage
None. H-42-1 and M-42-2 fixed.

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).
