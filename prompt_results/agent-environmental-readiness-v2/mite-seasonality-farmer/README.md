# Mite-seasonality farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 39. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: profitable seasonal-treatment lens, withdrawal guard, seasonal mite gain and treatment efficacy are resolved. 2 Medium findings remain: all-summer mite alert at any load, seasonality missing from quality tool.**

**Current open finding count: 2** (2 MEDIUM). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Guard shows mite load/withdrawal; quality tool omits seasonality. |
| 2. Mite growth | [stage-2-mite-growth.md](stage-2-mite-growth.md) | Seasonal curve live, not a flat constant. Works. |
| 3. Treatment | [stage-3-treatment.md](stage-3-treatment.md) | Efficacy + withdrawal applied. Works. |
| 4. Forced treatment | [stage-4-forced-treatment.md](stage-4-forced-treatment.md) | Condemns lot and docks standing. Works. |
| 5. Colony impact | [stage-5-colony-impact.md](stage-5-colony-impact.md) | Mites weaken colonies, honey and winter loss. Works. |
| 6. Sale | [stage-6-sale.md](stage-6-sale.md) | Condemned/held lots blocked; clean honey settles. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `treated` vs `mite-loaded` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable seasonal-treatment season** — resolved: `lotLens('mite-seasonality-farmer','treated','mite-loaded')` at `lifecycle-drivers-environmental.ts:898-905`. `committed-artifact`.
- **56-day withdrawal sale-block date not surfaced** — resolved: `get_bee_treatment_guard` now reports `withdrawalDaysRemaining`, `honeySaleBlocked`, `lotHoldActive` and `standingHit` (`tools/livestock/bees.ts:56-87`). `source-verified`.
- **Mites cosmetic / flat constant** — resolved: seasonal curve wired (`bees.ts:1119-1123`); probe `varroaSeasonFactor(190)=1` vs day 1 ≈0.081, peak gain 26×. `runtime-probed`.
- **Forced-treatment condemnation** — resolved (`operational-rule-helpers.ts:42-55,94-96`; `registry-livestock-bees-actions.ts:578-625`). `runtime-probed`.
