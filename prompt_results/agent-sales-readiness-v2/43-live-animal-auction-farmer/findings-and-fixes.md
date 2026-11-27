# Findings and fixes — the live animal auction farmer

Severity is relative to the narrow lens of this audit (not whole-farm profitability). Every row is either a source-verified file/symbol caller chain or an artifact-verified reference-year gap; no runtime result is claimed.

## Ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | HIGH | Reserve-failed auction records no loss — state and ledger unchanged | registry-livestock-depth.ts:384-390; livestock-processing.ts:523-541 |
| F-02 | MEDIUM | No seed-1 artifact drives the sealed-bid auction tool | scripted.ts:1216-1226 |
| F-03 | MEDIUM | Requested reserve-met vs reserve-failed probe blocked (EIO) | README Probe note |
| F-04 | LOW | `auctionBidsFromPrice` not used by the live tool | quotes.ts:533 vs registry-livestock-depth.ts:366 |
| F-05 | LOW | `auctionSale` default commission is a literal 200 bps | livestock-processing.ts:482 vs :39 |
| F-06 | LOW | Reserve/fee terms not exposed pre-sale | observe-views.ts:797-822; registry-livestock-depth.ts:69-70 |

## Detailed fixes

### F-01 (HIGH) — Unsold auction has no loss

**Evidence:** `auctionSale` returns zeros and `RESERVE_NOT_MET` (`livestock-processing.ts:523-541`); the tool returns the original `state` unchanged with `code: 'AUCTION_UNSOLD'` (`registry-livestock-depth.ts:384-390`). No ledger entry, reputation change or persisted marker exists.

**Fix:** In the `!result.sold` branch, post a balanced loss entry for the published yardage/handling cost, call `adjustReputation(...)` for the failed outing, and persist an `auction_unsold:<herdId>:<day>` marker; return the mutated state.

### F-02 (MEDIUM) — No reference-year auction evidence

**Evidence:** `scripted.ts:1216-1226` uses `cull_livestock`, not `manage_livestock action:auction`.

**Fix:** Add `livestock_sealed_auction` with reserve-met and reserve-failed runs and assert cash/herd/loss deltas.

### F-03 (MEDIUM) — Runtime probe unavailable

**Evidence:** CLI EIO attempts aborted before any tool call.

**Fix:** Re-run on a clean mount and record both branches.

### F-04 (LOW) — Bid helper split

**Evidence:** `auctionBidsFromPrice` is called only by `quotes.ts:533`; the tool uses `auctionBidsForState`.

**Fix:** Make `auctionBidsForState` delegate to `auctionBidsFromPrice` or rename the quote helper to reflect its advisory role.

### F-05 (LOW) — Commission default drift hazard

**Evidence:** `auctionSale` uses `?? 200` at `livestock-processing.ts:482` while `AUCTION_BASE_COMMISSION_BPS` is `:39`.

**Fix:** Use the constant as the default.

### F-06 (LOW) — No pre-sale reserve/fee read

**Evidence:** Observation slice at `observe-views.ts:797-822` lacks the reserve fraction and fee schedule.

**Fix:** Add a `livestockAuctionTerms` read with enablingTool.

---

Back to [README](README.md)
