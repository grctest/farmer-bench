# Stage 09 — Profit, invariants and repeatability — MMP

Gate classification: **Settlement Pass; Economics source-derived only; Repeatability Partial (F-07)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: 25,000¢ initial + permit quote at 1,000 AU | `manure-management.ts:13`, `:246-258`, `compliance.ts:511` |
| source-verified: annual 15¢/AU bounded 1,500–50,000¢ | `manure-management.ts:15-19`, `:182-195` |
| source-verified: late penalty 10% capped 45,000¢ | `compliance.ts:502-505`, `:602-605` |
| source-verified: 5-year retention | `manure-management.ts:22`, `tools/registry/compliance.ts:144` |
| source-verified: no NAV bucket for compliance fees | `scoring.ts#navCore:722-743` |
| committed-artifact: provisional, unverified submission | `lat.md/compliance-trade.md#Compliance filings:11` |

## Full implementation trace

Public tool/action: `file_report`, `get_mmp_status`, `get_manure_applications`.

Schema/registration: single entries.

Availability: ≥500 AU, cash, catalog.

Handler → engine mutation: initial/annual fees posted, plan records retained through `yearIndex + 5`.

Scheduler/Night: arrears sweep with once-only markers; repeats in later years.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: balanced `professional_fees`/`fines` postings; fees leave NAV with no asset/liability offset.

Invariants: plan state and retention years validated.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

An MMP-required farm pays 25,000¢ initially, plus 25,000¢ construction-review fee at ≥1,000 AU, plus 15¢/AU per year bounded to 1,500–50,000¢; a missed annual update costs 10% of that fee capped at 45,000¢. These are pure cash outflows with no NAV credit. No fixed-seed MMP-specific margin was measured; generic reference-year profitability does not establish MMP economics.

## Conclusion

Fees and penalties are durable, once-only and invariant-checked across a year boundary. The compliance entity is a cost center by design, with partial observation and no NAV representation.
