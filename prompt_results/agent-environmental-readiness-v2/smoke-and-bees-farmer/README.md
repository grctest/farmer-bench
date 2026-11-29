# Smoke-and-bees farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 40 against current source at HEAD `b170effb`. Narrow lens: smoke days and wildfire should restrict forage and taint honey; does any smoke/work-window flag reach apiary health, honey grade or pollination through the public tool surface over a fixed-seed 365-day season (`--seed 1`)? General crop smoke damage, cattle, poultry and greenhouses are out of scope.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**WORKS WITH OBSERVABILITY GAPS.** The original "dead link" framing no longer reproduces: smoke curtails bee flight (`forageIndex`), taints honey and debits colony health (`settleApiaryWinterAndStorage` → `honeyGrade`), restricts work (`work-windows.ts`), and wildfire events raise the smoke index (`events.ts`). Remaining findings are perception/terminology issues: smoke taint missing from `get_apiary_quality`, stale moisture/purity fields in the food-safety grade read, and `smoke_damaged` being a grain-bin grade with no honey equivalent (documentation only).

**Current open finding count: 3** (2 MEDIUM, 1 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Smoke flags/work window alerts visible; quality tool omits taint. |
| 2. Work-window assessment | [stage-2-work-window-assessment.md](stage-2-work-window-assessment.md) | `SMOKE_RESTRICT_INDEX=55` flags closed/marginal days. Works. |
| 3. Forage restriction | [stage-3-forage-restriction.md](stage-3-forage-restriction.md) | Smoke reaches `forageIndex` and nectar. Works. |
| 4. Honey taint | [stage-4-honey-taint.md](stage-4-honey-taint.md) | Taint accumulates and downgrades grade. Works. |
| 5. Wildfire events | [stage-5-wildfire-events.md](stage-5-wildfire-events.md) | Wildfire smoke raises work-window smoke index. Works. |
| 6. Grain-only smoke damage | [stage-6-grain-only-smoke-damage.md](stage-6-grain-only-smoke-damage.md) | `smoke_damaged` grain-only; honey taint is separate live path. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `smoke-clear` vs `smoke-tainted` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable smoke-avoidance season** — resolved: `lotLens('smoke-and-bees-farmer','smoke-clear','smoke-tainted')` at `lifecycle-drivers-environmental.ts:866-873`. `committed-artifact`.
- **Smoke entirely inert for bees / dead link** — resolved: smoke reaches `forageIndex` (`bees.ts:924-928,1095-1103,1522-1530`), honey taint and health (`bees-winter-storage.ts:90-106`), wildfire raises smoke index (`events.ts:672-687`). `source-verified`.
- **Work windows not enabled** — resolved: climate system enables them with the run seed (`weather.ts:1098-1106`); `enableWorkWindows` available (`work-windows.ts:85-99`). `source-verified`.
