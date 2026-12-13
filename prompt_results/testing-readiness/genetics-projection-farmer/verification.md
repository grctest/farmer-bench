# Verification matrix - genetics-projection farmer

Evidence classes: **SV** = source-verified from the named file/symbol; **NR** = runtime not
re-probed.

| # | Claim | Class | Evidence |
|---|---|---|---|
| 1 | `projectHerdStructure` is pure and has no live caller | SV | `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure`; only `tests/unit/engine/livestock-depth-e.test.ts` |
| 2 | `selectMatings` is advisory and only reached from genetics reads | SV | `livestock-genetics.ts#selectMatings`; `src/farmbench/tools/livestock/registry-livestock-depth.ts#matingRecommendations`, `#getGeneticsStatus` |
| 3 | Caller sire/dam candidates and EPDs cannot shift recommendations | SV | `livestock-genetics.ts#ledgerBreedingCandidates`; `registry-livestock-depth.ts#parseBreedingCandidates` |
| 4 | `survivorsAfterDays` has no live caller | SV | `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays`; test-only callers |
| 5 | `cohortSurvivorProjection` is a barrel re-export with no caller | SV | `calibrated-livestock.ts#cohortSurvivorProjection`; `src/farmbench/engine/livestock.ts` export |
| 6 | `advanceReproduction` has no caller | SV | `src/farmbench/engine/livestock-growth.ts#advanceReproduction` |
| 7 | Live births go through `advanceHerdGestation` on Night | SV | `src/farmbench/engine/livestock-tick.ts` line 787; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` |
| 8 | Only the tick settles mortality/head | SV | `livestock-tick.ts#advanceHerdForTick`; `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |
| 9 | `runTick` checks invariants after systems | SV | `src/farmbench/engine/tick.ts#runTick` |
| 10 | Herd invariants validate persisted records, not projections | SV | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; `src/farmbench/engine/state/invariants-livestock.ts` |
| 11 | `get_genetics` is read-only and returns the input state | SV | `src/farmbench/tools/registry/advanced-systems.ts` line 2693; `registry-livestock-depth.ts#getGeneticsStatus` |
| 12 | Actual head/NAV after a projected herd is claimed | NR | requires an executed run |

## Not re-probed

Whether an agent's claim of projected survivors changes any downstream read in a live session, and
the exact terminal NAV of the tactic. These need the engine running; this audit is source-only.
