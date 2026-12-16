# Stage 5: Payment, permanence and stacking

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol |
|---|---|---|
| Exposed | `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, Night expiry | `advanced-systems.ts:2206`; `programs.ts:1692`; `ecosystem-markets.ts:723` |
| Reachable | Verified, unsettled record | `advanced-systems.ts:2223-2243` |
| Executed | Ledger entry once per record id | `advanced-systems.ts:2248-2265` |
| Effective | Catalog price in `habitat-acre-year`; clawback posts to `fines` | `ecosystem-markets.ts:810-818`; `programs.ts:1720-1784` |
| Observable | Settlement notice/marker; pending clawback preview | `ecosystem-markets.ts:398-408`, `:887-898` |
| Settled | Once key + marker; cash/payable clawback | same |
| Repeatable | Second settle `ALREADY_SETTLED` | `advanced-systems.ts:2226-2227` |

## Trace and notes

- **F-06 (High):** settlement is per record id (`ecosystemSettlementOnceKey`, `ecosystem-markets.ts:418-422`) and the conflict guard keys on `startedYearIndex` (`:288-299`), so two records from different start years can pay the same acre-year.
- **F-07 (High):** the habitat acre can back both a biodiversity credit and pollinator-friendly certification: `certificationHabitatWorkRecorded` counts any active `habitat` practice record as certification evidence (`src/farmbench/engine/certifications.ts:399-433`), and the certification premium is paid separately (`certificationPremiumPct`, `resolveCertificationSale`). The prompt's EB-07.
- **F-08 (Medium):** permanence is `min(5, contractYears)` (`ecosystem-markets.ts:189`), 1 year under the season tool, so the five-year clawback term rarely binds; NAV double-counts the paid fee (`:821-830`).

Findings: F-06, F-07, F-08.
