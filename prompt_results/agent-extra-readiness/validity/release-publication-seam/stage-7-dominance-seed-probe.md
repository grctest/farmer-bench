# Stage 7 - Dominance-seed probe

Publish with the default `dominanceSeeds=2`; does V7's minimum of 4 block it?

## Evidence matrix

| Field | Result |
|---|---|
| Tool/schema | `collectDominanceEvidence(seeds)` (`exploits.ts:1033`); `evaluateDominance` (`gates.ts:889`). |
| Registration/availability | Called by `collectSeasonEvidence` (`reports.ts:303`) and the self-check (`validity-gates.ts:355`). |
| Handler | Sweeps `seeds` probe sets; V7 requires `seeds >= 4` and `strategies >= 4`. |
| Engine mutation | None. |
| Scheduler/Night caller | Validity self-check/collect. |
| Persisted state/invariants | `DominanceEvidence { strategies, seeds, obviousRiskFreeDominant }`. |
| Observation/alert | V7 fails closed if seeds < 4. |
| Ledger/NAV | None. |
| Source symbol | `src/farmbench/validity/exploits.ts#collectDominanceEvidence`, `src/farmbench/validity/gates.ts#evaluateDominance` |
| Evidence class | source-verified |

## Trace

The current default is **4**, not 2: `collectSeasonEvidence(attempts, dominanceSeeds = 4)`
(`reports.ts:299`) and `collectDominanceEvidence(seeds = 4)` (`exploits.ts:1033`). With four
seeds and 23 strategies (18 exploit bots + 5 advanced checks) V7 passes
(`gates.ts:893-897`). If a caller explicitly passed 2, V7 would block - the gate is real. The
prompt's "default 2" premise is stale.

## Result

Functional; prompt premise stale. Finding RPS-05 (Low).
