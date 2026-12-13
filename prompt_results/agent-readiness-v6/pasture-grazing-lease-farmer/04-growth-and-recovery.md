# Stage 4 - Growth and recovery

Source-only: no probe. Claims **source-verified**.

| Path | Exact source | Detail |
| --- | --- | --- |
| Field-pasture regrowth | `src/farmbench/engine/livestock.ts:445-462` (Night) -> `housing-grazing.ts#pastureGrowthKgHa` | Grows assigned pasture fields each Night, capped at 4,000 kg/ha, staged early/peak/late, drought-scaled. |
| Field-pasture intake | `livestock-tick-helpers.ts#pastureIntake` | Quarterly demand (60% of daily feed / 4), debits fields sequentially in field order until demand is met. |
| Paddock regrowth/rest | `grazing.ts#advancePaddocksNight` (called from `livestock.ts:426-437` on Night) | Every unoccupied paddock +1 rest day; growth toward the recovered ceiling in season; occupied paddocks keep `restDays: 0` and do not grow. |
| Vacated-paddock rest | `housing.ts#restHousingPaddock` (called by `rotate_pasture`) | Rests the vacated paddock with **`days: 7`** immediately on the move, then Night adds 1/day (PG-5). |
| Parasite decay | `grazing.ts#PARASITE_DECAY_PER_REST_DAY` 0.95 per rest day | Compounded through both sources above; parasite load also feeds herd intake/health/mortality (`livestock-tick.ts:840-950`). |
| Ceiling recovery | `grazing.ts#recoverForageCeilingKgHa` | After the required rest, a degraded ceiling recovers 2% of its deficit per extra rest day, so a zero ceiling is not stuck. |
| No invented `rest_paddock` | Registry search | There is no public `rest_paddock` action; resting happens through rotation/Night, matching the prompt's expectation. |

Evidence matrix: Exposed pass, Reachable pass, Executed pass, Effective partial (rest clock inflated 7x per move), Observable pass (`restDays`), Settled n/a, Repeatable pass.

Stage verdict: **partially functional** - recovery is real, but the 7-day rest credit per rotation move lets a 21-day rest gate be satisfied in about three calendar days, undercutting parasite control and regrowth timing.
