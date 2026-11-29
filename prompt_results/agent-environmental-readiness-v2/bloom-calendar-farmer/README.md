# Bloom-calendar farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 33 against current source at HEAD `b170effb`. Narrow lens: wildflower nectar windows and crop bloom state drive honey flow, and mowing a bloom crop blackouts nectar. Crop sales, tillage, irrigation and marketing are out of scope; fields matter only as nectar/bloom sources. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — checked by direct read of the current `src/farmbench/...` symbol and line at `b170effb`.
- `runtime-probed` — Node v26 TS-stripping probe executed against current modules (values in the stage docs).
- `committed-artifact` — checked against `lat.md/`, a catalog JSON, or a committed counterfactual lens.

## Verdict

**WORKS WITH GAPS.** The bloom-driven honey-flow model is live and consequential end-to-end: `APIARY_BLOOM_CALENDAR`, `apiaryBloomActive`, `bloomBonusForField`, the cut-blackout factor and catalog nectar season all reach the daily honey-gain mutation (`createApiarySystem`). A forage cut genuinely blackouts nectar for 45 days. However the **mow action that would trigger the blackout is unreachable for a blooming cash crop**, the **blackout window is not published in the observation**, and the **calendar converts month/day with a flat 30-day month**.

**Current open finding count: 3** (2 MEDIUM, 1 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Bloom calendar, `inBloom`, `forageIndex` observed; cut window not. |
| 2. Placement | [stage-2-placement.md](stage-2-placement.md) | `near_bloom` + `bloomBonusForField` reach honey gain. Works. |
| 3. Calendar windows | [stage-3-calendar-windows.md](stage-3-calendar-windows.md) | Windows real and date-bounded, but 30-day months drift. |
| 4. Mowing blackout | [stage-4-mowing-blackout.md](stage-4-mowing-blackout.md) | Blackout mechanic live, but not reachable for a blooming cash crop. |
| 5. Honey flow | [stage-5-honey-flow.md](stage-5-honey-flow.md) | Bloom bonus + cut factor translate into measurable daily gain. Works. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Bloom now reaches purity/grade via storage settlement. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `in-bloom-window` vs `missed-bloom` lens exists. |

## Previously reported, now resolved (no longer reproducing)

- **Grade independent of bloom** — fixed: `honeyFloralPurityPct` is derived from `blooming`/`bloomActive` (92/88/80%) in `bees-winter-storage.ts:121-122`, reaching `apiaryStorageQuality` and `honeyGrade`. `source-verified`.
- **Counterfactual lens absent** — fixed: `cropLens('bloom-calendar-farmer', …, 'in-bloom-window', 'missed-bloom')` exists in `lifecycle-drivers-environmental.ts:1036`. `committed-artifact`.
- **Blackout factor cosmetic** — fixed: `bloomBonusForField` cut override reaches `bloomMultiplier` and `nectarFlow` in `bees.ts:1064-1087,1112-1118`. `source-verified`.
