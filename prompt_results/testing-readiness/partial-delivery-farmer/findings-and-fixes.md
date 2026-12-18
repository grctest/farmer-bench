# Findings and fixes - partial-delivery farmer

Ranked by severity. Evidence classes: `source-verified (file:line)`, `runtime-probed`.

## F19-1 (Low) - over-requested head is silently clamped instead of refused

- **Evidence:** `source-verified (src/farmbench/engine/livestock-value.ts:43-49, 159)`,
  `runtime-probed`.
- **What:** `HeadValueRemoval` publishes only `herd`, `headRemoved`, `valueRemovedCents`
  and `removedAnimalIds`. `headRemoved = Math.min(requestedHead, herd.head)`, so a
  request for 1,060 head on a 60-head herd removes everything and reports success. The
  caller can only detect the truncation by comparing `headRemoved` with its request.
- **Probe:** 60-head opening herd, request 1,060 -> `headRemoved: 60`, remaining 0, and
  no key matching `/exceed|truncat|request/` on the result.
- **Why it matters:** the value identity still holds, but a mistaken delivery quantity
  is hidden. The `sellLivestock` handler guards `head > herd.head` before calling, so the
  tool path is safe today; any other caller of the exported helper is not.
- **Fix:** add `requestedExceededHead: true` (and the requested count) to the result, or
  throw a typed domain refusal; callers that mean "remove all" should pass `herd.head`.
- **Regression scenario:** positive - a full removal by exact head keeps working;
  negative - requesting one more head than exists returns a flagged partial instead of
  a silent full removal.

## Confirmed-strong behaviours

- Fractional or negative head throws `RangeError` before any state change (runtime).
- `valueRemoved + remaining === startingValue` on every accepted removal, with
  deterministic largest-remainder apportionment (runtime).
- Zero head returns the same herd object; full removal forces zero remaining value.
- `buyerStandingBlock` refuses a blacklisted buyer with `BUYER_SUSPENDED` before
  pricing, and the neutral regulator weight yields exactly 1 (runtime).
- The opening state passes both `assertLedgerBalanced` and `assertStateInvariants`, and
  a rejected fractional sale leaves cash, herd and session unchanged (runtime).
