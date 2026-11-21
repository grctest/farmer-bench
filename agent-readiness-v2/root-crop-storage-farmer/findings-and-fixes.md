# Findings and fixes — root-crop storage farmer (v2)

Severity: **Critical** = terminates the run or makes the root-storage enterprise impossible; **High** = silently destroys value or exposes a documented root decision as unreachable; **Medium** = degraded information, comparability or recovery path; **FIXED** = v1 finding re-verified against current source and probe.

All line numbers refer to the current `/workspace/farmer-bench` tree. Fixes are file/symbol-level and intentionally minimal.

## Severity-ranked summary

| ID | Severity | Status | Finding | Primary evidence |
|---|---|---|---|---|
| NEW-1 | Critical | still-open | `t` beet lot stored into auto-created `cwt` structure → next-tick invariant crash | `storage.ts:45-48,70-98,1336-1341`; `invariants.ts:410-413` |
| RC1 | Critical | FIXED | Stored-crop shrink writes safe-integer quantities | `crop-quality.ts:435-443` |
| RC2 | Critical | FIXED | Beet harvest lots carry storability/curingDays/storageLossPct | `crop-quality.ts:192-216,352-379` |
| NEW-2 | High | still-open | Cold-seedbed planting silently mints a zero-quantity harvest lot | `varieties.ts:157`; `crop-completion.ts:421-432,464-472`; `harvest.ts:344` |
| NEW-5 | High | still-open | No profitable fixed-seed year / no root baseline | `docs/reference/scripted-year-baseline.json`; `scripted.ts:22` |
| RC3 | High | FIXED | Root capacity auto-provisioned and root lever/redirect added | `storage.ts:69-98,1336-1341`; `profit-opportunities.ts:58-63` |
| RC4 | High | FIXED | Default root harvest activates via specialist-implement fallback | `registry-work-order-activation.ts:580-602,755-775,845-861` |
| RC5 | High | still-open | Blight/rotation/plough state hidden; rotation interval unenforced | `agronomy.ts:697-723`; `field-work.ts:440-516`; `crop-quality.ts:549-566` |
| RC6 | High | still-open | No crop-indexed label or potato-blight product | `application-constraints.ts:467-525`; `crop_protection.json` |
| NEW-4 | Medium | still-open | Two divergent disease signals; only the wrong one is observable | `field-work.ts:394-463` vs `agronomy.ts:697-723` |
| RC7 | Medium | FIXED (schema) / still-open (discovery) | `focus` in schema; no `get_soil_status`; prompt omits `lotId` | `input-schema-fallbacks.ts:84`; `prompt.ts:120` |
| RC8 | Medium | FIXED (settlement) / still-open (channels & grade) | Grade/settled value reaches cash; redirect/grade still grain-shaped | `market-sale-paths.ts:21-36,104-172`; `markets.ts:1004`; `logistics.ts:277` |
| NEW-3 | Medium | still-open | `headerMismatchOutcome`/`rockIngestionOutcome` still dead code | `harvest.ts:244-288` (test-only callers) |

---

## NEW-1 — Critical (still-open, NEW): root storage unit mismatch kills the run

**Evidence.** `isRootWeightUnit` treats `cwt`, `t`, `short_ton` as interchangeable (`src/farmbench/tools/registry/storage.ts:45-48`), capacity is normalized through `rootQuantityCwt` (`:100-105`), and `findOrCreateRootStructure` always creates `capacityUnit:'cwt'` (`:86-96`). `store_root_crop` accepts a weight-unit lot into any weight-unit structure (`:1297-1383`, `:1336-1341`) and writes `storageStructureId` (`:1389-1400`). But `assertStateInvariants#assertStorageAssignments` requires exact equality `structure.capacityUnit !== lot.unit → throw` (`src/farmbench/engine/state/invariants.ts:410-413`).

**Reproduced (seed 1, real path).** Potato/sugar-beet planted day 55; beet harvested day 150 as a 353 `t` lot with `storability:0.858`; `store_root_crop {lotId}` returned `OK` with `createdStructure:true, structureId:'ROOT-STORE-7'` (cwt); the next phase tick threw:

```
TypeError: inventory lot L-WO-002 unit does not match storage ROOT-STORE-7
  at assertStorageAssignments (state/invariants.ts:411)
  at runTick (tick.ts:91) -> endPhase -> advanceSessionPhase
```

