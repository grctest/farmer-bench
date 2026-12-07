# Stage 4 — Premium field

Question: inspect `BuyerStanding.premiumPct`; is it ever read by a price calculation, or only
computed and stored?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Field | `apiary-quality.ts#BuyerStanding.premiumPct` (454), set at 535-539 | Computed from the band table. | source-verified |
| Sale read | `registry-livestock-sales.ts:1001-1008` | Recomputes `buyerStandingPremiumPct(authoritativeBand)`; does not read the stored field. | source-verified |
| Observation read | `observe-views.ts:1220-1222` | Also derives from the band. | source-verified |
| Gate parameter | `buyerChannelGate.premiumPct` (967, 987) | If supplied it would be honoured, and the sale supplies the recomputed value. | source-verified |

## Trace

The stored `premiumPct` field on a persisted `BuyerStanding` record is write-only: both the sale
and the observation recompute the premium from the band through the canonical table. This is
deliberate single-authority behavior, but the field itself is dead and could drift from the table
if it were ever edited. See F20-1.

## Verdict: Partial (band premium is live; the stored field is unread)
