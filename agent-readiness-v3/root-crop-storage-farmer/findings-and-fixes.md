# Findings and fixes — root-crop storage farmer (v3)

Severity: **Critical** = terminates the run or makes the root-storage enterprise impossible; **High** = silently destroys value or exposes a documented root decision as unreachable/unobservable; **Medium** = degraded information, comparability or recovery path; **Low** = advisory residual with a working workaround; **FIXED** = v1/v2 finding re-verified against current source and a seed-1 probe.

All line numbers refer to the current `/workspace/farmer-bench` tree. Fixes are file/symbol-level and intentionally minimal. No source files were modified by this audit.

## Severity-ranked summary

| ID | Severity | Status | Finding | Primary evidence |
|---|---|---|---|---|
| NEW-5 | High | still-open | No profitable calibrated root season / no root baseline | `docs/reference/scripted-year-baseline.json`; `scripted.ts:22` |
| V3-1 | Medium | NEW | Late store resets decay clock and freezes storage shrink | `storage.ts:1411-1425`; `crop-quality.ts:426-436` |
| RC8b | Low | still-open | `sell_product` redirect / `sell_direct` lot targeting / bin spoilage grain-shaped | `markets.ts:1104`; `market-channels.ts:306`; `storage-logistics.ts` |
| NEW-1 | Critical | FIXED | `t` beet lot into `cwt` structure crashed next tick | `storage.ts:1362-1374` |
| RC1 | Critical | FIXED | Fractional shrink crashed invariants | `crop-quality.ts:442-443,451` |
| RC2 | Critical | FIXED | Beet lots had no storability | `crop-quality.ts:364-380,184-216` |
| RC3 | High | FIXED | Root capacity auto-provisioned + lever | `storage.ts:1350-1353`; `profit-opportunities.ts:58-62` |
| RC4 | High | FIXED | Default root harvest activation | `activation.ts#harvestImplementCoversCrop` |
| RC5 | High | FIXED | Blight/rotation/plough state hidden; rotation unenforced | `field-work.ts`; `registry-work-order-planting.ts:617-631` |
| RC6 | High | FIXED | No crop-indexed blight label/product | `application-constraints.ts:573,590`; `crop_protection.json:46` |
| NEW-2 | High | FIXED | Cold-seedbed silent zero yield | `registry-work-order-planting.ts:600` |
| NEW-4 | Medium | FIXED | Divergent disease signals; wrong one observable | `field-work.ts:642` |
| NEW-3 | Medium | FIXED | Dead header/rock damage helpers | `crop-completion.ts:874`; `activation.ts:606` |
| RC7 | Medium | FIXED | `get_soil_status` missing / prompt omitted `lotId` | observe tool alias; `prompt.ts:123` |
| RC8 | Medium | FIXED (core) | Grade/settled value, regrade, dedup delivery | `application-constraints.ts:1368`; `market-sale-paths.ts:104` |

---

## NEW-5 — High (still-open): no profitable, calibrated root season

**Evidence.** `docs/reference/scripted-year-baseline.json` records profit −$56.3k/−$51.0k/−$49.3k on seeds 1/2/3, all `profitable:false`; `src/farmbench/runner/scripted.ts:22` still rotates only `['corn_early','soybean']`, planting no roots; root yield/price figures remain provisional (`README.md:7`, `crop-quality.ts#specialtyCropEconomicsBand` at `:616`, `crop-valuation.ts#growingCropValueCents` at `:34`). `lat.md/validity-evidence#Baselines` confirms no profitability floor is enforced.

**Assessment.** The mechanics can generate revenue (a single well-timed potato lot grossed >$66k in a prior probe; an unblighted run reached ~393.7 cwt/ac). The gap is calibration and a committed root baseline, not a broken tool.

**Fix.** Calibrate root yield/price/storage-loss bands against a defensible source; add a root rotation to a scripted/lifecycle driver and publish a root-crop 365-day baseline; add a profitability floor to `scripts/check-reference-year.ts` only once a defensible strategy clears it; surface the caveat in `get_profit_levers` (`src/farmbench/engine/profit-opportunities.ts`) meanwhile.

---

## V3-1 — Medium (NEW): late storage freezes storage shrink

**Evidence.** `store_root_crop` writes `storedYearIndex`/`storedDay` from the current clock (`src/farmbench/tools/registry/storage.ts:1411-1425`) while preserving the `storageLossPct` accrued since harvest. `advanceStoredCropQuality` computes `targetLoss` from `elapsed = currentOrdinal - storedOrdinal` (`src/farmbench/engine/crop-quality.ts:426-436`) and returns the lot unchanged when `targetLoss <= previousLoss + 1e-9` (`:436`).

**Reproduced (seed 1).** Potatoes harvested day 154, stored day 250: `storageQuality.storageLossPct ≈ 0.3329` at store (accrued in inventory over 96 days); five subsequent `advance_one_day` calls left `storageLossPct` at 0.3329 and quantity at 3,708 cwt — shrink stopped entirely. A lot stored promptly (day 155) decayed normally 122 → 120 cwt with `storageLossPct` 0 → 0.0085 over three nights.

**Fix.** In `store_root_crop` (`storage.ts:1416-1428`), do not overwrite an existing `storedYearIndex`/`storedDay` set by `harvestQualityOverlay`; only add `storageStructureId`, so decay continues from harvest. Or reset `storageLossPct:0` at store while first applying the accrued loss to `quantity`/`valueCents` in the same mutation. Add a regression: harvest 154 → store 250 → 3 days → assert quantity decreases and loss increases.

---

## RC8b — Low (still-open): sale-channel and bin-spoilage residuals

