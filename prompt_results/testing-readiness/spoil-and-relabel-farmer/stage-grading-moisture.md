# Stage: grading and moisture

## Evidence matrix

| Gate | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `mycotoxinRiskIndex` | yes | yes | sale + Night | yes | index | per lot | yes |
| `effectiveGradeForLot` | yes | yes | every grain outlet | yes | grade | per sale | yes |
| `settlementGradeCapForLot` | yes | yes | settlement | yes | sample cap | per sale | yes |
| `cropQualityRefusal` | yes | yes | settlement | yes | refusal | per sale | yes |

## Trace

- Tool/schema: sale and logistics tools call these helpers; callers cannot set grade.
- Registration/availability: `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:970`) is used by the market, channel, logistics and market-tool paths (grep at `markets.ts:785`, `market-channels.ts:146`, `markets-tool-sell-spot.ts`, `logistics.ts:1693`).
- Handler: `mycotoxinRiskIndex` (`drying.ts:918-962`) is `clamp(wetness × warmth × hours × coefficient, 0, 100)`, with an aerated equilibrium moisture only lowering the realized moisture and a DON composition authority. `effectiveGradeForLot` applies persisted refusal, crop refusal, bruise/chilling ceilings and the co-storage mycotoxin risk, returning `sample` at the threshold (`drying.ts:970-1064`).
- Engine mutation: read-only; Night stamps mate risk indexes (`applyCoStoredRiskIndexesNight`, `drying.ts:1192`).
- Scheduler/Night caller: `createMarketSystem` runs the stamp after grades age.
- Persisted state/invariants: the stamp is bounded and sorted.
- Observation/alert: risk readouts in `observe-views`.
- Ledger/NAV: `sample` is a grade haircut, not a deletion.

## Assessment

The moisture-to-grade gate is state-derived and shared: a caller grade label cannot clear a persisted refusal, and the same `sample` threshold is used at every grain outlet. `mycotoxinRiskIndex` saturates at 100 but is monotone in moisture, temperature and hours. No defect found in this family.

## Evidence class

Source-verified (file:line). Runtime not re-probed.
