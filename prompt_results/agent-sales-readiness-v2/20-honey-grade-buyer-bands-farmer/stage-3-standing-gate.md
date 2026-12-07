# Stage 3 — Standing and gate

Question: check `buyerStanding` and `buyerChannelGate`; does low standing actually block or
shrink a channel?

## Evidence matrix

| Item | Symbol | Evidence | Class |
|---|---|---|---|
| Standing | `apiqary-quality.ts#buyerStanding` (497-549) | Score from fulfilment, years, residue violations; band thresholds 85/60/30. | source-verified |
| Band premium | `apiary-quality.ts#BUYER_BAND_PREMIUM_PCT` (463-470) | preferred +6, reliable +2, watch 0, suspended -15. | source-verified |
| Gate | `apiary-quality.ts#buyerChannelGate` (963-993) | Suspended → blocked; else cap = `channelCapacityLb ?? 500`; price multiplier from band. | source-verified |
| Sale band | `registry-livestock-sales.ts:970-1009` | Worst persisted band, then the authoritative derived band can only make it worse. | source-verified |
| Capacity bands | `registry-livestock-sales.ts:995-1000` | preferred 2000, reliable 500, watch 100 lb. | source-verified |
| Block | `registry-livestock-sales.ts:1010-1034` | Suspended or over-cap returns the gate code and note. | source-verified |

## Trace

Standing is state-derived and can only be downgraded by a persisted band, never upgraded by a
caller. It both changes price (band premium) and limits quantity (lb cap), and suspended blocks
the sale outright.

## Verdict: Functional
