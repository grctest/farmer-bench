# Stage 2 - Obligation source

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (obligations-night.ts:63-...) derives from live state only:

- unpaid wages payable with their payroll deadline (85-110);
- payable scheduled items (`PAYABLE_SCHEDULED_KINDS`, 112-122);
- recorded `state.obligations` with year wrap;
- term-loan balances (139-...);
- premiums, lease rent and tax installments via the same record kinds;
- horizon clamped to 1..365, default 30, with items filtered to `[start, start+horizon]`.

The read-only `get_upcoming_obligations` tool exposes the same items, and the observation's `cashFlow` reuses them, so the payable wall and the tool cannot disagree (`lat.md/finance.md#Obligations, tax, and bankruptcy`).

## What is broken or missing

- The horizon has no lower bound on overdue items beyond `ordinal < start` - overdue items are filtered out (obligations-night.ts:81-83), so an obligation past its due day disappears from this list exactly when it is most urgent (though it may still exist in `state.obligations` and be shown by the near-term branch, which has no lower bound, observe-views.ts:5100-5107).
- The default 30-day window is used by `cashFlow` and by callers that omit a horizon; the named lease-rent branch uses 60 (observe-alerts.ts:806-817).

## Fix

- Include overdue items (`overdue: true` already exists in the item type) instead of filtering them out, or explicitly return them in a separate `overdueItems` array.
