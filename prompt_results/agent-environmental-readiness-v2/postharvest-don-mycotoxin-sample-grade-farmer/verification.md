# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree, with four
fixed-seed dispatcher probes on seed 1 (outputs in `probes/`).

## Source symbol anchors

| Anchor | File present | Symbol present |
|---|---|---|
| `src/farmbench/engine/drying.ts#mycotoxinRiskIndex` | yes | yes |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes |
| `src/farmbench/engine/drying.ts#mycotoxinRiskContextForLot` | yes | yes |
| `src/farmbench/engine/drying.ts#ownMycotoxinRiskIndexForCoStorage` | yes | yes |
| `src/farmbench/engine/drying.ts#grainStorageRiskReadout` | yes | yes |
| `src/farmbench/engine/drying.ts#clearWetClockIfDry` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` | yes | yes |
| `src/farmbench/engine/crop-quality.ts#harvestGradeForCrop` | yes | yes |
| `src/farmbench/engine/postharvest.ts#postharvestProduceGrade` | yes | yes |
| `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` | yes | yes |
| `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` | yes | yes |
| `src/farmbench/engine/elevator.ts#buildSettlementTicket` | yes | yes |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | yes |
| `src/farmbench/engine/markets.ts#sellSpotLot` | yes | yes |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes |
| `src/farmbench/engine/market-system.ts#settleLimitOrdersNight` | yes | yes |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes |
| `src/farmbench/engine/observe-views-slices.ts#elevatorDockagePreview` | yes | yes |
| `src/farmbench/engine/food-safety.ts#lotBinTemperatureC` | yes | yes |

## Source files cited

- `src/farmbench/engine/crop-quality.ts` — present
- `src/farmbench/engine/drying.ts` — present
- `src/farmbench/engine/elevator.ts` — present
- `src/farmbench/engine/postharvest.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-zone-commit.ts` — present
- `src/farmbench/engine/crop-haul.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe-views-slices.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/tools/registry/logistics.ts` — present
- `src/farmbench/tools/registry/market-channels.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Yield and harvest` | yes |
| `lat.md/precision-agronomy.md#Pest pressure` | yes |
| `lat.md/marketing-channels.md#Elevator and freight` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/crop-operations.md#Hauling and storage` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/scoring.md#NAV and outcomes` | yes |

## Runtime probes (seed 1)

| Probe | Stage | Output | Result |
|---|---|---|---|
| `probes/probe-orientation-composition.seed1.ts` | 1, 3 | `probes/probe-orientation-composition.seed1.out` | readouts exposed; sales slice diverges from gate (29 vs 64); index bounded and monotone |
| `probes/probe-field-risk.seed1.ts` | 2 | `probes/probe-field-risk.seed1.out` | barley and zoned wheat stamp DON; whole-field wheat does not |
| `probes/probe-grade-gate.seed1.ts` | 4 | `probes/probe-grade-gate.seed1.out` | elevator/direct/limit gate sample; `sell_spot` wheat not; barley DON → HARNESS_ERROR; smoke quote upgrade |
| `probes/probe-profit.seed1.ts` | 5 | `probes/probe-profit.seed1.out` | dockage once (51,000c cash == ticket net); cool dry +9,000c; dry/aerate crash |

## Evidence-class map

| Claim | Class |
|---|---|
| Index composition, bounds and monotonicity | `runtime-probed` (`probe-orientation-composition`) + `source-verified` |
| Field DON persistence (barley/zones vs whole-field wheat) | `runtime-probed` (`probe-field-risk`) + `source-verified` |
| Sample gate per outlet | `runtime-probed` (`probe-grade-gate`) + `source-verified` |
| Latest price/dockage once and cool-dry advantage | `runtime-probed` (`probe-profit`) + `source-verified` |
| Dead `mycotoxinDockageCents` line | `source-verified` (no caller in `src/`) |
| Default temperature mismatch 20 vs 25 °C | `source-verified` + `runtime-probed` |

## Summary

- Anchors checked: 23 source symbols, 16 source files, 7 lat.md sections
- Missing anchors: 0
- Runtime probes run: 4 (all seed 1, outputs stored)
- Fixed-seed baseline: seed 1; no live model provider called
- Report folder overwritten: `prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/`

## Post-implementation verification (2026-12-30)

Targeted checks run after implementing F-01–F-09:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/postharvest-don-sample-grade.test.ts` | 6 pass / 0 fail |
| `bun test tests/unit/wave2-scheduler-rotation.test.ts tests/unit/engine/wave4-observation-fixes.test.ts tests/unit/tools/enh-storage-intake-assumptions.test.ts tests/unit/fail-closed-evidence.test.ts tests/unit/engine/finaleng-don-risk.test.ts tests/unit/engine/enh-slice-26.test.ts tests/unit/engine/crop-protection-harvest-settlement.test.ts` | 59 pass / 3 pre-existing unrelated failures (rotation FROST_RISK and appeal-evidence) |
| `bun prompt_results/.../probes/probe-orientation-composition.seed1.ts` | sales readout matches gate (`18%/40 °C/24 h` → 64); storage readout uses 20 °C; `grainTemperatureC` and `donRiskPct` exposed |
| `bun prompt_results/.../probes/probe-grade-gate.seed1.ts` | `sell_spot` winter wheat storage-sample → `sample` 510c; smoke quote settles 390c/390c |
| `bun prompt_results/.../probes/probe-field-risk.seed1.ts` | `parity.wholeFieldStampsDon: true` for winter wheat (75) |
| `bun prompt_results/.../probes/probe-profit.seed1.ts` | `manage_storage action=dry`, `dry_batch` and `aerate` return `OK`; wet clock clears |
| `bunx biome lint <touched src files>` | 0 errors (pre-existing warnings only) |

Notes:

- The old pre-fix probe outputs under `probes/*.out` are retained as the audit baseline
  and were not rewritten.
- The `probe-grade-gate` barley case now hits the pre-existing invariant check for a
  zero-length wet-holding limit in the probe fixture; F-03 is verified by the targeted
  unit test with a valid lot state (`CROP_QUALITY_REFUSED`, zero cash).
