# Stage 12 — Profit, invariants and repeatability — is the seam real?

**Verdict: Partially functional (technical seam live; economics not verifiable).** Source-verified; runtime not re-probed. Findings GD-01, GD-05.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `predationRisk` reads persisted dog count/working state | `predation.ts:364-413` | source-verified |
| Live registration via `assignGuardian` → `guardianHerdIds`, NOT `installPredatorControl` | `predation.ts:300-341/:480-483` | source-verified |
| Reduction reaches protected herd mortality and ledger, not a notice | `predation.ts:406-413`, `livestock-tick.ts` | source-verified |
| Dead/unworked dog weakens effect | `predation.ts:268-290` | source-verified |
| `runTick`/`buildObservation`/`ledger`/`scoreFarmRun`/`assertStateInvariants` | `tick.ts:80`, `observe.ts:2377`, `ledger.ts`, `scoring.ts`, `state/invariants.ts:104` | source-verified |

## Full trace

- **Public tool/schema:** `assign_guardian`/`perform_species_chore` (live) vs `manage_predation install controlId=guardian_dog` (refused).
- **Registration/availability:** assignment requires owned dog + protected herd; install path refuses dog (GD-01).
- **Handler:** `assignGuardian` writes `guardianHerdIds`; `assignedGuardianReduction` reads head/health/walk stamp; `predationRisk` consumes it.
- **Engine mutation:** protected-herd predation loss changes; realized mortality/ledger reflect it.
- **Scheduler/Night:** risk recomputed nightly (`predation.ts:364`) via `runTick`.
- **Persisted state/invariants:** assignments, walk stamps; `state/invariants.ts:104`.
- **Observation/alert:** predation pressure disclosed in `buildObservation`.
- **Ledger/NAV:** avoided loss shows as lower protected-herd loss; dog cost in capital/wages once.
- **Exact symbols:** `predationRisk` `predation.ts:364`; `assignGuardian` `:300`; `assignedGuardianReduction` `:268`; `installPredatorControl` `:468`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks / reconciliation

The seam is real at source (GD-01 is documentation drift, not a dead capability): `predationRisk` consumes persisted, assigned, walked dogs. Redundant legacy refresh (GD-05) is ignored. **Not established:** controlled fixed-seed 0-vs-1-to-4-dog loss comparison at runtime; 40000¢/head + feed + wages vs avoided-loss economic reconciliation; fixed-seed profitability; NAV durability; harness-fault freedom. Technical support and economic viability reported separately.
