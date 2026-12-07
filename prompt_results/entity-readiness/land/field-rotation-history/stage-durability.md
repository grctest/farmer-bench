# Stage 11: History durability and invariants

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Field cap + unique years | `invariants-extra.ts:1964-1982` `assertHistoryAndGradedLots` (cap 4, year uniqueness, non-negative yield) | source-verified |
| Zone cap + order + dedup | `invariants-extra.ts:1983-2009` (cap 4, `yearIndex >= previousYear`, `cropId:yearIndex` dedup) | source-verified |
| Zone/field consistency | `field-history.ts:339` `mergeFieldZoneHistoriesToField`, used by `withFieldAndZoneHistory`/`withFieldZoneHistories` | source-verified |
| One entry per harvest | `crop-completion-harvest.ts:150-170` (update-in-place), `crop-zones.ts:1219` `appendZoneHistory` | source-verified |

The invariant rejects an out-of-order or duplicated zone history entry and a
field history with duplicate years. This **contradicts** the prompt's caveat
"F-06 per-zone series lack invariant/dedup coverage" — the coverage is present in
current source. Likewise the caveat "F-04 harvest never refreshes
`field.zoneHistories`" is resolved: `crop-zone-commit.ts:502` mirrors zone
histories after every zone harvest.

History is not report-only: it feeds `continuousCornFactorForHistory` at harvest
(`crop-completion-harvest.ts:603`) and `zonedRotationPenaltyFactor` in agronomy
(`agronomy.ts:2035`).

Stage 11 verdict: **fully functional** (source-verified); persistence across a
real tick/year boundary is not re-probed.
