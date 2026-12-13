# Stage 3 - Best and worst time to hire: lag windows and production cycles

Verdict: **Fully functional**.

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Two-day lag scheduled | `addInfoDays(..., SPECIALISTS.nutritionist.lagDays)` | source-verified: `src/farmbench/engine/consultation.ts:415-418` |
| Lag enforced | `advanceConsultationNight` resolves only at/after arrival | source-verified: `consultation.ts:527-545` |
| Horizon guard | reply crossing the year boundary is refused before charging | source-verified: `consultation.ts:419-433` |
| Ration/FCR/mineral state visible before committing | `get_herd_status`, `get_livestock_guide`, welfare/mineral readouts and observation expose ration, growth and mineral flags | source-verified: `lat.md/livestock-systems.md#Nutrition and growth`; `src/farmbench/tools/livestock/livestock.ts:50-88` |
| Early consult possible | a nutrition consult needs no active deficiency, so a balanced herd wastes the fee | source-verified: `consultation.ts:306-360` |
| Late advice still usable | freshness window is 90 days, far longer than the 2-day lag | source-verified: `consultation.ts:105-107,433-445` |
| No expedite | fixed lag, no priority path | source-verified: `consultation.ts:52-60,415-418` |

## Notes

- No runtime timing was probed; the lag arithmetic is source-derived.
