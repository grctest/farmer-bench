# Stage 4 — Payment (`eco-carbon-cover`)

Verdict: **fully functional**. Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Source symbol |
|---|---|---|
| Engine price | `ecosystemCreditPaymentCents(program, credits) = round(credits × program.credit_price_cents)` | `engine/ecosystem-markets.ts#ecosystemCreditPaymentCents:563–571` |
| No caller price | `settle_ecosystem_credits` accepts only `recordId`; price derived from catalog and persisted credits | `tools/registry/advanced-systems.ts:1593–1633` |
| Once-only | `note === 'credits settled'` returns `ALREADY_SETTLED`; successful settlement stamps the note | `advanced-systems.ts:1613–1615, 1651–1668` |
| Ledger | `cash` debit / `other_income` credit posted once | `advanced-systems.ts:1634–1659` |
| Night settlement | `expireEcosystemRecordsForState` settles verified records at their stored quote at term end; called from `engine/compliance.ts:250` | `ecosystem-markets.ts:477–560` |
| NAV | `ecosystemCreditsNavCents` values verified unsettled records; `computeNav` includes the bucket | `ecosystem-markets.ts:391–409`; `engine/scoring.ts:180/592–698` |

## Complete trace

- **Tool/schema**: `settle_ecosystem_credits { recordId }`; no price argument exists.
- **Reachability**: record must be `verified`, `note` not settled, payment > 0.
- **Execution**: handler posts ledger and stamps note; rejection codes `UNKNOWN_RECORD`, `NOT_VERIFIED`, `ALREADY_SETTLED`, `NOTHING_TO_SETTLE`.
- **Scheduler/Night**: Night auto-settlement avoids a stranded credit at one-year term end.
- **Persisted state/invariants**: record note and ledger/cash persist across ticks.
- **Observation**: settlement returns `paymentCents` and the settled record.
- **Ledger/NAV settlement**: once-only at both tool and Night paths (same note guard).
- **Evidence limitation**: no dispatcher probe; once-only behavior is a static code-path finding.
- **Conclusion**: all gates pass.
