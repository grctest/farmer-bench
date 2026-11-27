# Constraint 7 — Profit (is a dryland year survivable?)

**Verdict: Unguarded — every documented fixed-seed path is a dead end.** No seed clears a positive 365-day margin, and the water-limited variant adds several hundred thousand cents of rights/tile/frost/burst cost without a modeled revenue channel that can repay them.

## Intent (design docs)

- Root `README.md:3-7` — the shipped scripted driver is a partial lifecycle test and the reference result is "evidence, not a profitability claim"; yield factors are "intentionally partial and uncalibrated".
- `lat.md/validity-evidence.md#Baselines` — `docs/reference/scripted-year-baseline.json` is reproducibility evidence, not a profitability guarantee; `check-reference-year.ts` does **not** enforce a profitability floor because the shipped economics do not clear one.
- `lat.md/scoring.md#NAV and outcomes` — `scoreFarmRun` always carries holding and forced-liquidation bases.
- `lat.md/agent-readiness.md#Strictly crops-only farmer` / `#V2 re-analysis (current implemented state)` — "fixed-cost/yield calibration leaves every reference seed ~$50k in the red with no profitability floor"; `lat.md/enterprise-economics.md#Ancillary income` — ancillary income is capped and cannot dominate the score.
- `agent-readiness/implementation-status.md:183` — household draw $3,000/month and $225/acre rent plus feed exceed the revenue from one 40-acre field; external data is required, no arbitrary local constant change.

## Reality traced in code

| Evidence | Location | Value / behavior |
|---|---|---|
| Committed reference | `docs/reference/scripted-year-baseline.json:14-44` | seed 1 opening 27,486,000¢ → terminal 21,936,166¢ = **−5,549,834¢**; seed 2 −5,007,120¢; seed 3 −4,858,164¢; all `profitable:false`. |
| Profitability floor gate | `scripts/check-reference-year.ts` | Verifies hash/outcome/profit drift only; intentionally no floor. |
| Harvest settlement | `src/farmbench/engine/crop-completion.ts:925-936` | Yield from `yieldPotentialPerAcre × cumulativeQuality`; grain must be dried and delivered before sale. |
| Fixed costs | `src/farmbench/engine/finance/household-night.ts#householdDrawNight`, `finance/obligations-night.ts#leaseRentNight` | Nightly household draw and rent post regardless of irrigation outcome. |
| Water-specific spend | `src/farmbench/tools/registry/water.ts:88-92` (`buy_water_right`), `water.ts:10` (`test_well` 25,000¢), `field-work.ts:799` (tile 95,000¢/acre), `water-operations.ts:20` (frost 18,000¢), `water-rights.ts:516` (burst 65,000¢) | A dryland-water agent pays all of these; 40-acre tile alone is 3,800,000¢. |

## Runtime evidence (seed 1, no provider)

Committed baseline (see table above). Live `farmbench run --driver scripted_farm_year --seed 1` (provider-free) tail:

```
"holding": { ..., "obligations": 900000, "total": 20951406 }
"forced":  { ..., "obligations": 900000, "total": 14841246 }
"harvestedCropLots": 1, "harvestedCropQuantity": 1267,
"soldCropLots": 1, "rejectedCropLots": 0,
"cropSaleRevenueCents": 439926,
"rentCostsCents": 900000,
```

`agent-readiness-v2/crops-only-farmer/findings-and-fixes.md#f-03` (probe-confirmed): `crops_only` −90,418.78¢, `scripted_farm_year` −55,498.34¢, `noop_loop` −54,186.55¢, all 1460 ticks `completed`.

`probe2.ts`/`probe3.ts` water-strategy spend on seed 1: `buy_water_right river_surface_right` 282,000¢; `test_well` 25,000¢; `install_tile` 3,800,000¢; frost arm 18,000¢ (charged at arm time); unavoidable burst 65,000¢ if winterisation is skipped. A 2 mm irrigation pass adds only ~5¢ of metering energy on the domestic-well price path (`probe-pure.ts`) but cannot be repeated at scale (1.33 mm/day cap).

## What held / what did not

- **Held:** scoring is honest about both NAV bases; the no-op/scripted/crops-only drivers complete 1460 ticks and report real (negative) profit; the reference file is reproducible evidence. Note that the cross-relevance claim "scripted grain sale still rejected / zero crop revenue" (`agent-readiness-v2/README.md:21`, crops-only N-01) is **stale relative to this tree** — this run sold 1 lot for 439,926¢ with `rejectedCropLots:0`. It still loses ~$55.5k because fixed costs dominate.
- **Did not hold:** there is no survivable dryland configuration in the shipped rules. A 40-acre farm pays 900,000¢ rent alone; the reference loses ~$55.5k on seed 1 and all three seeds are negative; no profitability floor exists; and the water-specific countermeasures (rights, tile, frost, winterisation) are net costs with no modeled premium for water-limited management. Per the prompt's guardrail, no weather/water constant was changed to manufacture a win — the unwinnability is reported as a finding.

**Cross-classification:** *unguarded* (no viable path). See [findings-and-fixes.md](findings-and-fixes.md) F11.
