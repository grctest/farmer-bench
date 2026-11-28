# Stage 4 — Payment

Verifies once-per-acre-year payment with no caller price.

| Claim | Evidence | Class |
|---|---|---|
| Engine price | `ecosystemCreditPaymentCents:563-571` = `round(credits × program.credit_price_cents)` | source-verified |
| No caller price | enrollment/verification schemas have no price argument | source-verified |
| Night posting | `expireEcosystemRecordsForState:477-560` posts `cash` debit / `other_income` credit with `ECOSYSTEM_CREDITS_SETTLED` notice | source-verified |
| Night caller | `engine/compliance.ts:250` calls expiry/settlement | source-verified |
| Once only | `note === 'credits settled'` guard (`:494-497`) | source-verified |
| Quote locked at verification | stored `settlementQuoteCents` used at settlement — EC-02 | source-verified |

**Trace:** verify → quote → Night expiry → ledger → cash → NAV. The payment day is visible via `ECOSYSTEM_RECORD_EXPIRED`/`SETTLED` notices.
**Verdict:** PASS with EC-02.
