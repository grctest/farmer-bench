# Stage 5 - Effect on persisted state

**Verdict: Fully functional as an honest notice-only effect.** The real state change is the purchase-time `installGenerator`, not the Night effect.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847), generator case 833-843 |
| Effect is notice-only | Pass | source-verified | returns the same `state` with one note (833-843); message says so |
| Purchase installs power | Pass | source-verified | `installGenerator` from `buyAutomationAsset` (231-240); `power-system.ts:477-521` |
| Honest labelling | Pass | source-verified | `AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = 'notice_only'` (`automation-assets.ts:744`); `get_power_status` note (`operations.md` tool at `operations.ts:940`) and `get_automation_status` `assetEffects` (798) |
| Indirect seam named | Pass | source-verified | backup power (`powerAvailable`, `power-system.ts:236-245`), reserve alert (816-839) |
| Wear on outage night | Pass | source-verified | `carriedOutage` -> `didWork` -> `useAutomationAsset` (`automation.ts:204-222`) |

## Trace

Purchase -> `installGenerator` (20 kW, 200 L, autoTransfer true) -> outage -> `powerAvailable` serves automation load -> `advancePowerNight` burns 1 L/night at 20 kW (`generatorBurnForNight`, `power-system.ts:334-340`) -> fuel exhaustion notice (`OUTAGE_FUEL_EXHAUSTED`, 403-425) -> low reserve alert below 2 nights (816-839). Night effect: standby notice only.

## Note

The prompt's stage 5 wording ("`installGenerator(20 kW, 200 L)` is called" inside the effect) describes the purchase path, not the Night effect: the effect is notice-only and the install happens in `buyAutomationAsset`. No finding; recorded for accuracy.
