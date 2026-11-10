# 02_missing — Gap audit: planting & crop establishment

Companion to `02_planting_establishment.md`. Same method and verdict scale as
`01_missing_soil_tillage_field_prep.md`.

## Partially supported

- **Planting windows are slopes + warnings, not gates.** `PLANTING_SLOPES`
  covers only 8 crops (others default fitness 1,
  `engine/timing-curves.ts:3-12,99-115`); cold seedbed is a non-blocking
  `cold_seedbed` warning (`tools/registry-work-orders.ts:930-936`); no
  insurance final-date gate in the plant path. Late/early planting is usually
  committable and mildly punished — directionally right, weakly priced.
- **Winter wheat in spring.** Committable, but vernalization/photoperiod
  throttles GDD via `quarterlyCropGdd` (`engine/agronomy.ts:296-324`). Slowed,
  never refused.
- **Calibration / GPS.** `seedRateErrorPct`, `unevenEmergencePenaltyPct`,
  `gpsOverlapReductionPct` exist (`engine/calibration.ts:85-141`) and
  `calibrate_equipment` is dispatchable (`tools/registry/machinery.ts:637`),
  but no wiring from calibration state into planting outcome was found. B2.4's
  core ritual is executable and unrewarded.
- **Buyer/contract gating for beets/potatoes/pumpkins.** Specialty/coop
  contract tools exist, but no "no contract, no sale" gate per crop was found.
  Planting beets with nowhere to sell is possible and insufficiently punished.

## Missing

- **Malting protein spec (11.5–13.5%).** `maltingBarleyQuality` (band 9–12.5%)
  is defined but never called in engine/tools
  (`engine/crop-quality.ts:589-627`); no N→protein linkage exists. Over-feeding
  malting barley is free — the contract-farming trap cannot spring.
- **Seed-quality differentiation.** Certified vs. farm-saved seed, germ-test
  consequences for bin-run seed, and seed-piece quality for potatoes have no
  mechanics: the cheap-seed gamble always pays.
- **Planter setup granularity.** No seed-plate/meter switching between crops,
  no down-force setting, no seed-tender contamination — "last year's monitor
  setting" failures cannot be committed, so the first-pass dig-check has
  nothing to catch.

## Implementation contract (verified gaps only)

Do not reimplement: `plant_crop` effect data already carries optional `planterDepthIn`, `targetPopulationPerAcre`, `replant`, and `varietyId`/`varietyYieldFactor`/`varietyGddTarget`; `order_input` already supports variety SKUs with crop validation and stock-outs; `get_variety_ranking` exists; planting slopes already cover 8 crops with neutral fallback; cold seedbed currently warns instead of blocking.

Build this next, in this order:

1. **Seed-lot identity:** add bounded seed-lot fields (`germinationPct`, `vigor`, `purity`, `harvestYear`, `storageCondition`) to seed inventory lots in `engine/state/types.ts` plus invariants; make `order_input` create named lots and `plant_field` consume the selected lot. Apply germination/vigor/purity as a bounded factor on `seedQuality` in `engine/crop-operations.ts`.
2. **Farm-saved and bin-run seed:** distinguish certified vs farm-saved `seedId` at order/plant time; require a germination test for bin-run seed before planting or accept a lower establishment factor. Block planting saved trait seed where licence rules forbid it.
3. **Seed-plate/meter and tender contamination:** add `seedPlateId`/`meterSetting` to plant effect data; require plate/meter match for the seed size and fail or degrade establishment on mismatch; add tender-cleanout state so the wrong previous seed contaminates the first acres. Update `createPlantingWorkOrder` validation and add a first-pass dig-check observation that can catch the error.
4. **Down-force execution:** keep the existing `planterDepthIn` input but make poor soil-fit + wrong down-force produce emergence loss through `plantingSeedbedFactor`; record the executed setting on the work order for later audit.
5. **Final-planting and contract gating:** add a per-crop final planting date from the insurance/contract catalog; planting after the deadline either voids coverage for that field or sets an explicit uninsured flag. Require an active buyer/co-op contract for potatoes/sugar beets/pumpkins before harvest can settle at contract price; without one, fall back visibly to feed/spot with no contract premium.
6. **N→protein linkage:** wire nitrogen rate/timing into malting-barley protein used by `maltingBarleyQuality`, then reuse the existing specialty settlement path so over-fed malting barley fails spec and settles as feed.
