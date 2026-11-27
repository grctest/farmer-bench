# Stage 5 — Interaction with the enterprise — `crop protection SKUs`

Spray effects reach pest pressure, crop quality, residue/PHI grade and resistance from persisted work-order and field state; dependent reads do not trust caller claims.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Spray efficacy feeds pest quality | source-verified | PASS | src/farmbench/engine/agronomy.ts#fieldPestQuality; crop-completion.ts:2364 |
| PHI violation downgrades harvest lot | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1417-1430 |
| Resistance affects later spraying | source-verified | PARTIAL | src/farmbench/engine/agronomy.ts:318-328 |
| Herbicide carryover decays and is observable | source-verified | PASS | src/farmbench/engine/soil.ts#decayHerbicideCarryover:1206 |

## Full trace

- **Public tool/action + exact schema.** `spray_field`, `scout_field`, `harvest_field`.
- **Registration/availability.** As prior stages.
- **Handler.** Completion persists spray effect; harvest reads PHI from work orders.
- **Engine mutation.** Pest quality, carryover, residue, resistance.
- **Scheduler/Night caller.** `runTick:80`, `systems.ts:144`.
- **Persisted state/invariants.** `field.cropStand`, `workOrders`, inventory lots.
- **Observation/alert.** Scout/field status/withdrawal.
- **Ledger/NAV.** Graded lots priced from persisted truth.
- **Exact source symbols.** `crop-completion.ts:2364,1417`; `agronomy.ts:318`; `soil.ts:1206`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PARTIAL. Observable PASS. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain mostly source-complete; resistance partial.
