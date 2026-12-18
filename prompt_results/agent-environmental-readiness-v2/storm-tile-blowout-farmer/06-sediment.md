# Stage 6 — Sediment

Question: are erosion losses settled with real consequences?

## What works

- **source-verified** `src/farmbench/engine/tile-drainage.ts#waterwaySedimentLossKgHa`
  (`619-637`) prices sediment from rain, slope, waterway fraction and condition:
  `rain * slope * 2 * (1 - fraction*condition)`, capped at 5,000 kg/ha.
  `#waterwayConveyanceShare` (`362-366`) and `#waterwaySedimentLossForField` (`644-659`)
  reduce the loss by up to 25% as a maintained waterway carries more flow without gullying.
- **source-verified** `src/farmbench/engine/agronomy.ts:1508-1540` adds the waterway loss to
  the annual erosion rate for managed fields, converts the Night share, caps the soil-loss
  fraction at 0.002, and applies a real soil debit through `applyErosionSoilDebit`
  (`src/farmbench/engine/soil.ts:1481-1547`): N, P, K, organic matter and active organic N
  leave the field.
- **source-verified** the stored `erosionLossKgHa` feeds `soilMemoryYieldFactor`
  (`src/farmbench/engine/yield.ts:377-386`), cutting yield up to 15%, so erosion is not just a
  notice.
- **source-verified** the debit is bounded, so one storm cannot erase the field.
- **source-verified** the agent can read sediment back (`get_drainage_risk`'s
  `sedimentLossKgHa`, `get_erosion_status`); F6 is resolved.

## Gaps

- **source-verified** unit mismatch: the per-tick waterway event loss is added to an annual
  rate and then divided by 365, shrinking it 365× (N2, `agronomy.ts:1524-1531`).
- **source-verified** the waterway is unreachable: `waterwayFraction` is always 0, so
  `exposure` is always 1 and `waterwayCondition` never changes the loss; in shipped play
  `wetSpotFraction` is also always 0 (N1). A blowout's waterway cut is therefore cosmetic,
  and `repairTileBlowout` never restores it anyway (F1).
- **source-verified** there is no downstream consequence of the sediment mass on this path
  (no ditch contamination or complaint); yard-runoff routing is a separate opt-in seam
  (`automation.ts#DrainageContainmentInput`) and the default Night path is contained.
- **source-verified** `get_erosion_status` labels the annual rate as "season soil loss", and
  `get_drainage_risk` quotes sediment from daily rain rather than the quarter-day runoff basis
  used in settlement (N4).

## Fix

- Split the annual rate from the event loss before the Night debit (N2).
- Initialise a real waterway fraction and restore it on repair (N1, F1).
- Optionally route a share of the sediment into the ditch-contamination path.
