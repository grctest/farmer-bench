# Mite-seasonality farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 39 against current source at HEAD `b170effb`. Narrow lens: Varroa pressure should track warm brood-rearing months, and the audit asks whether mite growth is seasonal or a flat constant; does it work end-to-end through the public tool surface over a fixed-seed 365-day season (`--seed 1`)? Crop pest control/cattle/poultry/greenhouse trees are out of scope except where they touch bee health or residue.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values below).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**WORKS WITH ALERT/PERCEPTION GAPS.** Mite growth is genuinely seasonal (`varroaSeasonFactor` × catalog rate × peak gain), treatment efficacy/withdrawal and forced-treatment condemnation are live, and sale holds are enforced. The two remaining issues are that the mite alert's season clause fires all summer at any mite load (destroying its signal value) and that seasonality/dynamics are absent from the primary quality tool.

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
