# Stage 5 — Pollination contracts (drought-heat-at-bloom farmer)

**Purpose.** Does heat-scaled pollination actually reduce settlement on active contracts?

## What works

Contract settlement (`bees.ts:1459-1600`) computes `forage = forageIndex({...wx, blooming:true, smokeIndex, droughtSeverity})` (`:1522-1530`), scales it to `forageScale = clamp(0.4,1,forage)`, then `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage` (`:1531-1536`) and `settlementCents = round(feeCentsPerHive * fulfilledColonies * feeFactor)` (`:1538-1547`). Because `forageIndex` applies the bloom temperature band (tMax > 35 °C → tempScore 0.2; `apiary-quality.ts:381-387`), extreme heat at settlement cuts the fee. Drought severity also flows in (stage 3). A heat-killed stand fails the flowering check and collapses settlement to the booking fee. The basis is published in `deliveryBasis` (`bees.ts:1559-1566`). `source-verified`; `lat.md/livestock.md#Pollination booking-fee fallback`.

## What is broken / missing

No open finding specific to settlement scaling. The heat response at settlement is indirect (through `forageIndex`'s generic temperature band) rather than the crop-specific `floweringHeatYieldFactor` band; that is a calibration refinement, not a dead path. The `manage_bees action:forage` advisory still omits drought (F34-05), so an agent previewing forage before accepting a contract can get an optimistic index.

## How to fix

After F34-05 lands, reuse `forageIndexForState` in both the contract preview and settlement; optionally feed the crop-specific flowering heat factor into `feeFactor` for fields whose stand is in anthesis.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Heat-scaled forage docks settlement via `forageScale`. Works. Governing symbols re-verified in `src/`: `HEAT_DOME_REQUIRED_HOT_DAYS`, `DROUGHT_DEARTH_SEVERITY`, `WET_REGIME_PROBABILITY_MULTIPLIER`. Leading caveat: [High] the 35 C corn flowering-heat threshold is still above the audit seeds' peak tMax and drought desiccation floors at 0.30/0.44.
