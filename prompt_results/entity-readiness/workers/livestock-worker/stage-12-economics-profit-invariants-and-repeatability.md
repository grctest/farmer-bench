# Stage 12 — Economics Economics Profit Invariants And Repeatability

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
| `livestock` role; band 1600–2800¢; `ROLE_WAGE_BAND.livestock='livestock'` | `src/farmbench/catalog/data/labour/labour.json:14-16; src/farmbench/engine/labour-management.ts:139-146; src/farmbench/tools/registry/labor.ts:429-469` | source-verified |
| `noShowProbFor`, `rollInjury`, `resignationRisk`, `moraleBand` live | `src/farmbench/engine/task-assignments.ts:422; src/farmbench/engine/labor-system.ts:184; src/farmbench/engine/crew-morale.ts:6,13` | source-verified |
| Hire/payroll/performance/workforce/delegation tools each once | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33; src/farmbench/tools/registry/delegation.ts:25` | source-verified |

## Full trace

- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Invariants.** `assertStateInvariants` (src/farmbench/engine/state/invariants.ts). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Source reconciles wages/welfare; season durability and entity profitability are not runtime-probed.