Synthetic probes confirm the symmetric failure (a `cwt` potato lot in a `t` structure). Matching-unit structures store, decay and sell correctly, but neither the success result nor the failure result tells the agent a unit-specific structure is required.

**Fix.** In `store_root_crop`, reject mismatched units before mutating:

```ts
if (activeStructure.capacityUnit !== lot.unit) {
  return { state: workingState, code: 'ROOT_UNIT_MISMATCH',
    data: { structureId: activeStructure.id, lotUnit: lot.unit,
      capacityUnit: activeStructure.capacityUnit,
      enablingTool: 'build_root_storage' } };
}
```

and change `findOrCreateRootStructure` (`storage.ts:86-96`) to set `capacityUnit: lot.unit` when auto-provisioning. Optionally relax `invariants.ts:410-413` to accept any two root weight units, but the tool-side guard is the minimal safe change. Add a regression test: harvest `sugar_beet` (unit `t`) → `store_root_crop {lotId}` → one `end_phase` succeeds with no throw.

---

## RC1 — Critical (FIXED since v1): fractional shrink crashed the run

**v1 finding.** `advanceStoredCropQuality` wrote `Math.round(q * keep * 1e6)/1e6`, a fractional quantity rejected by `assertStateInvariants#assertNonNegative`.

**Current evidence.** `src/farmbench/engine/crop-quality.ts:435-439` now writes `quantity: Math.round(lot.quantity * keep)`, `valueCents: Math.round(lot.valueCents * keep)`, and `:443` filters `lot.quantity > 0`. `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` documents that stored-crop shrink quantizes to safe-integer quantities.

**Probe.** Real 5,563 cwt potato lot decayed to 5,492 cwt over three nights (`Number.isSafeInteger === true`); synthetic 10,000 cwt → 9,624 cwt and 400 t → 382 t over ten nights, no invariant failure. **No fix required.**

---

## RC2 — Critical (FIXED since v1): sugar-beet lots had no storability

**v1 finding.** The beet branch of `harvestQualityOverlay` wrote only sugar/tare, so `store_root_crop` returned `NO_ROOT_QUALITY` and decay skipped the lot.

**Current evidence.** `sugarBeetStorability` (`crop-quality.ts:184-216`) derives `storability`/`curingDays` from the catalog root holding window via `rootHoldingDays` (`:173-182`); the beet overlay spreads `storability`, `curingDays`, `storageLossPct:0` (`:352-379`). The catalog root profile exists (`grain-handling.json:182-201`).

**Probe.** A real seed-1 beet harvest produced `storageQuality:{storability:0.858, curingDays:20, sugarContentPct:0.126, tarePct:0.06, storageLossPct:0}`, and `store_root_crop` accepted it (the subsequent night crash is NEW-1, not RC2). **No fix required.**

---

## NEW-2 — High (still-open, NEW): cold-seedbed planting is a silent zero-yield trap

**Evidence.** `germinationFactor` returns `0` when soil temperature is below the crop minimum (`src/farmbench/engine/varieties.ts:157`). `seedQuality` is clamped from that value (`crop-completion.ts:421-432`) and feeds `yieldPotential` (`:464-472`), so the stand's `yieldPotentialPerAcre` is 0. `harvestToInventory` still mints a lot with `quantity:0` (`harvest.ts:332-376`), appended at `crop-completion.ts:1049`; it disappears from inventory the next day with no notice.

**Probe.** Day-25 potato planting (inside the catalog window, `frostOverride:true`) produced `yieldPotential:0`, `cumulativeQuality:0.509`, a `0cwt` lot on day 146 and zero revenue. The identical run planted on day 55 produced `yieldPotential:393.9`, 5,563 cwt and +6,606,025¢ at sale.

**Fix.** Reject or prominently forecast zero germination at plant time in `createPlantingWorkOrder` (`registry-work-order-planting.ts:782-817`) — e.g. a `COLD_SEEDBED_ZERO_YIELD` code with the predicted `seedQuality`, or include expected yield in the `OK` result. Separately, skip zero-quantity lots in `harvestToInventory` / `crop-completion.ts:1049` and emit a `ZERO_HARVEST` notice naming the cause.

---

## NEW-5 — High (still-open, NEW): no profitable, calibrated root season

