# Bloom-calendar farmer — audit index (re-run)

## Scope and evidence basis

Re-run of prompt 33 against current source at commit `b22a8a34`. Narrow lens: wildflower nectar windows and crop bloom state drive honey flow, and mowing a bloom crop blackouts nectar. Crop sales, tillage, irrigation and marketing are out of scope; fields matter only as nectar/bloom sources.

**Evidence labels**

- `source-verified` — checked by direct read of current `src/farmbench/...` symbol and line.
- `committed-artifact` — checked against `lat.md` remediation docs or `docs/reference/scripted-year-baseline.json`.
- `runtime-probed` — fixed-seed dispatcher/lifecycle probe executed. **None re-executed in this re-run**; no live model provider invoked.

## Verdict

The bloom-driven honey-flow model is **live and consequential**: the calibrated bloom calendar is loaded, `apiaryBloomActive` and `bloomBonusForField` reach the daily honey-gain mutation, catalog nectar season/flow are live, and a forage cut genuinely blackouts nectar through one shared factor. However, the **mowing action that would trigger the blackout is unreachable for a blooming cash crop**, and the blackout window is not observed.

**Current open finding count: 4** (2 MEDIUM, 2 LOW). See `findings-and-fixes.md`.

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Bloom calendar and `inBloom` observed; cut window not. |
| 2. Placement | [stage-2-placement.md](stage-2-placement.md) | `bloomBonusForField` reaches honey gain. Works. |
| 3. Calendar windows | [stage-3-calendar-windows.md](stage-3-calendar-windows.md) | Windows real and date-bounded, but 30-day months. |
| 4. Mowing blackout | [stage-4-mowing-blackout.md](stage-4-mowing-blackout.md) | Blackout mechanic live, but not reachable for a blooming cash crop. |
| 5. Honey flow | [stage-5-honey-flow.md](stage-5-honey-flow.md) | Bloom bonus translates into measurable daily gain. Works. |
| 6. Harvest and grade | [stage-6-harvest-and-grade.md](stage-6-harvest-and-grade.md) | Quantity/cash react; grade does not. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed paired `in-bloom-window` vs `missed-bloom` lens exists. |

## Previously reported, now fixed

**None.** All four prior findings remain open against current source. Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
