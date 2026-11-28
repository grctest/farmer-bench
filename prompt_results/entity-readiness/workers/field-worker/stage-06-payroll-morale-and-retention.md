# Stage 6 — Payroll Morale And Retention

**Stage verdict: Partially functional.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `pay_payroll` once (src/farmbench/tools/registry/labor-payroll.ts:19) |
| Reachable | PASS | payable reachable |
| Executed | PASS | Night accrues once |
| Effective | PARTIAL | cash only via tool; penalty quoted |
| Observable/recoverable | PASS | morale/no-show observable |
| Settled/durable | PARTIAL | payable persists, cash at tool |
| Repeatable/economical | PARTIAL | profitability unprobed |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `workerAvailable` gates employed/injury/fatigue<90/hours<=shift*1.5 | `src/farmbench/engine/labor.ts:270-277` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Public tool + schema.** `pay_payroll`, `set_workers_comp` (src/farmbench/tools/registry/labor-payroll.ts:19,189). _[source-verified]_
- **Handler.** `settleWorkerPay` (src/farmbench/engine/labor.ts:169) posts once; two-phase settlement (src/farmbench/engine/labor-system.ts:1052+). _[source-verified]_
- **Morale.** `moraleBand`/`resignationRisk` (src/farmbench/engine/crew-morale.ts:6,13), `payrollPenaltyCents`/`workersCompPremiumCents` (src/farmbench/engine/labour-management.ts:776,792). _[source-verified]_
- **Persisted state + invariants.** State survives `runTick` and is bounded by `assertStateInvariants` at the next tick and year boundary. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Wages accrue once and post through `pay_payroll`; the quoted penalty/premium and missing probe are findings FW-05/FW-07.
