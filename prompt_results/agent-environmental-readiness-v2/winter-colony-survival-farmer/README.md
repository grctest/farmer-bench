# Winter-colony-survival farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 37 against current source at HEAD `b170effb`. Narrow lens: winter loss, feed shortfalls and queen failure decide spring colony strength; does it work end-to-end through the public tool surface over a fixed-seed 365-day season (`--seed 1`)? Crop/cattle/poultry/greenhouse trees are out of scope; colony survival is the sole edge.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**WORKS WITH AUTHORITY/PERCEPTION GAPS.** Winter loss, starvation, queen failure/requeen and Varroa carryover are live in the daily system; calibrated bands are real and the winter settlement fires at day-365 night. Remaining issues are that the calibrated `apiaryWinterSurvivors` number is advisory rather than the removal authority, a day-1 queen-failure checkpoint can fire before the agent can orient, and feed reserve quantities are missing from `get_apiary_quality`.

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
