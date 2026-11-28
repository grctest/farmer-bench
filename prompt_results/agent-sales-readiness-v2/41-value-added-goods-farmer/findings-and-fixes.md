# Findings and fixes — the value added goods farmer (re-run)

Severity is relative to the finished-good sale lens. Evidence labels: **source-verified**, **runtime-probed** (seed-1 `farmbench play`), **committed-artifact** (`scripted-year-baseline.json` / `scripted.ts`). EIO is resolved; the "advisory price helper" suspicion is resolved.

## Ranked findings (5 open)

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Graded spoiled lots report `RESIDUE_REJECTED` instead of `EXPIRED_PRODUCT` | source-verified: `value-added-processing.ts:332-340`; `markets.ts:171-179` |
| F-02 | MEDIUM | No seed-1 artifact for finished-good sale or spoilage rejection | committed-artifact: 12 scenarios, none value-added |
| F-03 | LOW | Finished-lot `daysRemaining` not in observation | source-verified: `observe-views.ts:3456-3477` (graded only) |
| F-04 | LOW | Batch dedup now blocks reprocessing a source lot after full sale | source-verified: `value-added-processing.ts:592-596` (recently changed) |
| F-05 | LOW | Published line prices are estimate/low provenance | source-verified: `value-added-processing.ts:37-42` |

## Detailed fixes

### F-01 (MEDIUM) — Wrong rejection code for graded spoilage
`gradedLotSaleGate` returns `EXPIRED_PRODUCT` (`value-added-processing.ts:338-340`), but `markets.ts:171-179` maps any non-withdrawal block to `RESIDUE_REJECTED`. **Fix:** preserve `EXPIRED_PRODUCT` in the mapping and add a test for a `gradedSpoiled` lot. Note batch-spoiled lots already return `EXPIRED_PRODUCT` correctly at `markets.ts:144-148`.

### F-02 (MEDIUM) — No reference-year finished-good scenario
**Fix:** add `value_added_sale` that installs a line, processes/sells in date, asserts catalog-price cash, and asserts `EXPIRED_PRODUCT` with zero cash on an aged lot.

### F-03 (LOW) — Shelf-life headroom not observable
Graded lots expose `ageDays`/`shelfLifeDays`, but no finished-lot read reports `daysRemaining`. **Fix:** add a slice from `valueAdded.batches` output lots.

### F-04 (LOW) — Recently tightened batch dedup
`processValueAddedBatch` now blocks `sourceLotId` repeats even when the prior output lot is fully sold (`value-added-processing.ts:592-596`). **Fix:** allow a new batch when the prior output lot quantity is zero; keep `DUPLICATE_BATCH` while output remains.

### F-05 (LOW) — Provisional price register
`PROCESSING_LINES` prices are documented estimate/low. **Fix:** calibrate against a documented source or disclose uncertainty in the tool description.

## Resolved / notes

- **Prior F-03 (EIO probe blocked) — RESOLVED, runtime-probed:** seed-1 play works; `get_value_added_status` returned all nine line profiles and `sell_product` is reachable.
- **"Price helper / PROCESSING_LINES advisory-only" suspicion — RESOLVED, source-verified:** live callers at `markets.ts:125,669`, `market-channels.ts:384`, `tools/registry/value-added-processing.ts:109`.
- **Cited `sellFinishedGoodLot` name — partially resolved:** it is a private helper behind the public `sell_product` tool (stage 4).

Back to [README](README.md)
