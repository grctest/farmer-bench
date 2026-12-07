# Findings and fixes — storage, cold chain and quality cascade

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/05-storage-cold-chain-and-quality-cascade/`
report exists in this workspace, so there is nothing to mark resolved or still-open. Per-product
prior audits under `prompt_results/consequences/{animals,crops}/` are historical only and were
not treated as current truth.

## F-01 — Pre-sale storage readout computes a different mycotoxin index than the sale gate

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
- **Exact fix:** in `grainStorageRiskReadout`, resolve the same `grainHandlingCatalog` profile
  for `lot.productId`, pass `{ profile, donRiskPct }` into `mycotoxinRiskIndex`, and default
  `grainTemperatureC` to `lotBinTemperatureC(lot)` when the lot carries bin temperature. Keep
  one shared helper so the readout and the gate cannot drift.
- **Positive regression:** an oats lot at 16% moisture, 30 C and 40 wet hours → readout index
  and `sampleGradeSuspected` equal the value `effectiveGradeForLot` uses; for a lot with
  `donRiskPct` above the malting reject band, the readout flags suspicion.
- **Negative regression:** a dry, cool, clean corn lot → readout stays `dry_safe` with
  `sampleGradeSuspected: false`, and the sale gate returns its premium grade; no false alarm.

## F-02 — Next-day spoilage readout omits the bin-prep and storage-sensitive multipliers

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/drying.ts#grainStorageRiskReadout` (lines 1373-1384)
  calls `wetBinSpoilageBu(lot.quantity, 24, WET_BIN_SPOILAGE_RATE_PER_HOUR)` with the default
  prep multiplier, whereas the Night path (`#grainNightShrinkLoss`, lines 346-357, called from
  `market-system.ts:561`) applies `prepMultiplier` and `STORAGE_SENSITIVE_SPOILAGE_MULTIPLIER`.
- **Why it matters:** `nextDaySpoilagePct` understates the actual next-night loss in a neglected
  or vermin-exposed bin and for a `storage_sensitive` crop, so the readout can look safer than
  the settlement.
- **Exact fix:** pass the structure's `binPrepSpoilageMultiplier` and the crop's storage-sensitive
  flag into `grainStorageRiskReadout` (or reuse `grainNightShrinkLoss` for the one-day estimate).
- **Positive regression:** neglected bin, storage-sensitive crop → readout next-day spoilage
  matches the one-night `grainNightShrinkLoss` loss within rounding.
- **Negative regression:** prepped, ordinary bin → readout unchanged from today's baseline.
