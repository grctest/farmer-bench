# Stage 4 - Borrowing base

The rating and the pledge are supposed to size new credit together - but the
operating-line draw reads only a persisted limit and the collateral headroom,
and the standing band gives C and D the same terms as A/B.

## Evidence matrix

| Attribute | Value | Evidence |
|---|---|---|
| Draw engine | `borrowOperatingLine` checks `debt + amount <= operatingLineCents + headroom` | source-verified `src/farmbench/engine/finance.ts:273-311` |
| Draw handler | `borrow_operating_line` checks the persisted package limit + headroom | source-verified `src/farmbench/tools/registry/finance.ts:363-424` |
| Persisted limit | `lenderLineLimitCents(funds, year)` (set at filing time) | source-verified `src/farmbench/engine/lender.ts:417-425`, `finance.ts:379` |
| Rating read in draw | none | source-verified (no `creditRatingFromApplications` in `finance.ts:273-311` or the draw handler)
| Rating in consent only | D blocks *consent*, not the draw | source-verified `finance.ts:424-450` |
| Standing band | C/D -> `STABLE`; A/B -> `STRONG` | source-verified `src/farmbench/engine/lender.ts:1264-1276` |
| Band terms | STRONG/STABLE/WATCH all `{limitPct: 1, spreadPts: 0}`; RESTRICTED `{0.8, 1}` | source-verified `lender.ts:361-371` |
| Limit sizing | `operatingLineLimit(tierCap, borrowingBase, package, band)` | source-verified `lender.ts:379-404` |
| Covenant marker | unconsented new debt records a breach marker | source-verified `finance.ts:451-455` |

## Trace

`borrow_operating_line` -> persisted limit and headroom checks
(`finance.ts:379-424`) -> `borrowOperatingLine` (`finance.ts:273-311`) ->
cash/operating_loan ledger, debt updated. The credit rating is never read on
this path except to decide whether `consent: true` is granted
(`finance.ts:424-437`). The band that should encode the rating maps C and D to
the same terms as A/B, so even a fresh filing would not shrink the limit for a
defaulted borrower.

## Gates

- Exposed: **pass**.
- Reachable: **pass** - an operating line plus a draw.
- Executed: **pass** - draw posts once.
- Effective: **fail** (F2, F3) - a downgrade does not reduce the draw ceiling,
  the rate spread or the available products on the operating-line outlet.
- Observable: **pass** - `get_lender_status` reports the rating and limit.
- Durable: **pass** - persisted on the state.
