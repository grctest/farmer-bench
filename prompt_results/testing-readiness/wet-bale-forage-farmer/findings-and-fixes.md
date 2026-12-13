# Findings and fixes

Ranked by severity. All `source-verified`; no runtime probe.

## F-M1 (Medium) — Spoilage writes inventory value down without a ledger posting

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` spoilage block (`:715-729`) versus the combustion block (`:762-781`); `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` (`:885-925`).
- **Why:** spoilage reduces the inventory lot's quantity and value through `consumeInventoryQuantity`, which lowers NAV (`src/farmbench/engine/scoring.ts:805-807`), but no `losses`/`inventory` posting is made. The combustion branch in the same function does post a balanced loss. As a result the ledger `inventory` account balance and the balance sheet stay overstated relative to NAV, and the spoilage expense is invisible in profit and loss.
- **Exact fix:** post `losses` debit / `inventory` credit for `lossKg * lot.valueCentsPerKg` (or the exact value reduction returned by `consumeInventoryQuantity`) under a per-lot/day once-key, matching the combustion posting; or derive the `inventory` account balance from the lots so the two cannot diverge.
- **Positive regression scenario:** one Night of field-stack spoilage must leave the ledger `inventory` balance equal to the summed lot values and show the loss in the expense accounts.
- **Negative regression scenario:** a lot with zero loss must leave the ledger byte-identical.

## F-M2 (Medium) — Per-day flooring makes storage loss exactly zero for small lots

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:720-726`).
- **Why:** `lossKg = floor(trackedKg * dailyLossRate)`. At the field rate (4%/30 ≈ 0.00133) any lot under ~750 kg loses 0 kg per day, forever; at the barn rate (0.5%/30 ≈ 0.000167) any lot under ~6,000 kg loses nothing. A 1,000 kg barn lot therefore never spoils, which contradicts the documented monthly loss and lets a wet bale keep its full value indefinitely.
- **Exact fix:** carry a fractional remainder (e.g. `pendingLossKg` on the lot) and consume whole kilograms only when the accumulator reaches 1, or keep an exact fractional quantity and floor only at the inventory/settlement boundary.
- **Positive regression scenario:** a 1,000 kg field-stack lot must lose about 40 kg over 30 Nights, and a 1,000 kg barn lot about 5 kg.
- **Negative regression scenario:** a lot at exactly the capacity boundary must never be over-consumed.

## F-L1 (Low) — The >22% heating, unsaleable and sale-block branches are unreachable

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#baleForage` (`:922-924`), `#advanceForageNight` (`:712`, `:798-810`), `#haySiloHeatingRisk` (`:309-323`), `#forageLotSaleBlockReason` (`:325-348`); `src/farmbench/engine/crop-quality.ts:1339`.
- **Why:** baling refuses `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22), and a stored lot's moisture never changes, so `moisturePct > 22`, `heating = moisturePct >= 22`, `unsaleable`, and the `haySiloHeatingRisk` sale block can never trigger for a baled lot. The 1.6x moisture multiplier is likewise dead (and crop-quality uses `>= 22` where forage uses `> 22`). The wet-bale consequence is then only the 4%/month physical loss plus combustion, not the heating downgrade the code describes.
- **Exact fix:** either allow baling up to the severe gate and let the >22 branches run, or lower the heating/sale-block thresholds to the safe-band ceiling so the documented downgrade is reachable; align the two moisture comparisons on one constant.
- **Positive regression scenario:** a bale at 21% moisture held in warm storage past the holding threshold must be refused at sale with `WET_BALING_COMBUSTION_RISK`.
- **Negative regression scenario:** a bale below the safe band must never be blocked or marked unsaleable.

## F-L2 (Low) — Combustion risk is a static stamp with no downward path

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#baleForage` (`:1025-1038`), stored at `:1090`; read only at `:734`.
- **Why:** `combustionRiskPct` is computed once at baling from moisture and never recomputed or decayed. Since stored bale moisture never falls (no drying path), a wet bale keeps the same nightly fire probability for its whole life, even long after it would have cured. The risk is also not surfaced as a field on the status readout other than through the lot record.
- **Exact fix:** derive the nightly risk at read time from persisted moisture and elapsed holding (with a drying curve), or decay the stored risk as holding hours accrue; expose it in `manage_forage` status.
- **Positive regression scenario:** two identical wet bales held 1 and 180 days must not carry the same fire probability.
- **Negative regression scenario:** a dry bale must stay at zero risk.

## F-L3 (Low) — The forage lot's `qualityPct` decay has no economic consumer

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/forage.ts#advanceForageNight` (`:798-810`); `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (`:1333-1365`).
- **Why:** the lot `qualityPct` is read only by the lab test base (`:818`) and status; NAV and sale use the inventory lot's `grade`, `storageLossPct` and `valueCents`, which are written by the separate `advanceStoredCropQuality` pass. The prompt's "quality downgrade from persisted moisture and storage type" is therefore split across two records, and the forage Night's own downgrade (`-1` on a ~0.13%/day roll, `-2` only in the unreachable heating branch) is nearly inert.
- **Exact fix:** consolidate on one quality record: either make the forage lot `qualityPct` drive the inventory grade/value at sale, or remove the duplicate downgrade from `advanceForageNight` and document `advanceStoredCropQuality` as the sole quality authority for forage lots.
- **Positive regression scenario:** a field-stack bale must sell for less after six months than the same bale sold immediately, with the difference traceable to one quality record.
- **Negative regression scenario:** a barn bale's quality must not be downgraded twice in one Night.

## Summary

Counts: Critical 0 · High 0 · Medium 2 · Low 3. All findings source-verified; none runtime-probed.
