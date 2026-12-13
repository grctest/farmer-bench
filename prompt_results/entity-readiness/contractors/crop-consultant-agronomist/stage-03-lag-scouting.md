# Stage 3 - Best and worst time to hire: lag windows and scouting

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Three-day lag scheduled | `addInfoDays(..., SPECIALISTS.agronomist.lagDays)` | source-verified: `src/farmbench/engine/consultation.ts:415-418` |
| Lag enforced | `advanceConsultationNight` resolves only at/after the arrival ordinal | source-verified: `consultation.ts:527-545` |
| Horizon guard | a reply crossing the year boundary is refused before charging | source-verified: `consultation.ts:419-433` |
| Crop stage / scouting state visible | field status, scouting records and `sprayThresholdBlock` expose stage, pressure and thresholds | source-verified: `src/farmbench/tools/registry/field-work-resistance.ts:118-265`; `lat.md/precision-agronomy.md#Scouting` |
| Early consult is possible but not forced | a crop consult needs no active pest, so consulting a clean crop is a wasted fee | source-verified: `consultation.ts:306-360` |
| Late consult can be absorbed | the reply arrives two days before the spray decision expires? (no expiry is attached to the reply; freshness is 90 days) | source-verified: `consultation.ts:105-107,433-445` |
| No expedite | fixed lag, no priority path | source-verified: `consultation.ts:44-51,415-418` |

## Notes

- Advice stays fresh for `STALE_ADVICE_DAYS = 90`, which is much longer than the three-day lag, so a late reply is still usable inside the crop season.
- No runtime timing was probed; the lag arithmetic is source-derived.
