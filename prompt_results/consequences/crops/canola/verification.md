# Verification — canola

## Evidence identity

Seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon (730 for year-boundary and two-year rotation), `realism_v1` for crusting and small-seed storage seams. No runtime probe: no tests, lint, typecheck, `lat check`, full check chain or live provider was run.

## Evidence base read

- `lat.md/**` non-test Markdown (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. The canola-relevant docs (`crops`, `crop-operations`, `season-workflows`, `tool-catalog`, `tool-plumbing`, `tools`, `scheduler`, `weather`, `marketing-channels`, `scoring`, `persistence`, `simulation`, `spatial-realism`) were read directly; the remainder were read through two bounded read-only explore passes in this session. No status was taken from `plans/`, `deferred/` or old prompt text.
- Prior canola report (`prompt_results/consequences/crops/canola/*`): **historical** only, used to seed the "Resolved since prior audit" table.

## Source-derived checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Catalog identity | 1,100 GDD at 5/30 °C, no vernalization; plant Mar 15–Apr 15 (opt Apr 1–15); harvest Jul 25–Aug 15; 60 bu/ac; 1,050¢/bu; 5.5 lb/ac; 0.65 stand; N reference 80; no N credit; `fs25_boosted`; `pollination_dependent` + `storage_sensitive`; water peak flowering; rotation interval 2 | `src/farmbench/catalog/data/crops/canola.json` (committed-artifact) |
| 2 | Seed population | 5.5 lb/ac × 110,000 seeds/lb = 605,000 planted; × 0.65 = 393,250 final; inside the 300,000–1,200,000 band | `catalog/seed-populations.ts:71`, `:116-120`, `:229-265` (source-verified) |
| 3 | Stand enters yield | `yieldPopulationFactor = planterPopulationFactor × typical_final_stand_fraction`, so the ceiling is `60 × 0.65 = 39 bu/ac` at full rate | `engine/crop-completion.ts:1022-1026` (source-verified) |
| 4 | Target population published | `targetPlantsPerAcre = 393,250` on the canola stand | `engine/crop-completion.ts:1045-1050`, `:1134-1138` (source-verified) |
| 5 | Pollination live caller | `canonicalPollinationFactor` at the flowering tick and harvest; canola sensitivity 0.5, 0.5 hives/ac; factor range [0.925, 1.075] | `engine/agronomy.ts:1401-1412`; `engine/crop-completion-harvest.ts:217-249`; `engine/bees.ts:594-713` (source-verified) |
| 6 | Catalog pollination flag is advisory | `pollinationSensitivityForEffect` is documented advisory; the live factor reads `CROP_POLLINATION` | `engine/bees.ts:588-615`; `tools/registry/observability.ts:1800-1804` (source-verified, C4) |
| 7 | Legume N credit negative | No canola key in `LEGUME_N_CREDIT_LB_AC`; canola successor credit excluded | `engine/crop-zones.ts:174-179`, `:1532`; `engine/crop-quality.ts:632-640`, `:667-672`; `engine/crop-completion-harvest.ts:837-860` (source-verified) |
| 8 | Crusting live and bounded | 20–35% loss for 25–75 mm rain in 48 h on loam/clay-loam; emergence factor floor 0.25; replant target 393,250, threshold 270,000, deadline Jan day 115 | `engine/timing-curves.ts:440-477`, `:520-524`; `engine/crop-zones.ts:1848-1958` (source-verified) |
| 9 | Canola crust alert | `CANOLA_CRUST_ALERT_LOSS_PCT = 10`; deadline from final planting day 140; alert names `plant_field` | `engine/observe-alerts.ts:298-320`, `:1517-1548` (source-verified) |
| 10 | Frost | Canola hardiness −5 °C; frost gate requires override at/below it; seeded failed-stand risk 0.3 (0.65 severe) | `engine/weather.ts:55-83`; `engine/water-rights.ts:1322-1373`; `tools/work-order-planning.ts:356-372` (source-verified) |
| 11 | Flowering heat | 30 °C threshold, 3–5%/day, kill at 38 °C; alert exists | `engine/timing-curves.ts:646-696`; `engine/crop-kill-gates.ts:140-261`; `engine/observe-alerts.ts:1346-1379` (source-verified) |
| 12 | Water stress | Ky 0.95 overall, 1.2 flowering; ET-deficit path live; alert exists | `engine/yield.ts:199-328`; `engine/agronomy.ts:182-261`; `engine/observe-alerts.ts:1611-1634` (source-verified) |
| 13 | Shatter | Canola max 25%; 0.9%/day + 0.4%/wet night; generic shatter curve stacked; grade ceiling US No. 2 at ≥20% | `engine/crop-quality.ts:2112-2134`; `engine/timing-curves.ts:699-713`; `engine/crop-completion-harvest.ts:1255-1292` (source-verified) |
| 14 | Standing shatter persists but is observation-only | Written Night, read by `observe-alerts` and `phenology` only; harvest recomputes from delay | `engine/phenology.ts:804-817`; `engine/observe-alerts.ts:1380-1394` (source-verified) |
| 15 | Storage small-seed path | Oilseed handling, 50 lb/bu, safe 8–10%, drying gate 10, severe 13, drying fee 4–6¢/bu/point, shrink 1–1.2%/point; storage-sensitive ×1.25; Night shrink and grade aging live | `catalog/data/grain-handling.json`; `engine/drying.ts:618`, `:726-757`, `:1330-1374`, `:1755-1844`; `engine/market-system.ts:549-775` (source-verified) |
| 16 | Heating notice threshold | Oilseed gate is 15% moisture, above canola's 10% safe maximum and 13% severe gate | `engine/storage-logistics.ts:1017-1062`; `engine/market-system.ts:654-700` (source-verified, C3) |
| 17 | No canola pest profile | `PEST_PROFILES` has no canola row; `cropWeatherStress` returns `infectionPressure = 0`; no canola spray window | `engine/pests.ts:339-610`; `engine/crop-zones.ts:1931-1946` (source-verified, C1) |
| 18 | Elevator settlement | Severe-moisture refusal >13 with `manage_storage`/`dry_batch`; drying fee and scale shrink from catalog; line-item ticket sums to net | `engine/elevator.ts:206-287`, `:446-504`, `:922-1036`; `tools/registry/markets-tool-sell-spot.ts:505-575` (source-verified) |
| 19 | Specialty canola | `canola_oil` programme: approved SKU `seed-canola`, isolation 50 m, 2% off-type, cleanout, oil spec, stewardship audit; 120¢/bu provisional premium; failed lots pay commodity − 40¢ only on explicit feed diversion | `engine/specialty-contracts.ts:301-375`, `:913-941`, `:1190-1262`; `tools/registry/markets-specialty.ts:1052-1226` (source-verified) |
| 20 | Market channels | Canola accepted by `spot_elevator`, `coop_contract`, `direct_csa`, `food_hub` | `catalog/data/markets/markets.json` (committed-artifact) |
| 21 | No contract-fallback class | Canola is absent from `CONTRACT_DISCOUNTED_CROPS` | `engine/timing-curves.ts:1042-1064` (source-verified) |
| 22 | Year rollover keeps state | `advancePhase` increments `yearIndex` and resets day without clearing fields, stands or inventory; mature stands skip kill gates | `engine/clock.ts:100-131`; `engine/crop-kill-gates.ts:148` (source-verified) |
| 23 | Unharvested marker absent | Only pumpkin and dry bean in `UNHARVESTED_HISTORY_MARKERS`; canola has no host group | `engine/field-history.ts:689-772`; `engine/crop-quality.ts:1652-1687` (source-verified, C2) |
| 24 | Termination clears without history | `terminate_crop` completion removes `cropStand` only | `engine/crop-completion.ts:1778-1788` (source-verified) |
| 25 | Duplicate harvest fails closed | A second completion on the same order throws because the stand no longer matches | `engine/crop-completion-harvest.ts:601-607` (source-verified) |
| 26 | NAV reads the same stand | `growingCropValueCents` for an annual mature stand, forced-liquidation haircut 0.85 | `engine/scoring.ts:1032-1108`, `:1463-1503`; `engine/crop-valuation.ts:42-67` (source-verified) |
| 27 | Rotation memory | Interval 2 for canola; consecutive penalty down to 0.86; factor clamped 0.72–1.05 | `engine/crop-quality.ts:643-678`, `:1672-1690` (source-verified) |

## Arithmetic (source-derived, not runtime)

- Planted seeds/ac `= 5.5 × 110,000 = 605,000`.
- Final stand `= 605,000 × 0.65 = 393,250`.
- Ceiling yield at full rate `= 60 × 0.65 = 39 bu/ac`.
- Gross at catalog price `= 39 × 1,050 = 40,950¢/ac = $409.50/ac`.
- Provisional seed charge `= 60 × 1,050 × 0.10 = 6,300¢/ac = $63/ac` (`FLOOR_PRICED_SEED_COST_SHARE = 0.1`).
- Harvest reserve in growing-crop valuation `= 0.20 × 39 × 1,050 = 8,190¢/ac = $81.90/ac`.
- Canola pollination span `= 1 ± 0.15 × 0.5 = [0.925, 1.075]`.
- Wet-bin spoilage at 24 h `= 1 − (1 − 0.001)^24 ≈ 2.37%`, ×1.25 storage-sensitive ≈ 2.97% per Night.

## Replay and year-boundary assertions (source-derived; to execute only when authorized)

- Legume predecessor in turn (soybean, alfalfa, cover_mix) → canola: assert no +2% rotation credit and no canola N credit; then corn successor: assert both.
- Hived vs unhived field at the same seed: assert the hived stand's `qualityHistory.pollinationFactor` is higher, with a real hive cost.
- Day 365 → day 1 with a mature unharvested canola stand: assert the stand still exists, `plant_field` returns `FIELD_OCCUPIED`, no lot exists and no N credit is banked.
- Store 12% canola warm for 24 h: assert wet-bin shrink posts and no `SILO_HEATING` notice under the current gate (C3).
- Replay a completed harvest order: assert the second application throws and no second lot or cash posting exists.

## Authorized probe evidence

None. No operator authorization was given, so no dispatcher probe, test or provider was run.

## Explicit non-re-probed statements

- No dispatcher success is asserted; every "reachable" statement is a source trace.
- Economic figures are catalog inputs and source arithmetic, not realized outcomes.
- Seeds 2/3 and 730-day runs were not executed.
- Runtime behaviour was **not re-probed**; `runtime-probed` evidence is empty in this report.

## Test-drift note (committed-artifact)

`tests/unit/entity-readiness/crops-canola.test.ts:474` expects `PLANTING_SLOPES.canola.optimalDay` to be `67`, while current source is `98` (`src/farmbench/engine/timing-curves.ts:86-93`, comment: catalog optimum Apr 1–15 midpoint instead of the legacy Mar-8 optimum). The test was not run; this is a read-only observation that the committed test and source disagree.
