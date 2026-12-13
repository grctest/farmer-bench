# Gate 3 - Progressive and bounded

**Verdict: Pass.** Damage grows over multiple ticks and every channel is clamped to an explicit bound.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Repeated omission ticks (no feed/water/bedding/vet actions) over `manage_livestock`, `husbandry_task`, `graze_paddock` |
| Registration/availability predicate | Herd exists and is live (`head > 0`) |
| Handler | Engine tick only: `advanceHerdForTick` -> `herdSufficiency` -> `settleMortality` -> `updateLivestock` |
| Engine mutation | `conditionScore` (`conditionDrift`), `healthPct`, `tickMortalityDebt`, `disease.severity`, `disease.withinHerdPrevalencePct` |
| Scheduler/Night caller | `src/farmbench/engine/livestock.ts#createLivestockSystem` runs the tick each phase; Night branches apply the daily settlement |
| Persisted state | `conditionScore`, `conditionScoreHistory`, `healthPct`, `tickMortalityDebt`, `disease`, `head` |
| Observation/alert | `HERD_ATTRITION`, `PADDOCK_PARASITE_LOAD`, `HERD_PREVALENCE`, `WATER_AVAILABILITY_LOW`, `reserveAlerts` cover/condition alerts |
| Recovery action | Feed/water/bedding/vet/treat interrupts the drift and adds health |
| Buyer/disposal gate | `livestockSaleGate` reads the resulting `conditionScore`, `healthPct`, `clinicalSick` |
| Ledger/NAV settlement | Mortality write-off and feed consumption post; NAV reads remaining `valueCents` |
| Exact source symbol | `conditionDrift` (`src/farmbench/engine/livestock-reserves.ts:138-190`), `dailyMortality` (`:196-271`), `settleMortality` (`src/farmbench/engine/livestock-tick-helpers.ts:363-470`) |
| Evidence class | source-verified |

## Explicit clamps

- Condition score is clamped to `[1, 5]` on every drift (`conditionDrift:182`, and again in `herdSufficiency` `livestock-tick-helpers.ts:301-304`).
- Health is clamped to `[0, 100]` (`updateLivestock` `livestock.ts:310-326`, `adjustedHealthPct` `livestock-tick.ts:379-399`).
- Daily mortality rate is clamped to `≤ 1` and integer head loss is capped at current head (`dailyMortality:261-268`, `settleMortality:445-462`).
- Mortality debt is clamped to `[-0.999, 0.999]` so a fractional remainder carries instead of rounding a head up or down every tick (`settleMortality:463`).
- Within-herd prevalence mortality is capped at `WITHIN_HERD_MORTALITY_CAP = 0.0005` (`livestock-tick.ts:167-182`); aggregate incidence is capped at `WITHIN_HERD_INCIDENCE_CAP_PCT = 2` (`src/farmbench/engine/livestock-cohorts.ts#WITHIN_HERD_INCIDENCE_CAP_PCT`).
- Disposal compounding is capped at `DISPOSAL_COMPOUND_CAP_CENTS = 30_000` (`src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_CAP_CENTS`).
- Overstock condition penalty is capped at 2 points and mortality uplift at 0.05/day (`src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, `#overstockingMortalityUplift`).

## Derived progression (source arithmetic, not a runtime probe)

For a 6-head beef herd with the purchase starter reserve (216 kg feed, 900 L water):

1. Per tick need is `6 * 12 / 4 = 18 kg` feed and `6 * 50 / 4 = 75 L` water, so the starter reserve covers 12 ticks (3 days).
2. After that, `feedSufficiency = 0` and `waterSufficiency = 0` (absent pasture). `conditionDrift` moves by `0.02 - 0.25 - 0.35 = -0.58` per tick before disease/thermal terms, reaching the score floor of 1 quickly.
3. `dailyMortality` adds `0.02` (feed) + `0.035` (water) + condition and health terms; the debt accumulator crosses 1 within a few Nights, so head loss is progressive but never exceeds `head`.
4. `updateLivestock` additionally applies `-2.5` health per tick while `starved` is true, bounded at 0.

The exact day counts are seed- and weather-dependent and were not re-probed.
