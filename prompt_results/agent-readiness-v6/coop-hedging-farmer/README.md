# 21 — Co-op and price-hedging farmer

- **Verdict: Partially functional**
- **Technical:** Partially supported — co-op membership/patronage/capital calls, forward/HTA contracts, options, futures with margin cure, negotiation and reputation all have exactly-one registry entries, engine-priced economics and live Night callers (source-verified); one Medium margin-cure defect and one Low negotiated-quantity defect remain.
- **Economic:** Not verifiable for this persona (runtime NOT re-probed; no seed run). Generic reference profitability is not persona evidence (README.md:3 scripted driver differs and is unprofitable seeds 1–3, committed-artifact).
- **Basis:** seed `1` label only · single ruleset · standard opening · 365-day horizon.
- **Evidence:** source-verified / committed-artifact / historical (prompt-note IDs re-checked) / runtime-probed = none.

## Stages
| # | Stage | Verdict (source) |
|---|---|---|
| 01 | Orientation | Pass |
| 02 | Co-op | Pass |
| 03 | Forward contracts | Pass (F21-01/02 historical verified fixed) |
| 04 | Options & futures | Partial — F21-01 margin cure |
| 05 | Negotiation & sale | Partial — F21-02 quantity, Low |
| 06 | Reputation & collections | Pass |
| 07 | Profit & repeatability | Partial; economics unverified |

## Findings
- **Medium F21-01** — `engine/market-system.ts#depositFuturesMargin:1164-1172`: any deposit, however small, clears `marginCallDeadlineDay`; `enforceFuturesMaintenance:1222-1253` then issues a fresh 3-day cure — token deposits defer liquidation indefinitely.
- **Low F21-02** (historical F21-03, still open) — `tools/registry/advanced-systems.ts#settle_negotiated_sale:600-608`: when the accepted offer has no persisted quantity, quantity falls back to caller arg then whole lot; lotId also caller-overridable over `session.subjectId`.
- **Verified fixed (historical):** F21-01 roll-fee and F21-02 cancel-fee overrides — `engine/marketing-contracts.ts#contractRollOutcome:1447-1478` / `#contractCancelOutcome:1513-1548`: out-of-band fees ignored with `ignoredFeeOverride:true`, published/catalog fee applies; in-band fees honored by design.
