# Stage 6 — Payroll Morale And Retention

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | pay_payroll once |
| Reachable | PASS | payable reachable |
| Executed | PASS | accrues once |
| Effective | PARTIAL | cash via tool |
| Observable/recoverable | PASS | morale observable |
| Settled/durable | PARTIAL | payable persists |
| Repeatable/economical | PARTIAL | profit unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| No separate stockperson wage band; pay from hired role band | `src/farmbench/engine/labour-management.ts:139-146; src/farmbench/catalog/data/labour/labour.json` | source-verified |
| Fatigue/pay/injury on underlying worker | `src/farmbench/engine/labor.ts:112,169; src/farmbench/engine/labor-system.ts:184` | source-verified |
| `noShowProbFor`, `resignationRisk`, `moraleBand`, Night −12 conditional | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/crew-morale.ts:6,13; src/farmbench/engine/labor-system.ts:1015-1035` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** `settleWorkerPay` (src/farmbench/engine/labor.ts:169); two-phase settlement (src/farmbench/engine/labor-system.ts:1052+). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Pay from hired band; two-phase settlement SP-04, probe SP-05.
