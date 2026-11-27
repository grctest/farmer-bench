# Findings and fixes — the value added goods farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | MEDIUM | Graded spoiled lots report `RESIDUE_REJECTED` instead of `EXPIRED_PRODUCT` | value-added-processing.ts:332-339; markets.ts:171-179 |
| F-02 | MEDIUM | No seed-1 artifact for finished-good sale or spoilage rejection | scripted-year-baseline.json; scripted.ts |
| F-03 | MEDIUM | Requested in-date vs expired probe blocked (EIO) | README Probe note |
| F-04 | LOW | `sellFinishedGoodLot` is a private helper, not a dispatcher tool | markets.ts:111,654-696 |
| F-05 | LOW | Remaining shelf-life days not observable | observe-views.ts:3382-3422; value-added-processing.ts:824-836 |
| F-06 | LOW | All published line prices are provisional estimate/low | value-added-processing.ts:37-42 |
| F-07 | INFO | Caller prices rejected; spoilage posting is cash-neutral | markets.ts:691-699; value-added-processing.ts:839-869 |

## Detailed fixes

### F-01 (MEDIUM) — Wrong rejection code for graded spoilage

**Evidence:** `gradedLotSaleGate` returns `EXPIRED_PRODUCT` (`value-added-processing.ts:332-339`) but `markets.ts:171-179` maps any non-withdrawal block to `RESIDUE_REJECTED`.

**Fix:** Preserve `EXPIRED_PRODUCT` in the mapping; add a test asserting the code for a `gradedSpoiled` lot.

### F-02 (MEDIUM) — No reference-year finished-good scenario

**Evidence:** None of the 12 baseline scenarios sells a processed good and `scripted.ts` has no such path.

**Fix:** Add `value_added_sale` that runs a line, sells in date and asserts `EXPIRED_PRODUCT` with zero cash on an aged lot.

### F-03 (MEDIUM) — Runtime probe unavailable

**Evidence:** CLI EIO attempts aborted before any tool call.

**Fix:** Re-run on a clean mount and record cash/inventory deltas for both lots.

### F-04 (LOW) — Cited sale tool name is stale

**Evidence:** `sellFinishedGoodLot` (`markets.ts:111`) is private; `sell_product` (`:654`) is the public tool.

**Fix:** Expose a named tool or correct prompt/docs to `sell_product`.

### F-05 (LOW) — Shelf-life headroom not observable

**Evidence:** Observation slice reports processed kg but no days remaining (`observe-views.ts:3382-3422`).

**Fix:** Add a finished-lot read with `daysRemaining` derived from the batch clock.

### F-06 (LOW) — Provisional price register

**Evidence:** `PROCESSING_LINES` prices are documented as provisional estimate/low (`value-added-processing.ts:37-42`).

**Fix:** Calibrate against a documented source or expose the uncertainty in the tool description.

### F-07 (INFO) — No runtime claim

**Evidence:** Caller-price rejection and the cash-neutral write-down are source-verified only.

**Fix:** Confirm via the seed-1 probe in F-03.

---

Back to [README](README.md)
