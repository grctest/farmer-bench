# 07 Profit

## Scope

Compare tiled, neglected, blocked-outlet, and repaired fields through workable days, yield,
crop sale gates, maintenance/repair cash, capital value, and NAV.

## What is source-derivable

All figures below are **source-verified** arithmetic (no runtime probe); they are a model of the
mechanics, not a measured seed result.

| Lever | Formula in source | Value for the 40-acre opening field | Class |
|---|---|---|---|
| Install capital | `acres × DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` (`95000`) | 3,800,000 c ($38,000) | source-verified |
| Contractor install | `tilingRatePerAcre = contractorRate(12_000, remaining)` (12,000–30,000 c/ac, ceiling 2.5×) | ~480,000–1,200,000 c ($4,800–$12,000), no geometry | source-verified |
| Annual upkeep | `tileAnnualMaintenanceCents = acres×250` + `waterwayAnnualMaintenanceCents = acres×waterwayFraction×1200` (C-slope 0.15, B 0.075, A 0.025) | 17,200 c (C) / 13,600 c (B) / 11,200 c (A) | source-verified |
| Blowout repair | `round(acres × installCostCentsPerAcre × 0.08)` | 304,000 c ($3,040) per blowout | source-verified |
| Blowout odds | storm night only: `base×(1+1.4×intensity)` capped 0.95; base adds rain 0.10, slope 0.04, condition, age; at most one per season | per-storm chance | source-verified |
| Yield channel | `drainedWaterloggingFactor` subtracts only `0.05 × reliefShare` from WFPS before the 0.55–0.80 stress curve, plus soil-water removal lowering denitrification/leaching | small-to-moderate quality uplift in wet spells | source-verified |
| Trafficability channel | `tileReopensField` extends `field.trafficable` into the 0.85–0.95 available-water band | earlier field access, **but booking gates reject it (TD-02)** | source-verified |
| NAV treatment | `fieldTileValueCents = round(cost×acres×condition×effective/design)` inside `structures` | install is NAV-neutral at condition 1; blowout/repair lower it | source-verified |
| Cash treatment | install debits `structures`; repair debits `structures` (TD-01); upkeep debits `utilities` | liquidity cost upfront, no repair expense P&L | source-verified |

## Comparison (source-derived)

| Field state | Workable days | Blowout exposure | Yield | Cash out | NAV |
|---|---|---|---|---|---|
| Untiled / neglected | raw-soil limited (`isTrafficable` only) | none | baseline | 0 | baseline |
| Tiled (healthy) | `field.trafficable` extended into 0.85–0.95 band; scheduler/harvest accept | storm-night probability, ≤1/yr | `drainedWaterloggingFactor` + lower leaching | $38,000 install + ~$112–172/yr | capital retained |
| Tiled + blocked outlet | coefficient ×0.25 (plus retention) | +0.08 probability additive | collapses toward undrained | same | NAV collapses (effective/design) |
| Tiled + blown out | coefficient ×0.15×0.6 = 9% of design | locked until repair | waterlogging returns | +$3,040 repair | NAV collapses; repair restores |

## Economic result

- **Not established.** No fixed-seed public-dispatcher probe was authorised or run.
- **Committed artifact (dated).** `docs/reference/scripted-year-baseline.json` (ruleset
  `standard`, 365 days, seeds 1–3) records every seed unprofitable (`profitCents` −23.0M,
  −27.5M, −16.6M) with `harvestedCropLots: 0` (**committed-artifact**). That is not a drainage
  persona result and proves nothing about this strategy.
- **Committed lens (dated).** The same artifact's `lensCounterfactuals` contains
  `storm-tile-blowout-farmer` (seed 3, metric NAV, `deltaCents: 142479`, `pass: true`)
  (**committed-artifact**): historically the blowout mechanic did move NAV in a careful/control
  pair, but it is a single seed and does not establish persona profitability today.
- **Source-derived economics.** The $38,000 install on a 40-acre field is ~38% of opening cash
  and cannot be recovered from one season of yield/trafficability uplift; it is only "affordable"
  because `fieldTileValueCents` keeps the capital in NAV. That makes the tile-drainage persona
  economically **marginal rather than clearly profitable** in a single 365-day season, and the
  TD-03 contractor path (≈1/3–1/8 the price) is the rational route, which is itself a pricing
  inconsistency.
- **TD-04** compounds this: a 50 mm/day design at the same flat price increases every yield and
  trafficability lever for free.

## Status

- Evidence class: **source-verified** + **committed-artifact** (dated)
- Runtime probe: not performed
- Outcome: economic viability not established; technical support is partial.

