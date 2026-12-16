# Findings and fixes — partial-delivery farmer

Source-verified; none runtime-probed.

## P-1 (Low) — over-requested head is silently clamped instead of refused

- **Where:** `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:140`).
- **What:** `headRemoved = min(requestedHead, herd.head)` means a request for more head than
  the herd holds removes everything and returns success. The caller cannot tell a full
  removal from a partial one except by comparing `headRemoved` with the request. This is
  documented as a cap, not a rejection.
- **Fix:** return a `requestedExceededHead: true` flag (or throw a typed domain code) so a
  caller that mis-specified the count sees the truncation explicitly. Handlers that intend
  "remove all" should ask for `herd.head`.
- **Why it matters:** the conservation identity still holds, but a silent truncation can
  hide a mistaken delivery quantity.

## Confirmed-strong behaviours

- Fractional or negative head throws before any state change.
- `valueRemoved + remaining === startingValue` is asserted on every accepted removal, with
  deterministic largest-remainder apportionment.
- `buyerStandingBlock` refuses a blacklisted buyer with `BUYER_SUSPENDED` before pricing in
  every outlet checked; `getBuyerStanding` is the single accessor.
- Batch rollback and the canonical code set keep a rejection non-destructive.
