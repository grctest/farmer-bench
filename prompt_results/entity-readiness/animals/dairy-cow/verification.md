# Verification - dairy cow

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Caps: dairy 6-40, housing 40.
- Tank ladder: target 3C, safe max 4C, full dump 9C, +3C/tick rise, 1.5C recovery, ambient 20C (`src/farmbench/engine/dairy-operations.ts`); dump share consumed by `milkAndBlock` and `productUnitsPerHead`.
- Mastitis hazard 0.004 (2x) / 0.008 (3x) in `livestock-tick.ts` and `livestock-cohorts.ts`.
- `dairyDryOffDue` (day 245) live in production; `shouldDryOff` default (305) used by the alert - mismatch confirmed.
- `woodLactationYieldLbPerDay`, `milkAndBlock`, `milkSccDiscountFactor` -> `milkSettlementMultiplier` (single table); `livestock-depth.ts#sccDiscountFactor` delegates.
- Dairy HPAI milk hold: `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays = 14`, `applyDairyHpaiMilkHold`.
- Breeding window 450 d / BCS 2.5 / 283 d; growth 40/180/600/680 kg, 730 d, FCR 6.5, lifespan 2,190.
- `headWeightedTankTempC` has an in-module caller at line 379; no external caller was found.

## Not verified

- `sire-dairy-001` genetics row (filesystem I/O errors).
- The live reachability of the tank-temp helper's caller.
- Runtime behaviour and profitability (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-read every report file and re-derived the material claims from current source; no runtime probe (not authorized; runtime not re-probed).

Re-verified (source-verified):

- DC-01: `observe-alerts.ts:1728` (`shouldDryOff` default 0 -> 305) vs production stop `livestock-tick-helpers.ts:511` (`dairyDryOffDue` -> 245) vs the breeding pin `livestock-breeding.ts:275-281`.
- DC-F02: calving returns `daysSinceBirth: 0` (`livestock-breeding.ts:334`), read by the dairy cull at `livestock-cohorts.ts:1601`.
- DC-02: one live SCC settlement chain - `dairy-operations.ts:1036-1043`, `livestock-depth.ts:341-342`, `milkSettlementMultiplier` at `dairy-operations.ts:1089-1134`.
- DC-F03: `createLivestockSystem` exists as the tick system (`livestock.ts:368`, `systems.ts:194`); acquisition is `buyLivestock` (`registry-livestock-sales.ts:1677`).
- DC-F04: `headWeightedTankTempC` is reached through `bulkTankObservation` from `observe.ts:309,557`, `observe-views.ts:2653,2676,3667`, `registry-livestock-sales.ts:819` and `animal-care.ts:1961`.
- DC-F06: `genetics.json:5-22` has the row; dairy merit path `livestock-genetics.ts:814-826,836-859` and `selectionIndex` at `:238-253`.
- Supporting constants re-read: tank ladder `dairy-operations.ts:183-193`; dry-off `calibrated-livestock.ts:318-327`; mastitis 0.004/0.008 `livestock-tick.ts:1061`, `livestock-cohorts.ts:1183`; growth/FCR `livestock-growth.ts:111-122`; breeding window `livestock-breeding.ts:42-46`; catalog row `animals.json:114-131`.

Not re-verifiable from source: second-lactation durability, profitability, and any dispatcher path (no probe).

Grep/read queries used: `dairyDryOffDue|shouldDryOff|DAIRY_DRY_OFF_LACTATION_DAY`, `headWeightedTankTempC`, `bulkTankObservation`, `milkSccDiscountFactor|sccDiscountFactor|milkSettlementMultiplier`, `advanceHerdGestation`, `sire-dairy-001`, `SPECIES_ID_ALIASES`; direct reads of `dairy-operations.ts`, `calibrated-livestock.ts`, `livestock-breeding.ts`, `observe-alerts.ts`, `livestock-tick-helpers.ts`, `livestock-tick.ts`, `livestock-genetics.ts`, `genetics.json`, `animals.json`.

Evidence-class summary: all enhancement claims source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
