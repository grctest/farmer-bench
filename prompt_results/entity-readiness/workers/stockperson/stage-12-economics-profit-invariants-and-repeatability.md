# Stage 12 — Economics Profit Invariants And Repeatability

**Stage verdict: Not verifiable beyond source.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | tools once |
| Reachable | PASS | reachable |
| Executed | PASS | mutations real |
| Effective | PARTIAL | economics partly quoted |
| Observable/recoverable | PASS | NAV source-derived |
| Settled/durable | PARTIAL | invariants source-derived |
| Repeatable/economical | NOT VERIFIABLE | no seeded run |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `daysSinceBedding`, `careStatus`, `herdIsNeglected`, biosecurity via `pairedDisposalClear`/`recordDisposalCareTask` | `src/farmbench/engine/care.ts:219,274,326,561,583` | source-verified |
| No separate stockperson wage band; pay from hired role band | `src/farmbench/engine/labour-management.ts:139-146; src/farmbench/catalog/data/labour/labour.json` | source-verified |

## Full trace

- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Invariants.** `assertStateInvariants` (src/farmbench/engine/state/invariants.ts). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Treatment costs/loss avoidance source-derived; profitability unprobed.
