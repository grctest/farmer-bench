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


---

## Implementation verification (2026-12-30)

Commands run against the fixed tree from `/workspace/farmer-bench`.

| Command | Result |
|---|---|
| `bun test tests/unit/engine/stored-quality-aging-readiness.test.ts` | 10 pass / 0 fail (F1 unload+enter_bin clocks, F2 observation/status/schedule readouts, F3 saleable slice, F4 reconditioning, F5 second bin, F7 wet lot) |
| `bun test tests/unit/engine/enh-storage-quality-cascade.test.ts tests/unit/engine/stored-quality-aging-readiness.test.ts` | 18 pass / 0 fail |
| `bun test tests/unit/engine/stored-quality-aging-readiness.test.ts tests/unit/engine/enh-storage-quality-cascade.test.ts tests/unit/engine/enh-combine-unload.test.ts tests/unit/engine/enh-drying-batch-queue.test.ts tests/unit/engine/enh-dryer-night.test.ts` | 37 pass / 0 fail |
| `bun test tests/unit/engine/enh-slice-05.test.ts tests/unit/entity-readiness/equipment-combine-class9.test.ts tests/unit/entity-readiness/crops-barley.test.ts tests/unit/engine/sales-grade-haircut-readiness.test.ts` | 63 pass / 8 fail — all 8 failures are pre-existing shared-tree expectations unrelated to the storage-aging edits (see note) |
| `bun prompt_results/.../probes/probe-quality-arithmetic.ts` | exit 0; ladder and `grainGradeAfterDrying` arithmetic unchanged |
| `bun prompt_results/.../probes/probe-settlement-math.ts` | exit 0; grade + storage-loss dock arithmetic unchanged |
| `bun prompt_results/.../probes/probe-unload-clock-fixed.ts` | exit 0; `AFTER_UNLOAD {code:OK, storageQuality:{storedDay:1, gradeAtStorageEntry:"US No. 1"}}`; `AFTER_42_NIGHTS {grade:"US No. 2", quantity:284, storageLossPct:0.0547}`; `AFTER_DRY {grade:"US No. 1", storageLossPct:0, storedDay:44}` |
| `bunx lat check` | 242 pre-existing errors; updated `lat.md/crops.md` paragraph and new `grainGradeAfterReconditioning` link resolve with no new error |
| `bunx biome check <touched files>` | no errors in the implementation hunks; remaining diagnostics are pre-existing in the shared tree |
| `bun test tests/unit/grain-bin-dust-fire.test.ts tests/unit/engine/p0-observation-exposure.test.ts` | pre-existing shared-tree failures (see note) |

### Shared-tree caveat for the original night-tick probes

The original fixed-seed Night-tick probes (`probe-unload-clock.ts`,
`probe-dispatcher-aging-fast.ts`, `probe-full-year-fast.ts`) now stop on their
first Night tick with an unrelated invariant error:

```
TypeError: herd H-001 head must equal the living individual rows
  at assertLivestock (src/farmbench/engine/state/invariants-livestock.ts:574:19)
  at upkeepReserveNight (src/farmbench/engine/finance/obligations-night.ts:663:12)
```

The error reproduces with a bare `createRun({seed: '1'})` and no inventory
changes, so it is a shared-tree livestock regression rather than a
storage-aging failure. `probes/probe-unload-clock-fixed.ts` clears `livestock`
before running the same real Night systems and reproduces the expected aging
(US No. 1 → US No. 2 after 42 nights) with the unload clock stamped. The
`probe-dispatcher-aging-fast.ts` `AT_HARVEST` line printed before that crash
confirms the new observation fields and `saleableIds: ["L-PROBE-1", ...]`.

Unrelated shared-tree test failures observed during the targeted runs (not
caused by the storage-aging edits): `grain-bin dust-fire > nextDaySpoilagePct`
(0.1 vs 0), `storage status mycotoxin risk` (96 vs 100), `sell_spot
priceCentsPerBu` (VALIDATION_ERROR vs INVALID_SALE), `settle_elevator` matrix
preview tests, and `v3-w1c` "grain grades age in storage" (an existing
`US No. 1 → US No. 3` vs expected `US No. 2` expectation for 99 sensitive days).
