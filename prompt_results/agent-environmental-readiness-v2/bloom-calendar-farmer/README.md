# Bloom-calendar farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 33. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — checked by direct read of the current `src/farmbench/...` symbol and line at `b170effb`.
- `runtime-probed` — Node v26 TS-stripping probe executed against current modules (values in the stage docs).
- `committed-artifact` — checked against `lat.md/`, a catalog JSON, or a committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: bloom-derived purity, the blackout consequence and the counterfactual are resolved. 3 findings remain (2 Medium, 1 Low): cash-crop bloom cannot be mowed to stamp the blackout, blackout window unpublished, flat 30-day months.**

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
