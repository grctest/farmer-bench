# Stage 2 — Outcome classification

## Intent

`src/farmbench/engine/scoring.ts#FarmOutcome` enumerates terminal states; `lat.md/scoring.md#Rankability and validity gates` says `isRankable` is the canonical predicate shared by cards, manifests, and gates, that `RANKABLE_OUTCOMES` lists eligible outcomes, and that `shouldExcludeFromRanking` applies exclusions. `lat.md/season-workflows.md#Failure evidence` maps failures with `seasonFailureClass`.

## Live caller chain (traced through `src/`)

- `src/farmbench/season/attempt.ts:52` imports `shouldExcludeFromRanking`; at **lines 540–543** every executed attempt's manifest sets `excludedFromRanking: shouldExcludeFromRanking({ outcome: score.outcome, failureClass: failure })`. This is the per-outcome production call site.
- `src/farmbench/validity/gates.ts:301` calls it in `evaluateOutcomes` for V2 evidence.
- `src/farmbench/runner/rankability.ts:30-31` — `isRankable` delegates to `shouldExcludeFromRanking`.
- `isRankable` live callers: `src/farmbench/runner/results.ts:956` (leaderboard guard), `:1192` (export filter), `src/farmbench/season/reports.ts:120,168` (season board filter/flag), `src/farmbench/season/orchestration.ts:575` (per-model median skip).
- `RANKABLE_OUTCOMES` is referenced only inside `rankability.ts:26`. No other module consults the allowlist object itself.

## Probe P-A (exposed helpers, fixed seed-1 context)

| outcome | `shouldExcludeFromRanking` | `isRankable` | `requiresSameSeedReplacement` |
|---|---|---|---|
| completed | false | true | false |
| bankrupt | false | true | false |
| agent_failure | true | false | false |
| provider_failure | true | false | false |
| interrupted | true | false | false |
| harness_error | true | false | **true** |
| context_overflow | true | false | false |
| **missing / undefined** | **false** | **true** | false |

## Probe P-B (five real 365-day seasons)

`runScriptedFarmYear` (dispatcher execution path, public tools) produced:

| seed | outcome | profit (cents) | terminal NAV | finalHash (prefix) | rankable |
|---|---|---|---|---|---|
| `1` | completed | -5,634,594 | 20,951,406 | `c4863520…` | true |
| `1:replicate:2` | completed | -5,279,163 | 21,306,837 | `d32f42e7…` | true |
| `1:replicate:3` | completed | -5,178,792 | 21,407,208 | `18a8d104…` | true |
| `1:replicate:4` | completed | -5,687,426 | 20,898,574 | `293d51ad…` | true |
| `1:replicate:5` | completed | -6,651,190 | 19,934,810 | `177faf61…` | true |

All five are `completed` → rankable; all crossed 1460 ticks / one crop year; reseeding a seed-1 run produced an identical hash. Profitability is outside this lens (documented external-calibration gap in `lat.md/validity-evidence.md`).

## What works

Every executed attempt is classified once at manifest creation, and the predicate is reused by cards, gates, medians, and boards. Completed/bankrupt rank; the five failure classes exclude.

## What is broken

1. **F3:** `shouldExcludeFromRanking` ends with `return outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome)`. A record with no outcome is therefore *rankable*. Probe P-A shows `MISSING → rankable=true`; probe P-F shows a declared, unexecuted replacement is classified rankable for the same reason. `validateRunResultRecord` requires `score.outcome`, so this is latent for persisted score cards but live for in-memory attempt arrays.
2. **F4:** `RANKABLE_OUTCOMES` is not the single source of truth. `gates.ts:306-308` and `season/reports.ts` hardcode `'completed' | 'bankrupt'` literals instead of consulting the allowlist, so a future allowlist change can desynchronize the gate from the predicate.

## Fix

Fail closed in `shouldExcludeFromRanking`: return `true` when the resolved outcome is not a string or is not in `RANKABLE_OUTCOMES`; thread `status` into `RankabilityRecord` so non-terminal attempts cannot be ranked. Export `isRankableOutcome(outcome)` from `rankability.ts` and replace the hardcoded literals in `validity/gates.ts#evaluateOutcomes` and `season/reports.ts#buildSeasonReport` with it.
