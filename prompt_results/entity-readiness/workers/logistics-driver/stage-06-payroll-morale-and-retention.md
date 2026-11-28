# Stage 6 — Payroll Morale And Retention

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
| `logistics` role; band 1700–3000¢; distinct from contractor hauling | `src/farmbench/catalog/data/labour/labour.json:17-19; src/farmbench/engine/labour-management.ts:139-146` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |
| Driver state, freight/ledger survive tick and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** Exactly one registry entry; generated schema exposes every handler argument and alias (verified by unique-name enforcement at `TOOL_REGISTRY`). _[source-verified]_
- **Handler.** `settleWorkerPay` (src/farmbench/engine/labor.ts:169); two-phase settlement (src/farmbench/engine/labor-system.ts:1052+). _[source-verified]_
- **Per-diem.** No per-diem line exists in the ledger; the absence is genuine, not a hidden cost (source-verified). _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Wages post once; per-diem is genuinely absent; two-phase settlement documented (LG-04).
