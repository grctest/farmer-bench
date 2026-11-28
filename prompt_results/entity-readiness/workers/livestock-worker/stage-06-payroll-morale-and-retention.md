# Stage 6 — Payroll Payroll Morale And Retention

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | pay_payroll once |
| Reachable | PASS | payable reachable |
| Executed | PASS | accrues once |
| Effective | PARTIAL | cash via tool; premium quoted |
| Observable/recoverable | PASS | morale observable |
| Settled/durable | PARTIAL | payable persists |
| Repeatable/economical | PARTIAL | profit unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `livestock` role; band 1600–2800¢; `ROLE_WAGE_BAND.livestock='livestock'` | `src/farmbench/catalog/data/labour/labour.json:14-16; src/farmbench/engine/labour-management.ts:139-146; src/farmbench/tools/registry/labor.ts:429-469` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` live | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** `settleWorkerPay` (src/farmbench/engine/labor.ts:169); two-phase settlement (src/farmbench/engine/labor-system.ts:1052+). _[source-verified]_
- **Retention.** `moraleBand`/`resignationRisk` (src/farmbench/engine/crew-morale.ts:6,13); penalty/premium (src/farmbench/engine/labour-management.ts:776,792). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Wages accrue once; two-phase settlement and missing probe are LW-04/LW-06.
