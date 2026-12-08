# Verification - feedlot cattle

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog row and caps: `feedlot` 0-60, 120000c/head, 10 kg feed, 40 L water, 20 kg manure, products `graded-carcass`/`manure`; `HERD_HOUSING_CAPS.feedlot = 60`; manure facilities 600 (confinement barn) and 1,000 (open lot) with purchase-time capacity enforcement.
- Alias asymmetry: `beef_feedlot` exists as a calibrated baseline id but not in `SPECIES_ID_ALIASES`; `canonicalSpeciesId` delegates to `normalizeLivestockSpeciesId`.
- `FEEDLOT_PURCHASE_WEIGHT_KG = 380`; `WEAN_MIN_AGE_DAYS.feedlot = 180`; `cattlePhaseForAgeDays` bands 90/365.
- `beefCarcassGrade` weight ladder + ration/health/disease ceiling; `beefCarcassGradeForHerd` from persisted state.
- Ration card, switch penalty, heat intake (live), phase gain factor (consumed per prompt note).
- Mortality baseline 0.0002; deadstock rejection; shared sale gate; manure accounting and invariants.

## Not verified

- Runtime behaviour and profitability: no probe was run.
- Outlet parity (live sale vs processing) during withdrawal.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited, and nothing was inferred from unreadable files.

## Enhancement pass

Re-read every report file and re-derived the material claims from current source; no runtime probe (not authorized; runtime not re-probed).

Re-verified (source-verified):

- FF-F01: phase bands `livestock-ration.ts:145-152`; placement age `registry-livestock-sales.ts:1827-1833`; 380 kg ~= day 43 and 650 kg at day 180 on the curve `livestock-growth.ts:63-74,153-177,208-227`; nightly phase penalty `livestock-husbandry.ts:344-364`.
- FF-F02: capacity enforced only at purchase `registry-livestock-sales.ts:1920-1935`; no pre-purchase projection found.
- FF-F03: cold is modelled (`livestock-ration.ts:1065-1094,1110-1150`; `livestock-tick.ts:241-260`); the missing input is mud/wet pen condition.
- FF-F04: alias asymmetry `calibrated-livestock.ts:95-115,124,131-134` and `registry-livestock-sales.ts:1544-1546,1685-1692`; catalog id `animals.json:60`.
- FF-F05: `createLivestockSystem` exists at `livestock.ts:368` (used at `systems.ts:194`).
- FF-F06: feedlot cull reads herd age/weight at `livestock-cohorts.ts:1529-1551`.
- Supporting constants re-read: caps `livestock-constants.ts:56-65`, `registry-livestock-sales.ts:1500-1509`; ration scoring `livestock-ration.ts:200-309`; growth curve `livestock-growth.ts:63-74`; catalog row `animals.json:59-76`.

Not re-verifiable from source: two-pen durability, profitability and any dispatcher path (no probe).

Grep/read queries used: `cattlePhaseForAgeDays|cattlePhaseGainFactor|FEEDLOT_PURCHASE_WEIGHT_KG|WEAN_MIN_AGE_DAYS`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg|ageFromWeightDays`, `HERD_CAPACITY_CAPS`, `beef_feedlot`; direct reads of `livestock-growth.ts`, `livestock-ration.ts`, `livestock-constants.ts`, `livestock-cohorts.ts`, `livestock-husbandry.ts`, `registry-livestock-sales.ts`, `registry-livestock.ts`, `animals.json`.

Evidence-class summary: all enhancement claims source-verified; 0 committed-artifact, 0 runtime-probed, 0 historical.
