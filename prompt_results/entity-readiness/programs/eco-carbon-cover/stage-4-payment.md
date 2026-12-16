# Stage 4: Payment

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `settle_ecosystem_credits` (recordId only); Night auto-settlement on expiry | `advanced-systems.ts:2206-2214`; `ecosystem-markets.ts:723` |
| Reachable | Record must be `verified`, unsettled, with a resolvable program | `advanced-systems.ts:2223-2243` |
| Executed | Ledger entry `cash` debit / `other_income` credit with once key `ecosystem:<recordId>` | `advanced-systems.ts:2248-2265` |
| Effective | Price from the program catalog (`credit_price_cents`), never a caller price | `ecosystem-markets.ts:810-818` |
| Observable | `ECOSYSTEM_CREDITS_SETTLED` notice; settlement marker `settledYearIndex`/`settledDay` | `ecosystem-markets.ts:398-408`, `:765-775` |
| Settled | Once key plus marker; cash re-derived from the ledger | `advanced-systems.ts:2240-2272` |
| Repeatable | Second settle returns `ALREADY_SETTLED` | `advanced-systems.ts:2226-2227`, `:2241-2243` |

## Trace and notes

- The explicit tool and the Night expiry hook share `ecosystemSettlementCents` and `ecosystemSettlementOnceKey`, so the two paths cannot double-pay one record (`ecosystem-markets.ts:374-422`).
- **F-05 (High):** the once key is per record id, not per field-acre-year. Two active records on one field started in different years can each verify one year of credits in the same crop year and both settle, paying the same acre-year twice. `ecosystemStackingConflict` compares `startedYearIndex`, not verification year (`ecosystem-markets.ts:288-299`).
- The Night hook settles only at record expiry (`ecosystemRecordExpired`, `:680-692`), so a short-term record must wait for its term to auto-settle; the explicit tool can settle earlier (`advanced-systems.ts:2206`).

Findings: F-05.
