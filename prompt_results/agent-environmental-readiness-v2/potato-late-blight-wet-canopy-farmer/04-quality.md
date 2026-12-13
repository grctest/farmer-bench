# Stage 4 - Quality

Stage question: does `potatoBlightQuality` and the timing adjustment reach harvest grade and cure outcome?

## What works

- `potatoBlightQuality` is a live in-season multiplier on the nightly quality product (up to a 40% reduction): `clamp(1 - 0.6 * pressure, 0.4, 1)` (`src/farmbench/engine/crop-quality.ts:106-109`; `src/farmbench/engine/agronomy.ts:1690-1709`). The degraded product feeds `cumulativeQuality`, which drives yield and harvest valuation.
- At harvest, `potatoCureOutcome` takes the persisted blight pressure (fallback `1 - cumulativeQuality`) and returns grade, curing days, storability and the 30-day loss band; storability is heavily blight-penalized (`blight * 0.3`) and a blight share >= 0.55 or storability < 0.55 forces `sample` (`src/farmbench/engine/crop-quality.ts:136-200`, `913-930`).
- The timing adjustment is applied at harvest from completed fungicide sprays (`src/farmbench/engine/crop-completion-harvest.ts:981-1005`; `src/farmbench/engine/crop-quality.ts:2000-2030`): in-window spray caps the value cut at 10% and keeps US No. 1/2; unsprayed pressure >= 0.55 yields `sample` at 0.6x, >= 0.3 yields `US No. 2` at 0.85x.
- Both reach the persisted lot: the cure grade through `quality.grade`, the timing grade through `combinedGrade`, and both into `worstGrade(...)`; the value factors multiply the lot's booked value (`src/farmbench/engine/crop-completion-harvest.ts:1169-1178`, `1245-1258`, `1334-1360`).
- The cure outcome is forecast before lifting in field status (`src/farmbench/engine/observe-views.ts:2875-2925`).

## What is broken or missing for an AI agent

- **The harvest cure reads the last Night snapshot** (PB-7). Pressure is written only on Night ticks (`src/farmbench/engine/agronomy.ts:1542`), so a same-day morning harvest uses the previous night's value; if no record exists the overlay substitutes `1 - cumulativeQuality`, a different quantity that can mask blight (`src/farmbench/engine/crop-quality.ts:913-915`).
- **No source label on the pressure used.** The harvest report does not say whether the blight pressure was persisted, recomputed or the quality fallback, so an agent cannot audit the grade it received (PB-7).
- **`PotatoCureOutcome.storageLossPctPer30Days` is returned but never consumed** (PB-5): the Night decay derives loss from `storability` instead, so two representations of the same idea exist and can drift (`src/farmbench/engine/crop-quality.ts:132`, `177`, `198`).
- **The potato outlet grade matrix is advisory only** (PB-3). `POTATO_GRADE_OUTLET_ROWS` says a `sample` lot is refused at `processor` and discounted at `food_hub`/`direct_csa`, but the only consumers are advisory fields (`advisoryOnly: true`) and the actual settlement applies the generic 0.15 sample discount and pays at every outlet (`src/farmbench/engine/crop-quality.ts:2358-2380`, `2404-2481`; `src/farmbench/tools/registry/markets-specialty.ts:1606-1617`; `src/farmbench/engine/market-sale-paths.ts:474-715`).

## Verdict

The quality and timing chains are live and reach the lot grade and value. The residual defects are the stale/fallback harvest pressure, the advisory outlet matrix and the unused cure field.
