# Stage 12 — Economics Profit Invariants And Repeatability

**Stage verdict: Not verifiable beyond source.** All material claims below are source-verified against current `src/` unless a row is explicitly marked `committed-artifact`, `runtime-probed`, or `historical`. No runtime probe was executed (no operator authorization): seed/ruleset/opening-scenario/horizon are not applicable and dispatcher success is **not runtime-probed**. Source arithmetic establishes defects/impossibilities but not runtime success.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | all field tools once |
| Reachable | PASS | reachable in source |
| Executed | PASS | handlers mutate state |
| Effective | PARTIAL | economics partly quoted |
| Observable/recoverable | PASS | ledger/NAV source-derived |
| Settled/durable | PARTIAL | invariants source-derived |
| Repeatable/economical | NOT VERIFIABLE | no fixed-seed run |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `ROLE_WAGE_BAND.field='field'`; wage checked per-role when catalog present | `src/farmbench/engine/labour-management.ts:139-146; src/farmbench/tools/registry/labor.ts:429-469` | source-verified |
| Fatigue `5*max(0,hours-8)` clamped [0,100] | `src/farmbench/engine/labor.ts:104-108,123-125` | source-verified |
| One registry entry per hire/payroll/performance/workforce tool | `src/farmbench/tools/registry/labor.ts:307; src/farmbench/tools/registry/labor-payroll.ts:15; src/farmbench/tools/registry/labor-performance.ts:19; src/farmbench/tools/registry/workforce.ts:33` | source-verified |
| Worker state, soil tests and wages survive `runTick` and invariants | `src/farmbench/engine/tick.ts:80; src/farmbench/engine/state/invariants.ts` | source-verified |

## Full trace

- **Engine mutation.** Wages at field band, onboarding 1.25×/1.5×, fatigue via src/farmbench/engine/labor.ts:104-108. _[source-verified]_
- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Invariants.** `assertStateInvariants` (src/farmbench/engine/state/invariants.ts) bounds worker/ledger state. _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Source reconciles the cost channels, but a second-season durability proof and entity profitability are not runtime-probed (FW-07).