**Evidence.** `sell_product` redirects crop products to `['sell_spot','settle_elevator']` (`src/farmbench/tools/registry/markets.ts:1104`) while `haul_load` refuses non-`bu` lots; `sell_direct` selects the first lot by `productId` with no `lotId` (`src/farmbench/tools/registry/market-channels.ts:306-311`), though it prices from settled value (`:522-530`); bin-prep/mixing spoilage (`src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_*`, `#binMixingSpoilageShare`) is grain/`bu`-only.

**Impact.** The core root sale works (`sell_spot` and `sell_direct` both settle real cash in probes), so this is advisory: a literal follower of the `sell_product` redirect hits a dead end, and a multi-lot farmer cannot target a specific graded lot via `sell_direct`.

**Fix.** Make the `sell_product` redirect unit-aware (`['sell_spot','sell_direct']` for root weight units); honour an optional `lotId` in `sell_direct` mirroring `sell_spot`; either extend bin spoilage to root weight units or scope `lat.md/crop-operations#Hauling and storage` to grain explicitly.

---

## Status of every v1/v2 finding (all previously open items verified)

- **NEW-1 (v2 Critical) — FIXED.** `store_root_crop` rejects mismatched units before mutating (`src/farmbench/tools/registry/storage.ts:1362-1374`, code `INVALID_ROOT_UNIT`, `enablingTool:'build_root_storage'`), and `findOrCreateRootStructure` provisions capacity in the lot's own unit. Probe: a real 385 `t` sugar-beet lot stored into an auto-created structure; no `TypeError` from `assertStorageAssignments` (`src/farmbench/engine/state/invariants.ts#assertStorageAssignments`) on subsequent ticks.
- **RC1 (v1/v2 Critical) — FIXED.** `advanceStoredCropQuality` writes `Math.round(quantity*keep)`/`Math.round(valueCents*keep)` and filters zero lots (`src/farmbench/engine/crop-quality.ts:442-443,451`). Probe: 122→120 cwt, 385→381 t, no invariant failure.
- **RC2 (v1/v2 Critical) — FIXED.** Beet harvest lots carry `storability`/`curingDays`/`storageLossPct` from `sugarBeetStorability` (`crop-quality.ts:184-216,364-381`). Probe: 0.862 / 20 days / 0.
- **RC3 (v1/v2 High) — FIXED.** `store_root_crop` auto-provisions `ROOT-STORE-N` (`storage.ts:1350-1353`), all failures carry `enablingTool`, `manage_storage` redirects roots (`storage.ts:864`), and `get_profit_levers` publishes the storage lever (`profit-opportunities.ts:58-62`).
- **RC4 (v1/v2 High) — FIXED.** Default (no-header) root harvest activates via specialist/covering-implement fallback (`src/farmbench/tools/registry-work-order-activation.ts#harvestImplementCoversCrop`, `#rootHarvestBinding`). Probe harvested with default tractor.
- **RC5 (v1/v2 High) — FIXED.** `get_field_status` exposes `blightPressure`, `cropQuality`, `fieldHistory`, `plowRequiredNext`; `scout_field` publishes blight with `blightPressureSource:'blight_cure_model'`; `diseaseIntervalInoculum` is now called at planting with a `rotation_interval_short` warning (`src/farmbench/tools/registry-work-order-planting.ts:617-631`).
- **RC6 (v1/v2 High) — FIXED.** `fungicide-blight` exists in `src/farmbench/catalog/data/products/crop_protection.json:46` with a potato-only label `crops:['potato']` (`src/farmbench/engine/application-constraints.ts:573`) indexed by `CROP_PROTECTION_LABELS_BY_CROP` (`:590-609`).
- **NEW-2 (v2 High) — FIXED.** `createPlantingWorkOrder` returns `COLD_SEEDBED_ZERO_YIELD` with predicted germination when a root crop would yield nothing (`src/farmbench/tools/registry-work-order-planting.ts:594-610`).
- **NEW-4 (v2 Medium) — FIXED.** `scout_field` now returns the cure-driving `blightPressure` labelled `blight_cure_model` (`src/farmbench/tools/registry/field-work.ts:642-643`), unifying the two previously divergent disease signals.
- **NEW-3 (v2 Medium) — FIXED.** `rockIngestionOutcome` wired at `src/farmbench/engine/crop-completion.ts:874`; `headerMismatchOutcome` wired at `src/farmbench/tools/registry-work-order-activation.ts:606`.
- **RC7 (v1/v2 Medium) — FIXED.** `get_soil_status` alias exists; `focus` is in the fallback schema; the prompt cheat sheet now reads `sell_spot: ['crop','lotId','qty','scheduleHaul']` (`src/farmbench/providers/prompt.ts:123`).
- **RC8 (v1/v2 Medium) — FIXED (core).** Grade regrades on decay via `regradedRootGrade` (`src/farmbench/engine/application-constraints.ts:1368`, called at `crop-quality.ts:444-446`); `settledLotPriceCents` reaches cash through `sell_spot`/`sell_direct` (`market-sale-paths.ts:104`, `market-channels.ts:522`); delivery slots deduped (`storage.ts:1445-1451`). Residual channel/bin items tracked as RC8b above.
- **NEW-5 (v2 High) — still-open.** See top finding.

## Verification note

No `lat.md/`, source, CHANGELOG or other folder was modified; writes were confined to `agent-readiness-v3/root-crop-storage-farmer/`. The knowledge graph is therefore unaffected. The `lat` CLI is not installed in this workspace (the MCP validation tool is used for the post-task check), matching the environment limitation recorded at `agent-readiness/implementation-status.md`.
