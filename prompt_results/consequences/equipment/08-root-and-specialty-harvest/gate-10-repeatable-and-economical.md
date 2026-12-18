# Gate 10 - Repeatable and economical

Scope: a second season must terminate without harness faults, guards must fail
safely, and the cost of supporting the asset must be reported separately from
whether the enterprise is economically viable.

## Repeatability (source-derived)

| Check | Evidence |
|---|---|
| A second crop year reuses the same machine | Machines persist in `state.machinery.machines`; `duplicateEquipmentAcquisition` (`machinery.ts:593`) forbids a second unit, so the same unit is the only unit |
| Degraded machine remains usable | Condition/repair paths persist; `machineWorkRateFactor` slows it (`machinery.ts:375`); `machineGrounded` blocks below `GROUNDED_CONDITION` until repaired (`:722`) |
| Flower cycle renews | `flowerCutCycleForYear` resets the cut counter at year boundary (`phenology.ts:381`) |
| Cellar/cooler carry over | Structure records and lot storage quality persist (`structures`, `storageQuality`) |
| Guards fail safely | `buy_machine` refusals (`LEAD_TIME_EXCEEDS_HORIZON`, `OUTSIDE_LIFTING_WINDOW`, `LEAD_TIME_AFTER_PLANTING_WINDOW`, `TIER_NOT_QUALIFIED`) return the original state; harvest refusals keep the stand; `COOLING_REQUIRED` queues instead of harvesting; cut-labour refusal mints no lot (`crop-completion.ts:1518-1541`) |
| No unbounded state | Lots drop at zero quantity; machine records are finite; fire/spill/repair records are once-keyed; work orders are terminal |

A 730-day run is admitted by the CLI (`--years` bounded 1..100). Whether it
terminates without a harness fault cannot be asserted without running it; no
runtime was re-probed for this audit.

## Support cost vs economic result

Costs are catalog/source constants (cents). Revenue ceilings use the catalog
price and yield ceiling without quality or stress haircuts, so they are upper
bounds, not expectations.

| Asset | Support cost | Upper-bound gross per 40 acres | Separation |
|---|---|---|---|
| `potato_harvester_2row` | 6,800,000c new (3,570,000c used) + T2 cert exam + 150 hp tractor (opening) + fuel/wear/repair + storage | 550 cwt/ac x 40 ac x 1,200c/cwt = 26,400,000c | Potentially viable even after quality haircuts; capital is the barrier |
| `beet_defoliator_lifter` | 8,500,000c lifter + 16,000,000c 300 hp tractor + T3 cert + fuel/wear/repair + clamp storage | 35 t/ac x 40 ac x 4,800c/t = 6,720,000c | Upper-bound gross is far below the 24,500,000c equipment; viability depends on far more acres or credit |
| `flower_cutter` | 850,000c cutter + 400,000c cooler + 900c/day energy + 200c/day handling + 4-person cut crew wages + gloves PPE | 12,000 bunch/ac x 40 ac x 650c/bunch = 312,000,000c (theoretical ceiling; 4 cuts and demand/grade bound it hard) | Cheapest support cost; the annual florist demand cap (120-480 bunches) is tiny relative to the channel capacity (2,400 bunches/day), so revenue is channel-bound, not demand-bound |

The beet arithmetic is the clearest separation: the support assets cost more
than four times the best-case gross of a 40-acre beet crop, so technical
functionality does not imply economic viability.

## Findings

- **F-08-13 (Medium):** `settle_florist_demand` is capped at 120-480
  bunches/year per crop while `sell_direct` can move up to the channel capacity
  (2,400 bunches/day), so the annual demand model is economically negligible
  and can be bypassed. Either the direct florist channel should consume the
  same headroom or the two outlets should be documented as different buyers.
- **F-08-09 (Low):** standalone custom-hire window quote view unreachable
  (see gate 7); the cover quote is still visible on shop job data.

## Gate verdict

**Partially passes.** Reuse and persistence are sound and the guards fail
safely. Second-season termination is not runtime-verified. Economically the
three assets separate sharply: flower support is cheap but channel-bound,
potato is capital-heavy but potentially viable, beet is structurally
credit-dependent.
