# Stage 7 - Lifecycle aging

Confirm `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary.

## What works

- `financialLifecyclesNight` (`finance/lifecycle-night.ts:13-42`) calls `advanceFinancialLifecycles(state, clock, { ecosystemPrograms })` first in the Night chain, forwarding the catalog programmes.
- Every lifecycle predicate takes `(yearIndex, day)` and compares the year before the day, so a year boundary cannot re-open or skip a record:
  - options: `optionExpired(position, yearIndex, day)` = `yearIndex > expiresYearIndex || (=== && day >= expiresDay)` (`options.ts:487-496`);
  - ecosystem records: `ecosystemRecordExpired` compares `endsYearIndex`/`endsDay` the same way (`ecosystem-markets.ts:628-636`);
  - land auctions: `closeExpiredLandAuctions(lots, yearIndex, day)` (`lease-engine.ts:1106-1116`);
  - rent renegotiations: `expireRentRenegotiations` converts to absolute days (`yearIndex * 365 + (day - 1)`) and prefers the persisted decision deadline (`lease-engine.ts:1812-1841`);
  - negotiations: `expireNegotiationSessions(sessions, yearIndex, day)` (`negotiation.ts:580-588`).
- Settlements read the year index for stamps and once-guards (e.g. ecosystem settlement fields, `financial-lifecycle.ts:285-300`), so a settlement cannot repeat in the next year by losing its stamp.
- Structure wear is calendar-keyed by absolute day as well (`lat.md/finance-night.md#Lifecycle and structure wear`: every 30th day).

## What is missing

- Nothing found at the boundary. Records whose helpers compare only `day` without a year were not found in this chain; where a single day number is used, the caller passes an absolute-derived value.

## Verdict

Functional.
