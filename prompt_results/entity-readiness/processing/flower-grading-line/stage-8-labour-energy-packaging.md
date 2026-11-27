# Stage 8 — Labour, energy and packaging costs

Verdict: **Not functional** for flowers. Generic batch labour and energy bands are live; no flower-specific rates or packaging consumable cost exists, and no flower batch cost reaches `scoreFarmRun`.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower cost-rate argument |
| Reachable | Fail | No flower batch |
| Executed | Fail | No cost posting for flowers |
| Effective | Fail | No net-margin effect |
| Observable and recoverable | Fail | No cost readout |
| Settled and durable | Fail | No ledger entry |
| Repeatable and economical | Fail | No second cost cycle |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Batch labour rate is published | `src/farmbench/engine/value-added-processing.ts#VALUE_ADDED_LABOUR_CENTS_PER_MINUTE:217` | Charged by `processValueAddedBatch:503` for known lines | source-verified |
| Line profiles carry energy | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` | `energyCentsPerKg` per known line | source-verified |
| Ledger is authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | Balanced posting; no flower batch cost | source-verified |
| Scoring reads costs | `src/farmbench/engine/scoring.ts#scoreFarmRun:968` | Whole-farm margin; no flower line cost | source-verified |
| Design intent requires rates | `lat.md/enterprise-economics.md:5`, `lat.md/crop-operations.md:58` | Batch cost documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower cost action.
2. **Registration / availability.** Generic registry only.
3. **Handler.** No flower batch handler charges labour/energy/packaging.
4. **Engine mutation.** No flower cost stamp.
5. **Scheduler / Night caller.** No flower Night charge.
6. **Persisted state + invariants.** No flower cost field.
7. **Observation / alert.** No cost disclosure.
8. **Ledger / NAV settlement.** `postLedgerEntry:141` untouched for flowers.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-08 (Medium). Fix: add published flower labour/energy/packaging rates to the line profile and post them once per batch from persisted batch size through `postLedgerEntry:141`, with a caller-proof no-zero-cost rule. See `findings-and-fixes.md`.
