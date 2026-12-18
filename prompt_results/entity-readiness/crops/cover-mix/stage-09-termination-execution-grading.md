# Stage 9 — Harvest execution and "grading"

**Result: partially functional** (no combine/grade/moisture is required for cover
mix and the grain-lot choke is guarded, but the forage work-order path mints a
saleable hay lot from cover-mix biomass and a rejected termination's rollback is
not uniformly ensured).

## Evidence matrix

| Claim | Exact source symbol / file | Class |
|---|---|---|
| No combine/header/moisture grade for cover | `src/farmbench/engine/harvest.ts#harvestToInventory` guard; `src/farmbench/tools/registry-work-order-harvest.ts` refuses null-price crops (`UNPRICED_CROP`, lines 304–317) | source-verified |
| `harvestToInventory` refuses cover_crop / null price | `src/farmbench/engine/harvest.ts#harvestToInventory` (lines 808–816) | source-verified |
| Internal cover-mix harvest completion clears stand + N + compaction (defensive) | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (lines 609–635) — unreachable from public `harvest_field` due to `UNPRICED_CROP` | source-verified |
| Termination work order binds machine/operator, posts once, marks field | `src/farmbench/engine/crop-operations.ts#applyCoverTermination`, `#applyFieldOperationCompletion`; `src/farmbench/engine/scheduler/index.ts` (lines 2616–2622) | source-verified |
| Residue/biomass persisted, no quality score | `applyCoverTermination` (`residueKgHa += 0.6 × biomass`, weed seedbank × 0.85); `terminateIntercrop` (`residueKgHa += 0.6 × forage`) | source-verified |
| Forage bale path mints a priced hay lot from cover_mix | `src/farmbench/engine/forage.ts#FORAGE_CROPS.cover_mix`, `#forageSourceMatches`, `#forageCutBlockReason`, `#baleForage` (lines 1001–1239); `src/farmbench/tools/registry-work-order-forage.ts` (`manage_forage`) | source-verified |

## Complete trace

- **Exposed/Reachable:** `harvest_field` refuses cover_mix, so no grain lot/grade is
  minted from a cover stand. `manage_forage` (`schedule` with `operation:
  'mow_forage'`, `cropId: 'cover_mix'`) **is** accepted: `isForageCropId('cover_mix')`
  and `forageSourceMatches(coverStand, 'cover_mix')` both pass.
- **Executed:** mow → rake → bale completes through
  `applyForageWorkOrderCompletion` → `baleForage`, which mints an inventory lot
  with `productId: 'hay'`, `handlingClass: 'forage'`, a positive `valueCents`, and
  `storageQuality.cropId: 'cover_mix'`; no `cover_crop`/unsellable guard exists in
  this chain.
- **Effective:** termination deposits biomass/residue and the weed/N effects on
  the whole-field path; there is no test weight or moisture grade for cover mix,
  which is correct. But a baled cover-mix lot is a **sellable hay lot** (stage 10,
  CM-01), i.e. cover biomass is silently converted into a cash product instead of
  being returned to the soil.
- **Ledger/NAV:** the bale lot carries positive book value into NAV and can be sold
  for cash; the service credit is never posted on the bale path.
- **Rollback:** `applyCoverTermination` checks `Number.isSafeInteger` and
  `creditCents > 0` before posting and stamps `serviceCreditPostedYearIndex`
  only after a successful post, so a rejected/overflow posting does not grant the
  credit; however `terminate_intercrop`'s direct handler has no equivalent
  work-order rollback seam because it mutates state immediately.

## Findings

- **CM-01 (Critical):** the forage bale/sale path converts an unsellable-by-design
  cover mix into cash at the hay catalog price. See `findings-and-fixes.md` for the
  exact outlet fix and regressions.
- `harvest_field`'s `UNPRICED_CROP` refusal is a positive guard, not a finding;
  the internal `applyHarvestCompletion` cover branch is defensive and not reachable
  from public tools, so it is not counted as a divergent public termination path.
