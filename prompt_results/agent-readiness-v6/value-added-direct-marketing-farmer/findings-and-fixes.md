# Findings and fixes - value-added + direct-marketing farmer

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

Ranked: Critical, High, Medium, Low.

## F10-02 - Shelf-life spoilage is applied only in the Night pass

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight`, `#finishedGoodSaleGate`
- **Why:** `finishedGoodSaleGate` blocks a lot when `batch.spoiled === true` (`value-added-processing.ts:443`), but `spoiled` is only set by `advanceProcessingNight`, which runs in the Night domain pass (`engine/labor-system.ts:500`). A finished lot whose shelf life ends during the day remains saleable until Night runs.
- **Exact fix:** In `finishedGoodSaleGate`, also compute expiry from `producedYearIndex * 365 + producedDay + shelfLifeDays` against `clock` and return `EXPIRED_PRODUCT` when the lot is past it; keep the Night haircut for the ledger write-down.
- **Positive regression scenario:** produce a batch, advance to exactly its shelf-life day, attempt a sale before Night, assert `EXPIRED_PRODUCT`.
- **Negative regression scenario:** produce a batch, advance one day short of shelf life, sell before Night, assert OK.
- Re-verified: `value-added-processing.ts:443` (gate tests only the persisted `spoiled` flag), `:931-938` (spoilage is set only when `now >= producedYearIndex * 365 + producedDay + shelfLifeDays`, inside the Night pass), `labor-system.ts:500` (Night caller). Source-verified.
- Fix assessment: Valid as written. The expiry arithmetic already exists at `:931-938`; mirroring it in the gate (which already receives `clock`) closes the day-time sale window without changing the one-time write-down.

## Resolved / not findings

- **F10-01 (prior High) resolved:** `finishedGoodSaleGate` now returns `FinishedGoodSaleBlockWithSpoilage` including `EXPIRED_PRODUCT` (`value-added-processing.ts:40-42,443`), and the specialty outlet rejects any non-null block (`markets-specialty.ts:967-983`).
- `record_isolation` has a live writer in `markets-specialty.ts`.
- `processValueAddedBatch` rejects a duplicate/consumed lot (no double-mint) and the shelf-life write-down is cash-neutral and one-time.
- Caller `grade`/`price`/`valueCents` are reported as `ignoredArgs` and never reach the output lot (`value-added-processing.ts:133-138,772-773`).
- Re-verified resolved claims: `markets-specialty.ts:966-984` (processed-lot gate rejects any non-null block); the gate is also enforced at `markets.ts:203`, `market-channels.ts:810` and `market-system.ts:1476`; the one-time write-down guard is `value-added-processing.ts:933-938,942-996`.

## Enhancement pass summary

| ID | Original severity | Disposition | Evidence |
| --- | --- | --- | --- |
| F10-02 | Low | Confirmed | `value-added-processing.ts:443`, `:931-938`; `labor-system.ts:500` |
| F10-01 (prior) | High | Confirmed resolved | `value-added-processing.ts:443`; `markets-specialty.ts:966-984` |
| record_isolation writer | - | Confirmed | `markets-specialty.ts` |
| one-time cash-neutral write-down | - | Confirmed | `value-added-processing.ts:942-996` |

Counts: confirmed 1 finding (plus the resolved-claim checks), corrected 0, invalidated 0, new 0. Runtime not re-probed; every disposition is source-verified.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-FUTURES-MARK` - Futures mark uses the entry quote (single price authority). Source: `engine/markets.ts; tools/registry/markets.ts; engine/market-system.ts`. Test: `tests/unit/engine/enh-futures-mark.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
