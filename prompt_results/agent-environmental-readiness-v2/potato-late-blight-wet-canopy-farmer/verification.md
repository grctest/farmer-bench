# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree, plus
three fixed-seed probes executed on seed 1.

## Source symbol anchors (section 4 of the prompt + post-remediation notes)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Line |
|---|---|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` | yes | yes | yes | 4 | 87 |
| `src/farmbench/engine/crop-quality.ts#potatoBlightQuality` | yes | yes | yes | 4 | 131 |
| `src/farmbench/engine/crop-quality.ts#potatoBlightTimingAdjustment` | yes | yes | yes | 3 | 2222 |
| `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | yes | yes | yes | 5 | 161 |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes | yes | 3 | 2922 |
| `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts` | yes | yes | yes | 3 | 2445 |
| `src/farmbench/engine/pests.ts#pestObservationAlerts` | yes | yes | yes | 3 | 749 |

## Additional symbols cited in the report

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/crop-completion.ts#potatoBlightProtectantWindow` | yes | line 1335 |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | yes | line 666; potato branch 1234-1255; value 1452-1465 |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` | yes | line 395; no potato disease branch |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | whole-field `potatoBlightPressure` 1578 / 1605; zone 2288-2351 |
| `src/farmbench/engine/observe-views.ts#fieldObservationView` | yes | `cureForecast` 5351-5405; `leafWetnessHours` 5968-5974 |
| `src/farmbench/engine/observe-alerts.ts#cropSprayWindowAlert` | yes | potato pressure read at 1695-1715 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | contract refusal at 752-760 |
| `src/farmbench/engine/market-sale-paths.ts#noContractRefusal` | yes | line 111; `enablingTool: 'sign_forward_contract'` |
| `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` | yes | line 862 |
| `src/farmbench/tools/tool-codes.ts` | yes | no `NO_CONTRACT` entry |
| `src/farmbench/catalog/data/varieties/varieties.json` | yes | one potato variety (`potato_russet_standard`) |

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/pests.ts` — present
- `src/farmbench/tools/registry/field-work-advisory.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present
- `src/farmbench/tools/registry/markets.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/precision-agronomy.md#Pest pressure` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `README.md` (project root) | yes |

## Runtime probes (fixed seed 1)

All probes were executed with `bun` against the current tree. Outputs are stored
beside each script.

| Probe script | Output | What it establishes |
|---|---|---|
| `probes/probe-orientation-pressure.seed1.ts` | `probes/probe-orientation-pressure.seed1.out` | 40 flowering days at pressure ≥ 0.5; day 64 = 0.75 (0.99 with 3 prior seasons); whole-field Night persist 0.8875 + `get_field_status` / `cureForecast` populated; zoned default `F-001` has null pressure/wetness reads |
| `probes/probe-intervention.seed1.ts` | `probes/probe-intervention.seed1.out` | spray leaves persisted `blightPressure` unchanged (0.8875) while `infectionPressure` 0.867 → 0.26; in-window timing 0.92 vs 0.60; zoned `settleZonedHarvest` valueFactor unchanged by spray |
| `probes/probe-quality-profit.seed1.ts` | `probes/probe-quality-profit.seed1.out` | `applyHarvestCompletion` produces sample 460 c/cwt (unprotected), 705 c/cwt (protected), US No. 1 811 c/cwt (low blight); `sell_direct` settles once (cash delta = revenue) |

## Summary

- Prompt anchors checked: 7 source symbols — 0 missing, 0 unexported, 0 zero-caller.
- Additional cited symbols/files: all present.
- lat.md references unresolved: 0.
- Runtime stages probed: 5 of 5 (orientation, pressure, intervention, quality,
  profit).
- Probe limitations: the harvest probes call `applyHarvestCompletion` directly on an
  unzoned stand and then sell through the public dispatcher; a full scripted 365-day
  dispatcher season was not run in this environment.

## Post-remediation verification (2026-12-30)

Exact targeted commands run against the current tree:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/potato-late-blight-zoned.test.ts` | **5 pass / 0 fail** — fungicide + variety pressure suppression, zoned protectant timing settlement, refusal codes + direct `cwt` unit, resistant variety discovery, per-zone threshold and next-day forecast alerts |
| `bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-orientation-pressure.seed1.ts` | **exit 0** — zoned arm now persists `cropQuality.blightPressure = 0.6775`; `get_field_status` returns `blightPressure 0.6775`, `leafWetnessHours 24`, `infectionPressure 0.8667`; zone row publishes all three; `get_observation.cureForecast.predictedGrade = sample` |
| `bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-intervention.seed1.ts` | **exit 0** — `sprayHeadToHead` persisted pressure `0.6775` (none) / `0.31525` (in-window) / `0.6775` (late); in-window timing `0.92 / US No. 2` vs missed `0.6 / sample`. The probe's zoned settlement fixture places flowering day 60 before planting day 110, so `completedHarvestSprays` filters its synthetic spray; the valid-stand zoned settlement is covered by the targeted test above |
| `bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-quality-profit.seed1.ts` | **exit 0** — sale envelope now reports `channelUnit: cwt` / `saleUnit: cwt` / `counterKey: direct_local:potato:cwt:0:240`; deltas unchanged (`+2,587,200 c` protected, `+3,706,560 c` low-blight) |
| `bunx biome check <12 touched files>` | **0 errors** (9 non-null-assertion warnings in the new test file) |

Pre-existing unrelated failures observed while spot-checking nearby suites (not touched by this change): `tests/unit/engine/zoned-harvest-parity.test.ts` sclerotinia/bee-hazard factors, `tests/unit/tools/root-crop-disease-fixes.test.ts` trafficability/seedbed cases, and `tests/unit/entity-readiness/crops-potato.test.ts` F-02 agronomy storability case. None exercise the changed code paths.
