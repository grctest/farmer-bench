# Winter-colony-survival farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 37. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: profitable overwintering lens, nightly removal, starvation debits, requeening and varroa carryover are resolved. 3 findings remain (2 Medium, 1 Low): advisory survivor curve, day-1 queen checkpoint, missing feed quantities in quality tool.**

**Current open finding count: 3** (2 MEDIUM, 1 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Strength/feed/queen/mite visible in observation; feed quantities absent from quality tool. |
| 2. Winter survival curve | [stage-2-winter-survival-curve.md](stage-2-winter-survival-curve.md) | Calibrated band live but advisory, not removal authority. |
| 3. Feed shortfall | [stage-3-feed-shortfall.md](stage-3-feed-shortfall.md) | Day-365/start ration penalty + starvation ticks live. Works. |
| 4. Queen failure | [stage-4-queen-failure.md](stage-4-queen-failure.md) | Requeen functional; first checkpoint can fire on day 1. |
| 5. Varroa carryover | [stage-5-varroa-carryover.md](stage-5-varroa-carryover.md) | Mite load compounds winter loss. Works. |
| 6. Spring build | [stage-6-spring-build.md](stage-6-spring-build.md) | Survivors drive spring honey/pollination. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `wintered` vs `lost` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable overwintering season** — resolved: `lotLens('winter-colony-survival-farmer','wintered','lost')` at `lifecycle-drivers-environmental.ts:858`. `committed-artifact`.
- **Winter loss cosmetic** — resolved: day-365 Night removal loop with per-colony `winterLossFraction` rolls (`bees.ts:1373-1436`). `source-verified`.
- **Feed-tick starvation dead** — resolved: `beeFeedTicksRemaining` drives starvation debits (`bees-winter-storage.ts:72-88`; `operational-rule-helpers.ts:78-92`). `source-verified`.
- **Queen failure/requeen dead** — resolved: `manageBeesRequeue` functional (`registry-livestock-bees-actions.ts:726-835`) and recovery in tick (`bees.ts:948-955,1192-1206`). `source-verified`.
