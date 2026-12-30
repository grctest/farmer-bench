# Stage 4 — Condition and mortality

**Goal:** trace reserve quality, condition drift and daily mortality after hazard
exposure; verify the effect persists across ticks and is observable before irreversible
head loss.

**Evidence class:** `source-verified`. No runtime probe.

## Trace

Hazard → health → condition/mortality → persistence → observation:

1. **Feed-time** `healthPenalty` lowers `herd.healthPct` immediately
   (`registry-livestock.ts#feedLivestock`).
2. **Night** `hazardHealthPenalty` (from the active-lot downgrade) is passed into
   `herdSufficiency`:
   - `nextHealthPct = max(0, herd.healthPct - deficiency*1.5 - hazardHealthPenalty)`
   - `conditionOffset` target includes `hazardHealthPenalty`, so the measured condition
     drifts down.
   (`src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency`)
3. **Condition drift** — `src/farmbench/engine/livestock-reserves.ts#conditionDrift`:
   base `+0.02/day`, minus feed shortfall (0.25·shortfall), water shortfall
   (0.35·shortfall), thermal, disease, low health. Hazard exposure reaches condition
   through the reduced `feedQuality` (feed sufficiency) and through the lower health.
4. **Daily mortality** — `src/farmbench/engine/livestock-reserves.ts#dailyMortality`
   plus `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`:
   - base `0.0002`; + feed shortfall 0.02, + water 0.035, + condition < 3, + health < 0.6,
     + thermal, + crowding, + disease, + age, + colostrum, + deficiency.
   - `settleMortality` adds `hazardMortality` (0.02 at full hazard factor) to
     `extraMortalityRate`, which feeds a carried `mortalityDebt`; integer head loss is
     settled and the dead-stock write-off is posted
     (`src/farmbench/engine/livestock.ts`, `livestockWriteOffEntries`,
     `LIVESTOCK-MORTALITY:<year>-<day>-<phase>` once key).
   - `HERD_ATTRITION` notice is raised with a cause string
     (`livestock.ts`), and mortality-due book value is posted through
     `livestockWriteOffEntries`.
5. **Persistence:** `healthPct`, `conditionScore`, `tickConditionOffset`,
   `tickMortalityDebt`, `feedQuality` are persisted on the herd; the tick reads and
   re-writes them every tick. Hazard exposure therefore compounds across ticks rather
   than expiring.
6. **Observability before irreversible loss:**
   - `get_herd_status` publishes `healthPct`, `conditionScore`, `bcsTrend`,
     `feedQuality`, `reserves`, and `care`.
   - `get_observation` publishes the herd detail (`healthPct`, `welfare`,
     `feedReserveKg`, `withdrawal`, `standstill`, …) and the `HERD_ATTRITION` notice
     is in `state.notices` (read via `get_notices`).
   - `dailyMortality` has no dedicated pre-death alert; the only advance signal is the
     falling `healthPct` / `conditionScore` and the `HERD_ATTRITION` notice after the
     fact.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Hazard health penalty feeds `nextHealthPct` | `livestock-tick-helpers.ts#herdSufficiency` | source-verified | pass |
| Condition drift reads feed sufficiency and health | `livestock-reserves.ts#conditionDrift` | source-verified | pass |
| Daily mortality includes hazard term | `livestock-reserves.ts#dailyMortality`; `livestock-tick-helpers.ts#settleMortality` | source-verified | pass |
| Integer head loss and write-off posted | `livestock.ts` (`livestockWriteOffEntries`, `LIVESTOCK-MORTALITY:...`) | source-verified | pass |
| Hazard effect persists across ticks | `HerdState.feedLot`/`feedQuality`/`healthPct`/`tickMortalityDebt` persistence | source-verified | pass |
| Pre-death hazard signal exposed to the agent | `get_herd_status` (`healthPct`, `conditionScore`, `feedQuality`); `get_notices` | source-verified | partial (no dedicated hazard alert) |

## Gate verdict

**Effective:** pass for `healthPct`, `feedQuality`, condition drift and mortality.
**Observable:** partial — the persisted numbers move, but no named hazard alert
precedes the head loss (see F4/F5).

