# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that truncation and sorting stay honest, or is the mechanic cosmetic?

## Observed 365-day evidence (all `--seed 1`)

| Observable | Value | Source |
|---|---|---|
| Ticks in a season | 1460 (365 × 4 phases) | `noticecap.ts` stage8 `ticks:1460`; `explore.ts` |
| Terminal clock | yearIndex 1, day 1 (year rolled) | `noticecap.ts` stage8 |
| Terminal state hash (frost_heater rule run) | `2f337af57acec337bf1604f1ddbbeb9bd26650538412a8b4bcd06f993b5ff263` | `noticecap.ts` stage8 `finalHash` |
| Notice total / visible / dropped | 822 / 100 / 722 | `noticecap.out.json#stage5` |
| Enabling notices total / visible / dropped | 365 / 37 / 328 | `noticecap.out.json#stage6` |
| Provider prompt notices / enabling | 25 / 0 | `prompt-trim.out` |
| Notice ids unique / invariant | 822 / 822 / pass | `noticecap.out.json#stage7` |
| `noticeCount === state.notices.length` | true | `noticecap.out.json#stage5` |

## What works

- The four-phase clock and season horizon are real: 1460 ticks, matching `DAYS_PER_CROP_YEAR` × `PHASES.length`. State mutation is real (`stage8.stateMutationReal:true`, ledger postings present), so notice production is a genuine side effect of simulation, not a stub.
- Truncation is presentation-only and deterministic: `buildObservation` rebuilds identically (`stableAcrossRebuild:true`), the count equals state length, and the invariant holds with 822 notices. `cachedObservation` (`observe.ts:89-108`) keeps a given state/options pair stable across phases.
- `observationDelta` publishes `noticeCountDelta` from the same total (`observe.ts:1452-1454`), so a phase-by-phase consumer can see growth even when the visible list does not change.

## What is broken or missing for an AI agent

- **The truncation is honest but not decision-useful at season scale.** All 37 enabling notices that survive the 100-cap are removed by the prompt's 25-item trim (`prompt-trim.out`: `trimmedSections:['notices']`, `promptEnable:0`). The mechanic is observable (count, ids, dates) but the actionable subset is absent from the agent's decision-time context. That is the central F1 finding.
- **No settlement consequence.** A dropped enabling notice does not change state, ledger, NAV or score; `truncationIsViewOnly:true`. A `get_action_capacity`/`repair_machine` hint that would change a work-order decision is lost silently, so the benchmark measures an agent handicap rather than a farm mechanic.
- **Boundary fragility.** The `delayed` observability level empties the whole notice view at the year rollover (`delayed.out`: 100 visible → 0) because it compares `day` without `yearIndex` (F5). The seed-1 season ends exactly at that boundary, so a delayed-fidelity agent closes the year with no notice view at all.
- The unannotated recovery path (`get_notices`) does carry the raw rows, so an agent that knows to page it can recover information — but not the enabling annotation (F2). There is no documented tool or prompt line that tells the agent to do this.

## Fix

1. Make the notice slice priority-aware across all three filters (`buildObservation` 100-cap, `buildDayPrompt` 25-trim, `applyObservability` delayed) so enabling notices survive; add severity to `NoticeState` as the durable priority key.
2. Emit an explicit `noticesDropped` and `hasUnseenActionableNotice` in `Observation` so the count gap becomes an actionable signal.
3. Document in `lat.md/tools.md#Observations` that the full notice history is reachable via `get_notices`, and give that tool the same annotated shape as the observation slice.

## Evidence citations

`src/farmbench/engine/observe.ts#cachedObservation:89-108`, `#buildObservation:1006-1021,1231`, `#observationDelta:1452-1454`; `src/farmbench/providers/prompt.ts#buildDayPrompt:312-319,380-407`; `src/farmbench/runner/observability.ts#applyObservability:198-222`; `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Observation and result caching`, `lat.md/core-primitives.md#Calendar`; probes `noticecap.out.json#stage5-8`, `prompt-trim.out`, `delayed.out`, `explore.out`.
