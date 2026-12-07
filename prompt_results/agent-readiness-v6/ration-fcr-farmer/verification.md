# Verification - ration-and-FCR farmer

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime behavior was **not re-probed**: no `bun test`, no check chain, no model provider, no
dispatcher probe (none authorized).

## What was verified (source-verified)

- `mix_tmr` registration, schema, machine gating, inventory debits and `tmrMix` persistence
  (`src/farmbench/tools/registry/inputs.ts:603-1190`).
- `feedLivestock` integer per-lot debits, short-lot rejection, reserve credit, feed seam persistence
  (`src/farmbench/tools/livestock/registry-livestock.ts:506-975`).
- `herdDiscipline` consumes `evaluateRation`, `rationSwitchPenalty`, `sizeWater`, `assessBunkSpace`
  (`src/farmbench/engine/livestock-husbandry.ts:288-532`).
- `heatIntakeFactor` and `thermalBandsForDay` have live tick consumers
  (`src/farmbench/engine/livestock-tick.ts:236`, `:838`).
- `rationSwitchPenalty` is a flat 7-day window, not a ramp
  (`src/farmbench/engine/livestock-ration.ts:460-472`).
- Sale gate parity across outlets (callers at `registry-livestock-sales.ts:833`,
  `registry-livestock.ts:1609`, `animal-care.ts:2306`, `foundation.ts:365`, `w3-read-tools.ts:428`).
- `manage_water` wrapper exists (`src/farmbench/tools/livestock/livestock.ts:142`).

## What was not verified

- A profitable 365-day feed-efficiency season, or comparison with pasture/forage (needs a probe).
- Actual weight gain, mortality, or economic delta under seed 42.
- Runtime dispatcher acceptance of every alias (source schema read only).

## rg / grep queries used

- `evaluateRation|thermalBandsForDay|heatIntakeFactor|sizeWater|rationSwitchPenalty|assessBunkSpace|assessFeedHazard`
  - located definitions and live callers.
- `feedLivestock|mix_tmr|rationId|bunkCmPerHead|transitionDays` - located the feed path and TMR builder.
- `herdId|herd_id` in `inputs.ts` - showed `herdId` is used only for the top-dress.
- `assessFeedHazard|feedHazardTrigger` - located hazard helpers.
- `repair_infrastructure_asset` - located the water-system recovery path.

## Evidence summary

| Class | Used |
|-------|------|
| source-verified | yes (all findings) |
| committed-artifact | only for economic framing |
| runtime-probed | no |
| historical | prior RF-01/RF-06/RF-07 notes treated as leads, re-checked |

## Not re-probed note

Source arithmetic can prove a defect (e.g. the double-debit loop) but cannot prove a dispatcher
path succeeds. No horizon impossibility was found.
