# Stage 13 — Economics Invariants And Repeatability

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
| Exam cost 6000, base pass 0.7×skill, cap 12, cooldown 7d, +0.1 skill | `src/farmbench/engine/workforce.ts:48-51,976-1099` | source-verified |
| Label/PHI/REI/plant-back/buffer via spray-ticket terms and application-constraints | `src/farmbench/engine/spray-ticket-terms.ts; src/farmbench/engine/application-constraints.ts` | source-verified |
| API manifest publishes `soilTestResultAvailable` and tool schemas | `src/farmbench/api-manifest.json` | source-verified |

## Full trace

- **Ledger / NAV settlement.** Ledger lines post through `postLedgerEntry`; NAV consumes persisted cash/inventory (`scoring.ts#computeNav`). _[committed-artifact]_
- **Invariants.** `assertStateInvariants` (src/farmbench/engine/state/invariants.ts). _[source-verified]_
- **Evidence class.** No fixed-seed dispatcher run was authorized; runtime behavior is **not runtime-probed**. _[committed-artifact]_

## Consequence

Costs and consequences are source-derived; second-cycle durability and profitability unprobed.
