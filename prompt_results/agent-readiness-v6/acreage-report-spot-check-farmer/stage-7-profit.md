# Stage 7 — Profit

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Accurate vs sloppy reports | partial | accurate reports avoid spot-check withholding; sloppy ones can still pass if within 5% or if base-acre fallback matches | source-verified |
| Sequestration | pass | 5.7% cut on every FSA gross | source-verified |
| Receivable timing | pass | haircut until payment day, then cash | source-verified |
| Ledger/NAV | pass | cash once, receivable valued | source-verified |
| Second cycle | pass | year-scoped keys and payment day repeat each year | source-verified |
| Program sale/lien gates | pass | program-related gates read applications/closure | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | no fixed-seed comparison | not verifiable |

## Trace

- Cash/NAV: `fsaNetPaymentCents`, `postFsaArcPlc`, `grantReceiptsNight`, `scoreFarmRun`.
- Invariants: `assertStateInvariants`; no program-specific invariant exists beyond generic state checks (recorded as a gap, not assumed coverage).
- Symbols: `FSA_PAID_PREFIX`, `FSA_RECEIVABLE_HAIRCUT_PCT`.

## Notes

The persona's edge is real in source (spot-check tolerance and document closure decide payment), but the two-authority deadline contradiction and caller-asserted filing reduce the value of accuracy. No seed establishes profitability.
