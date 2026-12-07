# Stage 3: Night auto-settlement

Two Night paths can settle ecosystem credits: the finance lifecycle sweep and the compliance sweep. Both require the record to have reached its contract end.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | no tool; runs on Night tick |
| Reachable | **No, inside 365 days** | expiry gate (`financial-lifecycle.ts:245`; `ecosystem-markets.ts:623-635`) |
| Executed | source-verified (no probe) | |
| Effective | Yes when it fires | ledger pair (`financial-lifecycle.ts:262-278`; `ecosystem-markets.ts:696-708`) |
| Observable | Yes | `ECOSYSTEM_CREDITS_SETTLED` notice (`financial-lifecycle.ts:281-288`; `ecosystem-markets.ts:711-721`) |
| Settled/durable | Yes | note and/or typed fields (`financial-lifecycle.ts:289-293`; `ecosystem-markets.ts:722-727`) |
| Repeatable | Yes | guarded by note (`249`) / `ecosystemCreditsSettled` (`684`) |

## Trace

- Path A: `advanceFinancialLifecycles` (`financial-lifecycle.ts:59`) reads catalog programs (`242`), for each expired record (`245`), skips a settled note (`249`), pays `ecosystemCreditPaymentCents` (`257-260`), posts the pair (`262-278`), pushes a notice (`281-288`), and returns `{ status: 'expired', note: 'credits settled' }` (`289-293`). Called from `financialLifecyclesNight` (`finance/lifecycle-night.ts:35-39`) with catalog programs from `systems.ts:113-115`.
- Path B: `sweepComplianceFilings` calls `expireEcosystemRecordsForState` (`compliance.ts:321`), which settles an expired verified record from `settlementQuoteCents` unless `ecosystemCreditsSettled` or the prior status was not verified (`ecosystem-markets.ts:681-728`).
- Expiry math: `endsYearIndex = yearIndex + contractYears` (`170, 182-183`). A one-season record enrolled on year 0 ends on year 1, so `ecosystemRecordExpired` is false for the whole year-0 horizon (`623-635`).

## What works

When a record does expire, both paths pay once and mark it; the guards prevent a second payment from the other path.

## What is broken or missing

The entire auto-settlement stage is unreachable inside the benchmark horizon (F-05-1), and Path A can silently expire unpaid records (F-05-4). Path A also uses a weaker guard than Path B (F-05-3).

## Fix

Settle at the first Night after verification (or a season-close hook) with one shared, guarded engine function; never expire a verified record without a payment or an explicit skip notice.
