# Stage 4 - Two paths: manual sale versus `financial-lifecycle` auto-settlement

## Intended

The manual sale and the automatic settlement must not pay a credit twice or leave it unpaid.

## Source

Two automatic paths exist, both Night sweeps:

1. `expireEcosystemRecordsForState` (`ecosystem-markets.ts:667-759`), called from `sweepComplianceFilings` (`compliance.ts:319`). On expiry of a verified record it pays `record.settlementQuoteCents` and stamps `note`, `settledYearIndex`, `settledDay`.
2. `advanceFinancialLifecycles` (`financial-lifecycle.ts:59`, ecosystem block `:246-300`), called from `finance/lifecycle-night.ts:39`. On expiry it pays `ecosystemCreditPaymentCents(program, creditsIssued)` and stamps `note`.

Manual: `settle_ecosystem_credits` (`advanced-systems.ts:2134-2220`) pays the same formula and stamps `note`.

Dedupe: every path checks `note === 'credits settled'` (or `settledYearIndex`/`settledDay` via `ecosystemCreditsSettled`, `ecosystem-markets.ts:360-366`). Whichever runs first wins; the other skips.

## Assessment

No double payment by source inspection. Two residual issues:

- F2 (medium): the dedupe is a permanent per-record flag. After a record is settled in one contract year, a later-year re-verification issues new credits (the spread preserves `note`), but the record can never settle again and NAV excludes it. Multi-year contracts therefore lose later-year payments.
- F6 (low): the two auto paths price from different bases (`settlementQuoteCents` fixed at verification vs current catalog price). Dedupe makes it harmless for double payment, but if a verified record has no quote, the compliance path marks it expired without paying and the lifecycle path then skips it (status no longer verified): a no-payment edge.

Runtime: not re-probed.