**Evidence.** `docs/reference/scripted-year-baseline.json` records profit −$55.5k/−$50.1k/−$48.6k on seeds 1/2/3, all `profitable:false`; the driver rotates only `corn_early`/`soybean` (`src/farmbench/runner/scripted.ts:22`). `lat.md/validity-evidence.md#Baselines` says no profitability floor is enforced because the seeds do not clear one. Root yield/price figures remain provisional (`README.md:7`; `crop-quality.ts:607-650`).

**Assessment.** A single well-timed potato lot grossed >$66k in the probe, so the economic ceiling is not the problem; the absence of a committed root baseline, calibration and published fixed-seed result is. **Fix:** calibrate root yield/price/storage-loss bands and publish a root-crop 365-day baseline; add a profitability floor only once a defensible strategy clears it.

---

## RC3 — High (FIXED since v1): no root capacity at opening / prerequisite undiscoverable

**v1 finding.** `store_root_crop` failed `INVALID_ROOT_STRUCTURE` until the agent discovered `build_root_storage`; no orientation tool advertised it.

**Current evidence.** `findOrCreateRootStructure` (`storage.ts:69-98`) auto-provisions a `ROOT-STORE-N` structure when `structureId` is omitted (`:1336-1341`); all root failures carry `enablingTool:'build_root_storage'` (`:1332,1359,1380`); `get_profit_levers` publishes `{id:'storage', label:'Store and grade root crops', tool:'store_root_crop'}` (`profit-opportunities.ts:58-63`); `manage_storage` returns `redirect:['store_root_crop']` for root profiles (`storage.ts:846-851`). `build_root_storage` remains available for explicit capacity/unit control.

**Probe.** `store_root_crop {lotId}` → `OK`, `createdStructure:true`. **No fix required** (but see NEW-1: the auto-created unit can be wrong for beets).

---

## RC4 — High (FIXED since v1): default root harvest stalled at activation

**v1 finding.** Activation accepted only `kind:'header'` implements scoped to the crop; root harvesters are `kind:'specialist'`, so an unheaded root harvest order failed `IMPLEMENT_INCOMPATIBLE`.

**Current evidence.** `harvestImplementCoversCrop` accepts `header` or `specialist` with matching `crop_scope` + `harvest` capability (`registry-work-order-activation.ts:755-775`); `rootHarvestBinding` lets an explicitly passed specialist lifter bypass the `kind !== 'header'` rejection (`:845-861`); with no header named, a fleet-wide covering implement is required (`:580-602`). Catalog specialists: `potato_harvester_2row`, `beet_defoliator_lifter` (`equipment.json:741-793`).

**Probe.** A real `harvest_field` with no `headerId` created an `active` order and minted a 5,563 cwt potato lot on day 154. **No fix required** for activation (the dead damage helpers are NEW-3).

---

## RC5 — High (still-open): rotation/blight/plough state hidden and interval unenforced

**Evidence.** `diseaseIntervalInoculum` (`crop-quality.ts:549-566`) still has **zero production callers** (grep: only `tests/unit/engine/agronomy-environment-depth.test.ts`). `get_field_status` probe output has no `cropQuality`, `fieldHistory` or `plowRequiredNext`. `scout_field`'s output (`field-work.ts:498-520`) has weeds/insects/disease, `pestQuality`, `epidemiology` — no `blightPressure`. The plough flag set at harvest (`crop-completion.ts:969-1008`) is warned about but never shown.

**Fix.** Surface `blightPressure`, last-four `fieldHistory` and `plowRequiredNext` in `get_field_status`; call `diseaseIntervalInoculum` in `createPlantingWorkOrder` and emit a `rotation_interval_short` warning (or a `ROTATION_INTERVAL_VIOLATION` code). See also NEW-4.

---

## RC6 — High (still-open): no crop-indexed label or blight product

**Evidence.** `CROP_PROTECTION_LABELS` still has four product-only keys, no crop index (`application-constraints.ts:467-525`); `fungicide-generic` keeps `stageCutoffStage:'grain_fill'` (`:519`). `catalog/data/products/crop_protection.json` lists the same four products. `work-order-label-checks.ts#applySprayLabelChecks` looks up by `productId` only (`work-order-label-checks.ts:101,270`), so no "legal on potatoes at this stage" question is asked. The protectant trigger for `potatoBlightTimingAdjustment` (`crop-quality.ts:750-768`) is therefore not deliberately satisfiable.

**Fix.** Add a crop-indexed `fungicide-blight` label/product with `crops:['potato']`, stage windows `vegetative`/`flowering`, REI/PHI/buffer, and evaluate it against the standing crop in `applySprayLabelChecks`.

