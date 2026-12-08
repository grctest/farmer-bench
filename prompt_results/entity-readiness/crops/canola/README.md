# Canola (`canola`) - individual-entity readiness audit

- **Entity:** the `canola` field crop (spring type), display name `Canola/rapeseed (spring type)`.
- **Prompt:** `prompts/plan-prompt/crops-08-canola.md`.
- **Evidence base:** source-only. Every material claim is labelled **source-verified**, **committed-artifact**, **runtime-probed** or **historical**; nothing here is runtime-probed. No fixed-seed run, test suite or model provider was executed. Probe context recorded for a future run: seed `farmbench`, ruleset `standard`, opening `buildStartingState(catalog)` (one 40-acre field with the default two-strip zones), horizon 365 days.
- **Authoritative source:** the current `/workspace/farmer-bench` tree. Every prompt citation was re-derived with grep/read; the `lat` CLI was unavailable, so `lat.md/` was read directly.

## Overall verdict

**Partially functional.**

Canola is a real catalog entity and the whole-field loop is wired end to end: a 5/30 C, 1,100 C-day spring row at 5.5 lb/ac with a 0.65 final stand that is actually applied to realised yield; the 50 lb/bu oilseed profile; flowering pollination through a live hive-density factor; a two-year rotation with a canola-specific exclusion from the legume +2% quality credit; a population replant trigger and a crust alert; pod-shatter exposure; Night storage rot with the oilseed self-heating gate; and bushel sale settlement with a 13% severe gate. But the default opening is zoned and the zoned harvest path is a reduced model that bypasses moisture, grade, shatter and nutrient settlement, and zoned harvest lot ids are not year-unique.

## Results

**Technical support - partially supported.** All 13 stages have a live implementation on at least one path. Catalog identity, planting calendar, stand haircut, legume-credit exclusion, storage, unsellable-output gates and sale outlets are complete. The crop growth/harvest family is complete on the whole-field path only; the zoned path used by the default opening harvests with `moisturePct: null`, no combine loss, a grain test-weight fallback and no nutrient export.

**Economic result - not established.** No fixed-seed 365-day run was performed. Source arithmetic: at the 60 bu/ac ceiling and 1,050c/bu the gross is $630/ac; `seed-canola` at 850c/lb x 5.5 = $46.75/ac, versus a $63/ac provisional 10%-of-gross seed cost - the SKU is cheaper than the provisional share here. The paid-hive boost is capped at +7.5% yield. Profitability cannot be inferred from the scripted reference or one seed.

## Stage matrix

| Stage | Verdict | Key evidence |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional | [stage-01](stage-01-identity-catalog-discovery.md) - catalog row, `CROP_IDS`, 5.5 lb/ac, pollination flag, `canola_oil` programme |
| 02 Site and soil | Partially functional | [stage-02](stage-02-site-and-soil.md) - pH/trafficability/stones/rotation live; legume credit correctly excluded; zone path separate |
| 03 Nutrition | Partially functional | [stage-03](stage-03-nutrition.md) - 80 lb/ac, beta uptake, export live whole-field; **no** legume N credit; zone harvest does not settle nutrients |
| 04 Weather and climate | Partially functional | [stage-04](stage-04-weather-and-climate.md) - Celsius GDD, 30 C ceiling, heat rule, pollination live; zone advance omits quality |
| 05 Management practices | Partially functional | [stage-05](stage-05-management-practices.md) - 0.65 stand applied, depth/seedbed/no-till live; zone path reduced |
| 06 Planting calendar | Partially functional | [stage-06](stage-06-planting-calendar.md) - Mar 15-Apr 15, day-140, replant trigger and crust alert live |
| 07 Growth and monitoring | Partially functional | [stage-07](stage-07-growth-and-monitoring.md) - authority live; `get_field_status` publishes stress/pollination; zone advance reduced |
| 08 Harvest timing | Partially functional | [stage-08](stage-08-harvest-timing.md) - EMC/shatter live whole-field; zone harvest records null moisture |
| 09 Harvest execution and grading | Partially functional | [stage-09](stage-09-harvest-execution-and-grading.md) - grain header covers canola, oilseed grade live; zone lot gets grain test weight |
| 10 Sale economics by grade | Fully functional | [stage-10](stage-10-sale-economics.md) - single quote authority, caller prices ignored, all outlets gated, 13% severe gate |
| 11 Storage | Fully functional | [stage-11](stage-11-storage.md) - wet clock, prep/bait, mixing, oilseed heating, mycotoxin, grade ageing, bin entry |
| 12 Unsellable and failed output | Fully functional | [stage-12](stage-12-unsellable-and-failed-output.md) - severe gate, sample grade, identity gates, 0.8 fallback, zero-pay refusals |
| 13 Profit, invariants and repeatability | Partially functional | [stage-13](stage-13-profit-invariants-repeatability.md) - rotation memory durable; second season unsafe on the zoned path; economy not established |

## Top findings

| ID | Severity | Title | Location |
|---|---|---|---|
| CAN-01 | Critical | Default zoned harvest bypasses canola moisture/grade/shatter/nutrient settlement | `src/farmbench/engine/crop-zone-commit.ts:488-497`; `src/farmbench/engine/crop-zones.ts:1082-1147`; `src/farmbench/engine/scheduler/index.ts:2455-2512` |
| CAN-02 | High | Zone harvest lot id has no year and collides on a repeat crop | `src/farmbench/engine/crop-zones.ts:1131`; `src/farmbench/engine/state/invariants.ts:1271`, `:1406` |
| CAN-03 | Medium | Zone harvest stamps a grain test weight instead of the 50 lb/bu oilseed profile | `src/farmbench/engine/crop-zones.ts:1089-1094`, `1132-1147`; `src/farmbench/core/units.ts:36` |
| CAN-04 | Medium | Canola pod-shatter loss is not applied on the zoned harvest path | `src/farmbench/engine/crop-quality.ts:2079-2090`; `src/farmbench/engine/crop-zone-commit.ts:488-497` |
| CAN-05 | Low | No-catalog market fallback for canola is 1,800, not 1,050c/bu | `src/farmbench/engine/markets.ts:323-326` |

The full ranked list with fixes and regression scenarios is in [findings-and-fixes.md](findings-and-fixes.md); method, evidence classes and unverified claims are in [verification.md](verification.md).

## Enhancement pass

Verdict unchanged: **Partially functional** (technical) / economic result not established. Re-verification against current source: 5 confirmed / 1 corrected / 0 invalidated / 0 new. CAN-04 was corrected because `canolaShatterPct` also has an observation consumer (`observe-alerts.ts:1328`), though it is still absent from the zoned harvest path; CAN-01 and CAN-03 fixes were extended because passing a real 50 lb/bu oilseed weight would trip the zone path's hard 54 lb/bu `light test weight` floor. Runtime not re-probed.
