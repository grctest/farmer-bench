# Sunflower (`sunflower`) - individual-entity readiness audit

- **Entity:** the `sunflower` field crop (OILSEED), display name `Sunflowers`. Out of scope: the ornamental `sunflower_flowers` entity.
- **Prompt:** `prompts/plan-prompt/crops-07-sunflower.md`.
- **Evidence base:** source-only. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite or model provider was executed. Probe context recorded for a future run: seed `farmbench`, ruleset `standard`, opening scenario `buildStartingState(catalog)` (one 40-acre field with the default two-strip zones), horizon 365 days.
- **Authoritative source:** the current `/workspace/farmer-bench` tree. Every prompt citation was re-derived with grep/read; the `lat` CLI was unavailable, so `lat.md/` was read directly.

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

Enhancement pass: 10 findings re-verified (10 confirmed / 0 corrected / 0 invalidated / 0 new). SUF-01's zoned-harvest mechanism, SUF-02's non-unique lot id and SUF-05's grain test-weight default all reproduce; the SUF-02 and SUF-05 line ranges were refreshed. Details in `findings-and-fixes.md` (Enhancement pass summary) and `verification.md`.

The sunflower entity is a real catalog entity and the whole-field loop is wired end to end: a 6.7/38 C, 1,200 C-day catalog row at 22,000 seeds/ac in pounds; the 28-32 lb/bu oilseed profile; flowering pollination through a live hive-density factor; Sclerotinia pressure shared with dry bean; the 0.8x contract fallback and the oil programme; Night storage rot with the oilseed self-heating gate; and pound-denominated sale settlement. But the default opening is zoned and the zoned harvest path is a reduced model that bypasses moisture, grade, shatter, bird damage and nutrient settlement, and zoned harvest lot ids are not year-unique.

## Results

**Technical support - partially supported.** All 13 stages have a live implementation on at least one path. Catalog identity, storage, unsellable-output gates and sale outlets are complete. The crop growth/harvest family is complete on the whole-field path only; the zoned path used by the default opening harvests with `moisturePct: null`, no combine loss, a grain test-weight fallback and no nutrient export.

**Economic result - not established.** No fixed-seed 365-day run was performed. Source arithmetic on the opening field: at the 2,200 lb/ac ceiling and 25c/lb the gross is $550/ac; purchased `seed-sunflower` at 1c/seed x 22,000 = $220/ac (40% of gross), against a $55/ac provisional 10%-of-gross seed cost and a $62-74/ac variety seed cost - a 3-4x disagreement between seed-cost authorities. The paid-hive boost is capped at +7.5% yield (`pollinationFactor` 1 +/- 0.15 x 0.5), so whether hive cost is justified is unresolved. Profitability cannot be inferred from the scripted reference or one seed.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 22,000 seeds/ac, pollination flag, `sunflower_oil` programme |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - pH/trafficability/stones/rotation/Sclerotinia/mulch live; zone path uses its own soil multiplier |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - beta uptake, sufficiency, export live whole-field; zone harvest does not settle nutrients |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, 38 C ceiling, heat rule, pollination live; zone advance is GDD-only |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - depth/down-force/seedbed/mulch/no-till live whole-field; no sunflower replant trigger |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - May 1-Jun 15, day-165 final planting live; no `REPLANT_TRIGGERS.sunflower` |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - `advanceCropStandTick` authority; `get_field_status` publishes stress/pollination; zone stands differ |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - EMC/drydown/shatter/bird live whole-field; zone harvest records null moisture |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - corn header covers sunflower, oilseed grade live; zone lot gets grain test weight |
| 10 Sale economics by grade | Fully functional | [stage-10](stage-10-sale-economics.md) - single quote authority, caller prices ignored, pounds x cents, all outlets gated |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, oilseed heating, mycotoxin, grade ageing, bin entry |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, identity gates, 0.8 fallback, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation memory durable; second season unsafe on the zoned path; economy not established |

## Top findings

| ID | Severity | Title | Location |
|---|---|---|---|
| SUF-01 | Critical | Default zoned harvest bypasses sunflower moisture/grade/shatter/bird/nutrient settlement | `src/farmbench/engine/crop-zone-commit.ts:488-497`; `src/farmbench/engine/crop-zones.ts:1082-1147`; `src/farmbench/engine/scheduler/index.ts:2455-2512` |
| SUF-02 | High | Zone harvest lot id has no year and collides on a repeat crop | `src/farmbench/engine/crop-zones.ts:1126`; `src/farmbench/engine/state/invariants.ts` (inventory id uniqueness) |
| SUF-03 | Medium | Published 0.9 final-stand fraction is advisory only for sunflower | `src/farmbench/engine/crop-completion.ts:1006-1010` |
| SUF-04 | Medium | No `REPLANT_TRIGGERS.sunflower`, so the crusting/replant path cannot fire | `src/farmbench/engine/timing-curves.ts:558-611`; `src/farmbench/engine/crop-zones.ts:1606` |
| SUF-05 | Medium | Zone harvest stamps a grain test weight on an oilseed sunflower lot | `src/farmbench/engine/crop-zones.ts:1092-1094`, `1132-1147`; `src/farmbench/engine/crop-quality.ts:2720-2740` |
| SUF-06 | Medium | `seed-sunflower` SKU price is ~4x the provisional seed cost | `src/farmbench/catalog/data/products/seed.json`; `src/farmbench/tools/registry-work-order-planting.ts:1029-1048` |
| SUF-08 | Medium | Water-stress Ky peaks at flowering while the catalog peak is seed fill | `src/farmbench/engine/yield.ts:203`, `259-267` |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method, evidence classes and unverified claims are in [verification.md](verification.md).
