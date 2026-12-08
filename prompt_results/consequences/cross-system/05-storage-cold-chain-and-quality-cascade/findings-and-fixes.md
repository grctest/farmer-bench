# Findings and fixes — storage, cold chain and quality cascade

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade/`
report exists in this workspace, so there is nothing to mark resolved or still-open. Per-product
prior audits under `prompt_results/consequences/{animals,crops}/` are historical only and were
not treated as current truth.

## F-01 (Medium, corrected scope) — Pre-sale storage readout computes a different mycotoxin index than the sale gate

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (line 1369:
  `mycotoxinRiskIndex(moisturePct, grainTemperatureC, hours)`) versus
  `src/farmbench/engine/drying.ts#ownMycotoxinRiskIndexForCoStorage` (lines 1148-1158), which
  passes the catalog handling profile, `lotBinTemperatureC(lot)` and `donRiskPct`, and
  `#effectiveGradeForLot` (lines 1055-1063), which grades `sample` at
  `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`.
- **Why it matters:** the operator-facing readout (`preSaleStorageRiskView`, surfaced by
  `observability.ts:340`) and the buyer-facing gate disagree. For a mold-prone crop (for
  example oats with a lighter test weight, which raises the profile coefficient) or a lot with
  a stamped field DON risk, the readout can report `sampleGradeSuspected: false` while
  `effectiveGradeForLot` returns `sample` at settlement. The readout also defaults the grain
  temperature to 25 C instead of the lot's persisted `grainTemperatureC`.
- **Enhancement correction (source-verified):** the divergence is wider than stated. The
  readout also omits the co-storage contagion uplift the gate applies
  (`coStoredMycotoxinRisk`, `drying.ts:1059-1063`), so a clean lot beside a heating mate can
  show `sampleGradeSuspected: false` while the gate grades it `sample`. The `get_storage_status`
  tool also passes ambient `airTemperatureC` into `preSaleStorageRiskView`
  (`tools/registry/observability.ts:340`), not the lot's `binTemperatureC`/`grainTemperatureC`;
  the 25 C default applies only to the observation slices
  (`observe-views-slices.ts:117,169`). Re-verified: `drying.ts:1369` versus `:1148-1158` and
  `:1055-1063` (source-verified).
- **Exact fix:** in `grainStorageRiskReadout`, resolve the same `grainHandlingCatalog` profile
  for `lot.productId`, pass `{ profile, donRiskPct }` into `mycotoxinRiskIndex`, and default
  `grainTemperatureC` to `lotBinTemperatureC(lot)` when the lot carries bin temperature. Apply
  `coStoredMycotoxinRisk` to the readout index before the threshold test, and have every caller
  pass the lot's bin temperature. Keep one shared helper so the readout and the gate cannot
  drift.
- **Positive regression:** an oats lot at 16% moisture, 30 C and 40 wet hours → readout index
  and `sampleGradeSuspected` equal the value `effectiveGradeForLot` uses; for a lot with
  `donRiskPct` above the malting reject band, the readout flags suspicion.
- **Negative regression:** a dry, cool, clean corn lot → readout stays `dry_safe` with
  `sampleGradeSuspected: false`, and the sale gate returns its premium grade; no false alarm.

## F-02 (Low, partly invalidated) — Next-day spoilage readout omits the bin-prep and storage-sensitive multipliers

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (lines 1373-1384)
  calls `wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)` with the default
  prep multiplier, whereas the Night path (`#grainNightShrinkLoss`, lines 346-357, called from
  `market-system.ts:561`) applies `prepMultiplier` and `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`.
- **Why it matters:** `nextDaySpoilagePct` understates the actual next-night loss in a neglected
  or vermin-exposed bin and for a `storage_sensitive` crop, so the readout can look safer than
  the settlement.
- **Enhancement correction (source-verified):** the storage-sensitive half is now
  implemented: `grainStorageRiskReadout` applies `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`
  (`drying.ts:1381`) and `preSaleStorageRiskView` resolves the catalog flag through its
  callback (`drying.ts:1422-1433`, `observability.ts:340-346`). The remaining defect is the
  bin-prep multiplier (still the default 1 at `drying.ts:1376`) plus a branch mismatch: the
  readout always uses the wet-bin 24 h curve, while `grainNightShrinkLoss` dispatches
  staged-outdoor, wet-bin, neglected and prepped branches (`drying.ts:333-379`).
  Re-verified: `drying.ts:1373-1384` versus `:346-357` (source-verified).
- **Exact fix:** pass the structure's `binPrepSpoilageMultiplier` and the crop's storage-sensitive
  flag into `grainStorageRiskReadout` (or reuse `grainNightShrinkLoss` for the one-day estimate).
- **Positive regression:** neglected bin, storage-sensitive crop → readout next-day spoilage
  matches the one-night `grainNightShrinkLoss` loss within rounding.
- **Negative regression:** prepped, ordinary bin → readout unchanged from today's baseline.

## New findings (enhancement pass)

### NEW-01 — Dockage/inspection readout uses a third mycotoxin formula

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-views-slices.ts:316-321` computes
  `mycotoxinRiskIndex(lot.moisturePct, 20, lot.wetHoldingHours ?? 0, { donRiskPct: lot.donRiskPct })`
  with a hard-coded 20 C and no catalog handling profile, then compares it with
  `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` to set `inspectionRecommended` (`:326-329`).
- **Why it matters:** this is a third, independent mycotoxin authority besides the storage
  readout (`drying.ts:1369`) and the sale gate (`drying.ts:1148-1158`). A warm lot (bin
  temperature above 20 C) or a mould-prone crop is under-scored here, so the inspection
  recommendation can disagree with both the storage readout and the grade the buyer applies.
- **Exact fix:** replace the inline call with `ownMycotoxinRiskIndexForCoStorage(lot)` (or a
  shared `lotMycotoxinRiskIndex` helper) so all three readouts derive from one function.
- **Positive regression:** a 16%-moisture oats lot at 30 C with 40 wet hours →
  `inspectionRecommended` uses the same index as `effectiveGradeForLot`.
- **Negative regression:** a dry, cool corn lot → risk 0 and no inspection recommendation,
  as today.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F-01 | Corrected (scope extended; Medium) |
| F-02 | Corrected (storage-sensitive half invalidated; Low) |
| NEW-01 | New (Low) |

Counts: 0 confirmed, 2 corrected, 0 invalidated, 1 new.
