# Stage 5 — Permanence and expiry

**Verdict: Works — both helpers have live callers.** This is the key source check: clawback and expiry are not paper-only.

**Design intent.** `lat.md/marketing-channels.md` expects permanence reversals and contract expiry to settle; the prompt explicitly asks for live callers.

**Source-verified trace (S).**
- Clawback: `#ecosystemPermanenceClawback` (`ecosystem-markets.ts:586-...`) returns a bounded `clawbackCents`, `status:'verified'|'cancelled'` and `reason:'permanence_breach'|'reversal'|'none'`; it is called by `#cancelEcosystemEnrollmentRecord:412-431`, which has a live tool caller `tools/registry/programs.ts#cancel_ecosystem_enrollment:940`.
- Expiry: `#ecosystemRecordExpired` (`:434-446`) compares `endsYearIndex`/`endsDay`; `#expireEcosystemRecords` (`:449-469`) flips enrolled/pending/verified to `expired`; `#expireEcosystemRecordsForState` (`:477-...`) additionally auto-settles verified records at their engine-derived `settlementQuoteCents` via `postLedgerEntry` (`:501-...`) and stamps note `'credits settled'`.
- **Live Night caller:** `engine/compliance.ts:12,250` invokes `expireEcosystemRecordsForState(state, clock)` in the Night/compliance sweep, so expiry and auto-settlement run every day without an explicit agent call.
- Manual settlement: `tools/registry/advanced-systems.ts#settle_ecosystem_credits:1593-1640` guards `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE` and posts the payment.

**Runtime probe (R).** `ecosystemRecordExpired({endsYearIndex:0,endsDay:365},0,365) = true`.

**What works / gaps.** Clawback and expiry are both reachable and settled. Gap: `verifyEcosystemCreditsForYear` and the auto-settlement use different credit bases (contract years vs one year vs `settlementQuoteCents`), so a multi-year record's verified credits and its final payment can diverge unless the quote is recomputed at verification (it is, at `:277`/`:324`).

**Fix.** None required; optionally assert in `expireEcosystemRecordsForState` that `settlementQuoteCents` equals `ecosystemCreditPaymentCents(program, creditsIssued)` before posting (Low, consistency guard).
