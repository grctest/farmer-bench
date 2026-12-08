# Potato (`potato`) - individual-entity readiness audit

- **Entity:** `potato` ("Potatoes"), field crop.
- **Prompt:** `prompts/plan-prompt/crops-12-potato.md`
- **Evidence base:** source-only against the current tree at `/workspace/farmer-bench`. No runtime probe was authorised or performed. Every runtime claim is marked **not re-probed**.
- **Ruleset / horizon / seed:** `realism_v1` intent from `lat.md`, 365-day phase clock. No fixed seed was executed; no profitability is asserted from any seed.

## Overall verdict

**Partially functional.**

- **Technical support:** the potato crop is catalogued, plantable through the shared agronomy path, growable, harvestable through the crop-scoped harvester, storable in a root cellar, and saleable by grade. Several potato-specific mechanics are live (late-blight pressure, cure/storability grading, excess-N haircut, blight spray window, mandatory next-season plow, stone/bruise dockage). Gaps remain in the cure process (a grade input, not a clock), a warm-lift storage rejection, and advisory-only outlet refusal.
- **Economic viability:** **not established.** The catalog reference is 550 cwt/ac x 1,200 c/cwt = a large paper gross. Grade downgrade, blight, 1-12%/30-day storage loss and the plow duty all move the realised number downward, but no fixed-seed run was executed to measure profit.

## Stage matrix

| Stage | Verdict | Notes |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional (technical) | `potato.json` loads; `potato` in `SPECIALTY_CROP_IDS`; `get_crop_guide`/`get_field_status` expose it. Pollination claim drifts (PT-04). |
| 02 Site and soil | Fully functional (technical) | Soil class, pH, trafficability, compaction, stone read; rotation interval 3 warned + priced; plow obligation live. |
| 03 Nutrition | Fully functional (technical) | N reference 200 lb/ac; uptake beta curve, Liebig min, burn, harvest export settle. |
| 04 Weather and climate | Fully functional (technical) | GDD 7.2/29, 1,350 C-days; crusting, water stress, blight pressure, spray window live. |
| 05 Management practices | Fully functional (technical) | Crop-scoped planter/harvester enforced via `headerCoversCrop`; blocked work recoverable. |
| 06 Planting calendar | Fully functional (technical) | Mar 25-May 5, optimum Apr 5-25, 7.2 C gate, day-140 void factor, replant trigger. |
| 07 Growth and monitoring | Partially functional | Stand advances; `get_field_status` publishes stage/blight/cure forecast. Cure not a clock (PT-02). |
| 08 Harvest timing | Fully functional (technical) | Aug 15-Oct 15; moisture coupling; early-lift grade caps; forecast published. |
| 09 Harvest execution and grading | Fully functional (technical) | `potato_harvester_2row` scope; bruise/stone dockage; US No.1/No.2/sample; cwt persisted. |
| 10 Sale economics by grade | Partially functional | Grade haircuts apply at all outlets; potato outlet refusal is advisory (PT-03); >1 factor irrelevant (potato factor <=1). |
| 11 Storage | Partially functional | Root cellar + Night rot + clamp condition; warm-lift default clamp hold refused (PT-01); cure not temporal (PT-02). |
| 12 Unsellable and failed output | Fully functional (technical) | Grade refusal, `CONTRACT_FALLBACK_FACTOR`, disposal fallback; no cash mint. |
| 13 Profit, invariants and repeatability | Not established | Rotation/plow durable in source; no executed season. |

## Top findings

1. **PT-01 (Medium)** - a warm-lifted potato lot cannot be stored with defaults: `store_root_crop` defaults `clampHoldDays` to `quality.curingDays` (5 or 8 when soil > 20 C) but validates 10-30. `src/farmbench/tools/registry/storage.ts#store_root_crop` (~2332-2345).
2. **PT-02 (Medium)** - the 10-14 day cure is a static grade input, not a temporal cure clock; a lot is immediately storable/saleable. `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` + `#advanceStoredCropQuality`.
3. **PT-03 (Medium)** - the potato outlet refusal matrix (`processor` refuses `sample`) is disclosure only; a sample lot still settles. `src/farmbench/tools/registry/markets-specialty.ts:1591`, `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS`.
4. **PT-06 (Medium, shared with sugar-beet)** - the dedicated `deliver_to_coop` tool is bushel-only, so cwt potato lots must use the `coop_contract` channel via `sell_direct`. `src/farmbench/tools/registry/community.ts:508`.
5. **PT-04 / PT-05 (Low)** - pollination claim drift (no potato pollination row) and `rootHoldingDays` clamping potato's 7-14 d window to 11 d.

## Files written

- `README.md`
- `stage-01-identity-catalog-discovery.md` ... `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

## Enhancement pass

- **Original verdict -> enhanced verdict:** Partially functional -> **Partially functional** (no change; the new finding is a path gap, not a new top-level verdict).
- **Counts:** 6 confirmed / 0 corrected / 0 invalidated / 1 new (`NEW-01`, High: zoned potato harvest bypasses the cure/grade settlement and mints a bushel grain lot that cannot enter root storage).
- All original findings `PT-01`..`PT-06` reproduce against the current tree; `PT-06`'s line citation was refreshed to `community.ts:513-519`. No runtime probe was authorized.
