# Stage 5: Clawback and NAV

`ecosystemPermanenceClawback` must debit a later reversal and the credit value must land in NAV once with a visible verification deadline.

## Evidence matrix

| Trace item | Value | Source symbol | Evidence |
|---|---|---|---|
| Clawback math | permanence breach -> 2x paid; reversal -> paid*reversalPct | `engine/ecosystem-markets.ts:784-823` | source-verified |
| Cancel tool | `cancel_ecosystem_enrollment` (`programs`, `M/A/E`) | `tools/registry/programs.ts:1180-1285` | source-verified |
| Cancel handler | `cancelEcosystemEnrollmentRecord`, `yearsHeld = yearIndex - startedYearIndex` | `tools/registry/programs.ts:1208-1217`; `engine/ecosystem-markets.ts:601-621` | source-verified |
| Clawback ledger | fines debit / cash credit, **not capped by cash** | `tools/registry/programs.ts:1232-1249` | source-verified |
| Standing hit | processor standing reduced | `tools/registry/programs.ts:1258-1266` | source-verified |
| Day-aware years | `ecosystemYearsHeld` (day-aware) used by observation only | `engine/ecosystem-markets.ts:825-847`; `tools/registry/advanced-systems.ts:273-276` | source-verified |
| NAV value | verified-unsettled payment minus registry fee | `engine/ecosystem-markets.ts:581-598`, `772-781` | source-verified |
| Pending clawback in NAV | not subtracted; only shown by `get_ecosystem_markets` | `tools/registry/advanced-systems.ts:271-291`; `engine/scoring.ts:155` | source-verified |
| Verification deadline | contract end fields on the record | `engine/ecosystem-markets.ts:170-189`; expiry `623-658` | source-verified |

## Trace
Cancellation computes a clawback from the record's issued credits and years held, marks the record cancelled, and posts a fine paid from cash (which can drive cash negative because there is no `min(cash, fine)` cap, unlike the CRP breach path). NAV counts every verified, unsettled record at full credit value minus fee; it does not subtract `ecosystemPendingClawbackCents`, which is computed only for the observation view. A record that has not yet held its permanence years is therefore scored as an asset with no offsetting clawback liability.

The cancellation `yearsHeld` uses whole-year subtraction without the day adjustment that `ecosystemYearsHeld` uses, so a cancellation on a day before the anniversary can disagree with the observation's pending clawback.

## Gate classification
- Exposed/Reachable/Executed: **pass**.
- Effective: **partial** - clawback debits, but can overdraw cash uncapped.
- Settled/durable: **partial** - NAV omits the clawback liability.
- Observable: **pass** - `get_ecosystem_markets` shows `pendingClawbackCents` and `totalPendingClawbackCents`.
