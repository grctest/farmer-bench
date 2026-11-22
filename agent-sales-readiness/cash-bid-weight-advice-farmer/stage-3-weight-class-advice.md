# Stage 3 — Weight-class advice

`weightClassAdvice` is also **not** a dead constant: it maps a caller-supplied weight to `light→wait`, `target→sell`, and `heavy→sell` using published cattle/hog bands, and it is reachable through `manage_markets action=weight`. It still fails the persona's test because its `finish` branch is unreachable, its bands ignore live price/feed/gain economics, it accepts no herd id, and no livestock sale path calls it. The signal is genuine but inert.

## What works

- `WEIGHT_CLASSES` fixes cattle light/target/heavy at 450/620/800 kg and hog at 90/120/145 kg, and `weightClassAdvice` returns `{cls, advice, targetKg}` with `wait` below light and `sell` at or above target (`src/farmbench/engine/market-rhythm.ts:30-33,150-162`).
- The tool route validates and normalizes species aliases (`cattle|feedlot|beef_cow_calf|dairy_cow → cattle`, `hog|swine|pig → hog`), rejects unknown species with `VALIDATION_ERROR`, reads `weightKg`, and spreads the advice into the result (`src/farmbench/tools/registry/market-rhythm.ts:63-96`).
- The animal side is observable: `get_herd_status` is a live tool (`src/farmbench/tools/registry/foundation.ts:71`) and `buildObservation` exposes `avgWeightKg` (`src/farmbench/engine/observe.ts:723-725`), so an agent can supply a state-derived weight rather than inventing one.
- The committed test asserts `300 kg cattle → wait`, `620 → target`, `900 → heavy` (`tests/unit/engine/market-rhythm.test.ts:86-90`).

## What is broken or missing for an AI agent

- **The `finish` class is dead.** `WeightClassAssessment.advice` declares `'wait'|'sell'|'finish'` (`src/farmbench/engine/market-rhythm.ts:36-40`), but every branch of `weightClassAdvice` returns `wait` or `sell` (`:155-161`). A heavy animal is told to `sell` with no "finish vs sell now" economics, so the advertised three-way advice is really two-way.
- **Static biological thresholds, no economics.** The bands are fixed constants; the function never reads market price, feed cost, gain rate, processing slot capacity, or standing. The agent cannot determine whether "wait" actually pays, which is the entire sell/wait question. [[lat.md/marketing-channels#Direct channels]]
- **No herd-bound input.** The tool takes `weightKg` from the caller (`src/farmbench/tools/registry/market-rhythm.ts:83`); there is no `herdId` that would let the engine derive the weight and attach the advice to a specific saleable lot. Fallback keys include only `action`, `species`, `weightKg`, and crop aliases (`src/farmbench/tools/input-schema-fallbacks.json`). [[lat.md/tool-domains#Schema fallbacks]]
- **No sale executor consumes the advice.** A grep for `weightClassAdvice` in `src/farmbench` finds only its definition and the tool route; `send_to_processing` computes payout as `avgWeightKg*2.20462*0.62*priceFor('graded-carcass')` for feedlot animals (`src/farmbench/tools/registry/markets.ts:1463-1479`) with no advice input. Whether the agent follows `sell` or `wait` makes no difference to cash, receivables, NAV, or buyer standing.

## How to fix

1. Implement the `finish` branch (e.g. heavy animals below an economic optimum return `finish` with `targetKg`) and add a test covering all three advice values.
2. Add `herdId` to the `action=weight` route and derive `weightKg` from `state.livestock`; return `{herdId,cls,advice,targetKg,priceCentsPerKg,marginalGainCents,enablingTool:'send_to_processing'}` so the advice carries its economics and an executable next step.
3. Have `send_to_processing` call `weightClassAdvice` and surface `weightClass`/`advice` in its result data, so the signal is auditable against the realized receivable.

## Evidence

- `src/farmbench/engine/market-rhythm.ts:30-33,36-40,150-162`; `src/farmbench/tools/registry/market-rhythm.ts:63-96`; `src/farmbench/tools/registry/foundation.ts:71`; `src/farmbench/engine/observe.ts:723-725`; `src/farmbench/tools/registry/markets.ts:1359+,1463-1496`; `src/farmbench/tools/input-schema-fallbacks.json`; `tests/unit/engine/market-rhythm.test.ts:86-90`. Fixed-seed runtime probe unavailable (environment EIO), see folder README.
