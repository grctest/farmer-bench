# Stage 7 — Lifecycle aging

**Design claim.** `lat.md/finance-night.md#Lifecycle and household`: `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary.

**Source-verified chain.** `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` (`:35-44`) delegates to `advanceFinancialLifecycles(state, ctx.clock, {ecosystemPrograms})`. Its live caller is `engine/finance-system.ts:119` inside `createFinanceSystem`, which runs every Night and whose order is part of run hash (`lat.md/finance-night.md`: "Order is hash order").

`src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (`:59-410`) ages calendar-keyed records with `(clock.yearIndex, clock.day)` pairs:
- options: `optionExpired(position, clock.yearIndex, clock.day)` (`:80`; helper `options.ts:443-452` compares `yearIndex > expiresYearIndex || (yearIndex === expiresYearIndex && day >= expiresDay)`);
- negotiation sessions: `expireNegotiationSessions(sessions, clock.yearIndex, clock.day)` (`:211-215`);
- ecosystem records: `ecosystemRecordExpired(record, clock.yearIndex, clock.day)` (`:245`; helper `ecosystem-markets.ts:434-446` uses the same year+day comparison);
- land auctions/renegotiations: `closeExpiredLandAuctions` / `expireRentRenegotiations` (`:328,343`);
- tax/asset gains: `postTaxDepreciationNight`, `applyPendingAssetSaleGains`, `applyPendingLandSaleGains` (`:393-395`).

**What works.** Expiry uses an explicit `(yearIndex, day)` pair, so a record due on year 0 day 360 is expired on year 1 day 1 rather than re-opening; the Year-boundary convention is consistent with `absoluteRunDay` semantics. Notices use `yearIndex`/`day` (`pushNotice`, `:413-431`) so the agent can read the exact age.

**What is broken/missing.** The two-part comparison is correct but duplicated across four domain helpers rather than going through `absoluteRunDay`; a future helper that compares only `day` would silently regress. Also, `financialLifecyclesNight` itself is a thin wrapper with no year-boundary test of its own in the cited suites; no runtime probe was run here.

**Fix.** Route all expiry comparisons through a shared `absoluteExpiryReached(expiryYear, expiryDay, clock)` helper built on `absoluteRunDay`, and add a day-365→day-1 lifecycle golden test.

**Evidence class:** source-verified. No runtime probe run.
