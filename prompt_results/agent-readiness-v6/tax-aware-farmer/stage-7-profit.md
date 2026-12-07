# Stage 7 - Profit

Reconcile tax due, refunds, penalties, property tax, capital gains, prepaid assets, debt and
terminal NAV across the season and a second filing cycle.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Filing, prepayment, property tax and NAV read tools. |
| Reachable | Pass | All reachable with cash/land. |
| Executed | Pass | `file_tax_return` settles; `postUnderpaymentPenalty`/`taxAuditNight` assess at Night. |
| Effective | Partial | Tax due is real, but capital gains never enter tax due (TX-51-C) and the prepaid readout is wrong (TX-51-A). |
| Observable | Pass | `get_nav_breakdown`, `get_financial_report`. |
| Settled | Pass | `postLedgerEntry` balances; NAV via `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Repeatable | Not established | A second filing cycle was not probed. |

## Trace

- Cost sources: income tax (`finance-tax.ts:326-347`), underpayment penalty (`tax.ts:778-794`),
  audit assessment (`tax-audit-night.ts:126-147`), property tax (`property-tax.ts:127-148`).
- Offsets: prepayments (`finance-tax.ts:293-309`), refunds (`:311-324`).
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- NAV: `computeNav`.
- Source symbols: `estimatedTaxDue` `src/farmbench/engine/tax.ts:351`,
  `underpaymentPenalty` `src/farmbench/engine/tax.ts:356`.
- Evidence class: source-verified arithmetic; **historical** for profitability.

## Result

- **Technical support:** yes - elections, prepayments, filings, penalties and property tax are
  connected.
- **Economic viability:** not verifiable. Seed 42 was not run; neither seed-1 nor generic reference
  profitability would establish this persona. Whether deliberate election timing beats a passive
  season over 365 days needs an authorized dispatcher probe.
