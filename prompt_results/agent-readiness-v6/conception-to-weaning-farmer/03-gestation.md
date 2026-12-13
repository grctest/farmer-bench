# Stage 3 - Gestation

Fixed setup: seed 42, standard ruleset, standard opening scenario, 365-day
horizon. Runtime not re-probed. Evidence class: **source-verified**.

## Verdict

**Partially functional.** The Night tick advances `daysBred`, the species window triggers birth, and loss risk is seeded from persisted condition/health/disease/heat. But a lost pregnancy is silent and the forecast-only calving item is never retired.

## Evidence matrix

| Gate | Public tool/action | Schema/registration | Handler | Mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Exact source symbol | Class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | Night gestation | - | `advanceHerdGestation` | `daysBred+1`, birth | `livestock-tick.ts:787-800` | herd breeding, head | - | head value | `src/farmbench/engine/livestock-breeding.ts:241-346` | source-verified |
| Effective | species window | `BREEDING_WINDOWS` | `advanceGestation` | calved at gestation days | - | - | - | - | `livestock-breeding.ts:42-48, 69-100` | source-verified |
| Effective | loss risk | - | `gestationLossProbability` | reopens dam, no newborn | - | condition/health/disease/THI | none emitted | - | `livestock-breeding.ts:296-327, 353-382` | source-verified |
| Effective | litter | `REPRODUCTION_CURVES` | accumulator | head + floor(litter) | - | `litterAccumulator` | - | head value | `livestock-breeding.ts:314-343` | source-verified |
| Executed | caller gestation | - | ignored | - | - | - | `ignoredArgs` | - | `registry-livestock-husbandry.ts:245-252` | source-verified |
| Observable | due date | - | - | - | - | scheduled item | `calvingDue.dueDay` + `forecastOnly` | - | `registry-livestock-husbandry.ts:559-573`; `observe-views.ts:3640-3655` | source-verified |
| Authority | clock trigger | - | `daysBred` | - | - | - | - | - | `livestock-breeding.ts:234-241` | source-verified |

## Trace

- Only the Night phase advances gestation (`livestock-breeding.ts:263`); the female-level `advanceGestation` is the single due-date authority, and the herd path supplies species-correct age/condition (`livestock-breeding.ts:285-294`).
- At the window close a seeded loss roll from `gestationLossProbability` (0.01 base plus thin/fat condition, low health, disease and THI penalty, capped 0.25) can reopen the dam with no newborn (`livestock-breeding.ts:296-327, 366-382`).
- Otherwise the litter is banked by fractional accumulator and head increases; swine farrowing stamps are written and dairy lactation resets (`livestock-breeding.ts:328-343`).
- The `parturition` scheduled item is `forecastOnly` and has no settlement consumer; birth is triggered by `daysBred` at Night (`registry-livestock-husbandry.ts:559-573`; `livestock-tick.ts:787-800`).

## Findings

- **CW-04 (Medium).** A gestation loss only reopens the dam; no notice or alert distinguishes it from a calving with zero litter (`livestock-breeding.ts:317-327`; no emit in `livestock-tick.ts:787-800`). Fix: emit a deduplicated `PREGNANCY_LOST` notice with the herd id and reason inputs.
- **CW-06 (Low).** The forecast parturition item remains in `state.scheduled` after calving or loss; nothing retires it (`registry-livestock-husbandry.ts:559-573`). Over a long season these accumulate until the scheduled-item invariant cap.
