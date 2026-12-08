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

## Enhancement pass

**Re-verified (source-verified):**

- RF-49-A: `abrupt = rationChanged && transitionDays < 7` (`registry-livestock.ts:682`), the stamp
  at `:961-966`, and the flat seven-day window in `rationSwitchPenalty`
  (`livestock-ration.ts:460-472`) consumed at `livestock-husbandry.ts:365-380`.
- RF-49-B: `components` built from the carrier lot plus caller list (`registry-livestock.ts:587`),
  `persistedMix` used only for scoring (`:594-600`), and the debit loop (`:823-869`).
- RF-49-C: `FEED_COMPOSITION_CATALOG` still has only `mineral-mix` and `sheep-mineral`
  (`livestock-ration.ts:346-365`), read by `feedHazardFromCatalog` (`:367-382`).
- RF-49-D: corrected - `phaseGainFactor` and `expectedFeedPhase` are returned at
  `registry-livestock.ts:1072-1074`; the full-reserve credit is deliberate (`:816-818`).
- RF-49-E: `mix_tmr` entry at `inputs.ts:606` has no `available` predicate; `herdId` is used only
  for the dairy top-dress (`:1131-1155`).
- NEW-01: `rationChanged` compares the carrier label against the persisted ingredient list
  (`registry-livestock.ts:664-674`, `:948-966`).
- NEW-02: grain inclusion is label-based (`registry-livestock.ts:796-808`) although the TMR lot
  persists `grainSharePct` (`inputs.ts:1109`, `:1113`); `sortingWastePct` caps at 0.25
  (`livestock-ration.ts:775-781`).

**Stale references corrected (report-level, not source defects):** the sale-gate caller list in
stage 6 now resolves to `registry-livestock-sales.ts:363`, `:1257`; `registry-livestock.ts:2599`;
`animal-care.ts:1293`; `markets.ts:1419`; `registry-livestock-depth.ts:283`, `:517`. The cited
`:833`, `:1609`, `animal-care.ts:2306`, `foundation.ts:365` and `w3-read-tools.ts:428` no longer
contain `livestockSaleGate`.

**What could not be re-verified:** the 365-day feed-efficiency economics, actual gain/mortality,
and dispatcher acceptance of every alias - runtime was not re-probed (no probe authorized).

**Queries used:** `grep` for `rationSwitchPenalty|transitionDays|abrupt`,
`FEED_COMPOSITION_CATALOG|feedHazardFromCatalog|assessFeedHazard`, `phaseGainFactor|gainCreditedKg`,
`mix_tmr|tmrMix|tmr-ration`, `lastChangeOrdinal`, `livestockSaleGate`, `herdDiscipline|advanceHerdForTick`,
`grainSharePct`, `components` in `inputs.ts`; direct reads of `livestock-ration.ts:330-509`,
`registry-livestock.ts:540-1099`, `inputs.ts:598-657`, `:1000-1191`, `livestock-husbandry.ts:340-419`.

**Evidence classes:** source-verified for all original findings and both new findings;
committed-artifact only for economic framing; runtime-probed: none; historical: none newly relied on.
