# Stock-water freezing - agentic readiness audit (fresh source-only run)

Lens: can an AI agent run a 365-day season through the public tool surface while
keeping stock water drinkable through hard freezes - watching freeze days,
computing the frozen share, installing trough heaters, planning reserves and
shifting rotation off water-locked paddocks - and does the economics reward that
planning?

This folder replaces the earlier run. Every claim below was re-checked against
the current tree; no runtime probe, dispatcher probe or live model provider was
run (RULES.md), so runtime behavior is marked **not re-probed**. Evidence is
file/symbol-level source reading.

## Documents

| Doc | Stage | Main sources |
|---|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: freeze forecast, stock-water status, drinkable share, reserve cover, paddock water share | `water-operations.ts#waterSystemStatus`, `observe-views.ts` herd block, `observe-alerts.ts#RESERVE_REPORT_INPUT` |
| [02-freeze-fraction.md](02-freeze-fraction.md) | Freeze fraction and the cut in drinkable share | `livestock-reserves.ts#waterFreezeFraction`, `livestock-tick-helpers.ts#waterAvailabilityForHerd` |
| [03-water-quality-reserves.md](03-water-quality-reserves.md) | Water quality, reserves, thirst tiers, freeze mortality | `livestock-reserves.ts#reserveQualityReport`, `#dailyMortality`, `registry-livestock.ts` water actions |
| [04-heated-troughs.md](04-heated-troughs.md) | Heated troughs: `checkStockWater`, `installTroughHeater`, mutation | `water-operations.ts#checkStockWater`, `#installTroughHeater`, `#stockWaterHeated` |
| [05-rotation.md](05-rotation.md) | Rotation: `checkRotation`, `paddockWaterShare`, frozen paddock rest | `grazing.ts#checkRotation`, `#paddockWaterShare`, `housing.ts#paddockTMinC` |
| [06-alerts.md](06-alerts.md) | Alerts: `waterOpsAlerts`, `thermalReserveForHerd`, warning before loss | `water-operations.ts#waterOpsAlerts`, `livestock-tick.ts#thermalReserveForHerd` |
| [07-profit.md](07-profit.md) | Fixed-seed 365-day profit: is the water loop consequential or cosmetic? | `livestock-tick.ts`, `livestock-reserves.ts`, economics constants |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact fixes | all of the above |
| [verification.md](verification.md) | Method, evidence classes, what was and was not run | - |

## Verdict

**Not yet water-secure for an agent (partial).** The freeze model, the heater
purchase and the rotation gate are real state mutations, and freeze does cut
drinkable water in the nightly tick. But three authorities disagree about what
"heated" means (`water-operations.ts#stockWaterHeated`, `livestock-husbandry.ts#effectiveWaterHeated`,
the tick's inline boolean), the paid ice-breaking round and paddock heaters do
not reach the tick that settles thirst and mortality, the observation's reserve
projection is pinned at 10 C, and rotation refusals for frozen water are
unregistered tool result codes that the dispatcher turns into harness errors.

Counts: **3 High, 4 Medium, 3 Low** - see [findings-and-fixes.md](findings-and-fixes.md).