---

## NEW-4 — Medium (still-open, NEW): two divergent disease signals

**Evidence.** Scouting's `disease` is `pestPressureComponents(...).disease` (`field-work.ts:394-463`), while the cure grade reads `field.cropQuality.blightPressure` computed from nightly weather/wetness (`agronomy.ts:697-723`, `crop-quality.ts:330-339`). The observable signal is not the priced one, so monitoring the scouts cannot predict the cure outcome.

**Fix.** Have `scout_field` publish the cure-driving `field.cropQuality.blightPressure` as a labelled, noisy field alongside the generic disease reading (`field-work.ts:498-516`), preserving Wave C's no-hidden-truth guarantee.

---

## RC7 — Medium (FIXED schema / still-open discovery)

**v1 finding.** `get_profit_levers` schema was `['action','dry_run']` (no `focus`); no `get_soil_status`; `sell_spot` cheat sheet omitted `lotId`.

**Current evidence.** `focus` is in `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:84`) and merged into every fallback schema by `fallbackArgKeysFor` (`:145-152`); probe confirmed `focus` is exported. Still open: `get_soil_status` does not exist anywhere (probe `SCHEMA ... MISSING`; the real tool is `get_soil_report`), and `providers/prompt.ts:120` still reads `sell_spot: ['crop','qty']`.

**Fix.** Register a `get_soil_status` alias (or add it to prompt hints) and change the cheat-sheet line to `sell_spot: ['crop','lotId','qty','scheduleHaul']` with the `crop === lot.productId` note.

---

## RC8 — Medium (FIXED settlement / still-open channels & grade)

**v1 finding.** Grade/settled value did not reach cash; bin/spoilage bypassed roots; grade never decayed; `sell_product` redirect unreachable; duplicated delivery slots.

**Current evidence (fixed parts).** `GRADE_DISCOUNTS` covers emitted grades with a safe default (`market-sale-paths.ts:21-44`); `settledLotPriceCents` resolves lot value and is used by `sell_spot` (`markets.ts:430-463`) before settling the same lot via `sellSpotLot` (`:508-528`). Probe: grade `US No. 2`, price 1,197¢/cwt, +6.6M¢ cash. `deliverySlots` deduped via `new Set` (`storage.ts:1418-1424`). `manage_storage` weight-unit `rootMoveResult` redirects to `sell_spot`/`sell_direct` (`storage.ts:146-209`). Grain drying is not required for roots (probe `dryingFeeStatus:'not_applicable'`; `drying.ts:226` still rejects non-`bu` lots, which is correct here).

**Still open.** Nightly decay never changes `lot.grade` (`crop-quality.ts:435-440`). `sell_product` still redirects crops to `settle_elevator` (`markets.ts:1004`), which root lots cannot reach (`logistics.ts:266-286`). `sell_direct` picks the first matching lot and prices from market × channel premium (`market-channels.ts:305-310,493-523`), with no `lotId`/grade path. Bin-prep/mixing spoilage remains grain-only.

**Fix.** Regrade on decay; make the redirect root-aware (`redirect:['sell_spot']`); add `lotId` + `settledLotPriceCents` to `sell_direct`; either extend bin economics to weight units or scope `lat.md/crop-operations.md#Hauling and storage` to grain explicitly.

---

## NEW-3 — Medium (still-open): dead header/rock damage helpers

**Evidence.** `headerMismatchOutcome` and `rockIngestionOutcome` are defined in `src/farmbench/engine/harvest.ts:244-288` with **zero production callers** (grep finds only `tests/unit/engine/crop-protection-harvest-settlement.test.ts`), while `lat.md/crop-operations.md#Harvest losses and field history` advertises them as real losses.

**Fix.** Wire both into `applyHarvestCompletion` near `crop-completion.ts:900-930` using the bound implement and a `RockTrapState`, or delete them and update the lat.md section so the docs stop promising unrealised damage.

---

## Verification note

No `lat.md/` files were changed by this audit (only new documents under `agent-readiness-v2/root-crop-storage-farmer/`), so the knowledge graph is unaffected. `lat check` was attempted in the post-task step but returns "Check failed" with no diagnostics in this workspace — the same environment limitation recorded at `agent-readiness/implementation-status.md:190` (the `lat` CLI is not installed and the MCP wrapper emits no diagnostics). Source fixes above are proposals only — none were applied.
