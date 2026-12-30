# Verification

Runtime + source verification against the current tree on 2026-12-29 for
`prompts/sales-prompts/17-stored-quality-aging-farmer.md`. No source, test,
catalog, config or `lat.md/` file was modified.

## Evidence classes used

- `runtime-probed` — fixed seed `1` engine/dispatcher probes in [probes/](probes/).
- `source-verified` — live caller chain read from the checked-in files.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Live caller(s) |
|---|---|---|---|---|---|
| `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | yes | yes | yes | 5 | `agronomy.ts` (night, line 2401) |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` | yes | yes | yes | 5 | `crop-quality.ts` (2 sites), `market-system.ts#ageStoredGrainGradesNight` |
| `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | yes | yes | yes | 10 | `drying.ts#dryGrainLot`/`aerateGrainLot`, `storage.ts`, `automation-effects.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 | `tools/registry/observe.ts#get_observation` |
| `src/farmbench/engine/market-system.ts#ageStoredGrainGradesNight` | yes | yes | yes | 2 | `market-system.ts` night pass (line 771) |
| `src/farmbench/engine/crop-quality.ts#cropQualitySaleOverlay` | yes | yes | yes | 3 | `observe-views.ts` (line 1707) |
| `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | yes | yes | yes | 3 | `markets-tool-sell-spot.ts`, `market-sale-paths.ts` |
| `src/farmbench/engine/market-sale-paths.ts#rootStorageSettlementDock` | yes | yes | yes | 2 | `settledLotPriceCents` (line 854) |
| `src/farmbench/engine/drying.ts#effectiveGradeForLot` | yes | yes | yes | 15 | `markets.ts#spotQuoteForLot`, `markets-tool-sell-spot.ts` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | 32 | `markets.ts#spotQuoteForLot`, `sell_spot`, `settle_elevator` |
| `src/farmbench/engine/observe-views-slices.ts#grainStorageView` | yes | yes | yes | 3 | `observe-views.ts#buildObservation` |
| `src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry` | yes | yes | no (module-private) | 3 | `store_grain` (and move/entry helpers); **not** `unload_grain` |

All cited anchors resolve; no cited symbol is a zero-caller declaration except
the deliberately private `storageQualityAtBinEntry`, whose missing callers on
the unload path is finding F1.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md#Crop quality and rotation memory` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/enterprise-economics.md` | yes (see `#Chains and sale paths`) |
| `README.md` (root) | yes |

## Fixed-seed runtime probes

All probes are in [probes/](probes/) and run from the repository root.

| Probe | Seed | What it runs | Result |
|---|---|---|---|
| `probe-quality-arithmetic.ts` | n/a (pure engine) | `grainGradeAfterStorageDays` + `grainGradeAfterDrying` + price ladder | corn: US No. 1→2 at 40d, →3 at 80d, →sample at 160d; drying leaves US No. 3/sample unchanged; `high moisture`→US No. 1 at 12% |
| `probe-settlement-math.ts` | n/a (pure engine) | `settledLotPriceCents` with grade/storage variants | US No. 3 no-loss 446, +10% loss 401, loss reset 446 (base 460, standing 70) |
| `probe-unload-clock.ts` | 1 | binned lot with `storageStructureId` but no `storageQuality`, 42 real Night ticks | stays `US No. 1`, `quantity 350`, `storageQuality: null` — the unload clock gap |
| `probe-dispatcher-aging-fast.ts` | 1 | 82 real night ticks + `get_observation`, `get_storage_status`, `get_spot_quote`, `manage_storage(dry)`, `settle_elevator` | US No. 1 (460) → US No. 2 (432) → US No. 3 (400); dry → 437; settle OK at 437; storage.lots shows no `storageLossPct`; `sales.saleableLots` omits the lot (`L-001` only) |
| `probe-full-year-fast.ts` | 1 | 3 scenarios to day 365 (364 real night ticks each) with `settle_elevator` | EARLY day 1: 460,000c; LATE day 365: sample/636 bu/211 c/bu = 134,196c, NAV 11,503,224; DRIED day 84→365: sample/605 bu/238 c/bu = 143,990c, NAV 11,479,436 |
| `probe-stored-quality-season.ts` | 1 | full day-phase 365-day production loop | attempted; day-phase ticks cost seconds each under host load (~14) and did not complete in the audit window — see [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

## Summary

- Anchors checked: 12; missing: 0; zero-caller defects: 1 path (`unload_grain` / `enter_bin` do not stamp `storageQuality`).
- lat.md references unresolved: 0.
- Caller-supplied price checks: `sell_spot` rejects (`CALLER_PRICING_IGNORED`), `settle_elevator` ignores on a real lot, `get_spot_quote` never reads a caller price.
- Evidence classes: `runtime-probed` for grade ladder, settlement coupling, drying, timing payoff and observation; `source-verified` for the rest.

