# Equilibrium

## Scope

`aerationEquilibriumMoisturePct`, `aeratedMoisturePct`; does weather move grain moisture toward equilibrium?

## Evidence

- `source-verified`
- `runtime-probed` (`probes/probe-aeration-equilibrium.seed1.ts`, `probes/probe-weather-humidity.seed1.ts`)

## What works

- `aerationEquilibriumMoisturePct` (`src/farmbench/engine/drying.ts:1278`) maps the day's
  air temperature and relative humidity to a bounded equilibrium moisture
  (4–35 %), and `aeratedMoisturePct` (`src/farmbench/engine/drying.ts:1296`) moves the lot
  toward it exponentially with an engine-owned exchange rate
  (`AERATION_EXCHANGE_RATE_PER_HOUR = 0.1`, `src/farmbench/engine/drying.ts:676`).
- `aerateGrainLot` (`src/farmbench/engine/drying.ts:2369`) resolves the air from persisted
  weather (`weatherForStateRead`), never from caller arguments, and applies a real state
  mutation: lot moisture, dry-matter-shrink quantity, grade, value, `lastAerationAir`,
  `aerationFanHoursOnDay` and a `utilities`/`cash` ledger debit of
  `AERATION_FAN_COST_CENTS_PER_HOUR` (120 c/h) × hours. The stale caller-supplied air is
  ignored; the probe confirms the response echoes `airSource: 'weather'`.
- Rewetting air is held rather than applied: when the equilibrium is above the lot, the
  engine sets `aerationMode: 'held_rewetting_risk'` and leaves moisture unchanged
  (`src/farmbench/engine/drying.ts:2483-2493`).
- Night-pass persistence: `withAerationMetadata` stamps the approached equilibrium
  (`src/farmbench/engine/storage-logistics.ts:219`) and the Night market pass expires the
  stamp after 14 days or on moisture/temperature drift
  (`expireAerationEquilibria`, `src/farmbench/engine/storage-logistics.ts:179`, called at
  `src/farmbench/engine/market-system.ts:552`). `mycotoxinRiskContextForLot`
  (`src/farmbench/engine/drying.ts:1374`) reads the stamp to cap mould risk.

## Runtime numbers (seed 1, `manage_storage action=aerate airflowHours=24`, 1,000 bu corn)

| Day | RH % | Phase temp | Equilibrium % | Start % | End % | Fan cost | Mode |
|---|---|---|---|---|---|---|---|
| 143 afternoon | 36.8 | 41.0 °C | 10.20 | 20.0 | **11.1** | 2,880 c | drying |
| 200 afternoon | 56.6 | — | 14.04 | 20.0 | 14.6 | 2,880 c | drying |
| 250 afternoon | 70.7 | — | 16.86 | 20.0 | 17.1 | 2,880 c | drying |
| 276 afternoon | 84.8 | 4.1 °C | 19.58 | 20.0 | 19.6 | 2,880 c | drying |
| 276 afternoon | 84.8 | 4.1 °C | 19.58 | 12.0 | 12.0 | 2,880 c | held_rewetting_risk |

So weather moves grain moisture by **8.5 points** across the year for the same fan run.
A second call on the same day is refused: `PRECONDITION_FAILED` —
"daily fan-hour cap reached for this lot" (`AERATION_MAX_FAN_HOURS_PER_DAY = 24`).

## What is broken or missing

- **Refusal guidance bug (finding 2):** the fan-hour cap refusal returns
  `enablingTool: 'repair_machine'` because `aerateStorage`
  (`src/farmbench/tools/registry/storage.ts:1854`) tests `reason.includes('fan')` before
  `reason.includes('fan-hour cap')`. The `get_storage_status` branch is unreachable, and
  the agent is told to repair a machine when the fix is to wait for tomorrow's fan window.
- **Charged fan on a rewetting no-op (finding 5):** the 12 % lot on the day-276 humid air
  was charged 2,880 c while moisture stayed at 12 %. The mode is disclosed, but there is
  no refusal and no `force` opt-in, so an agent that blindly fans every day pays for
  nothing.
- **No "is this air worth running?" economics in the tool**: an aeration call with a 0.4
  point expected drop (20 %→19.6 %) still runs the full 24 h. This is mostly an agent-side
  decision, but the tool response could publish the expected drop before charging.

## How to fix

- Reorder the refusal mapping in `src/farmbench/tools/registry/storage.ts#aerateStorage`:
  test `fan-hour cap` first and return `enablingTool: 'get_storage_status'`; then test
  `fan is out of service` → `repair_machine`. Delete the dead branch.
- In `src/farmbench/engine/drying.ts#aerateGrainLot`, refuse a rewetting run with
  `PRECONDITION_FAILED` (`reason: 'aeration air is wetter than the lot'`) unless an
  explicit `force: true` argument is supplied; at minimum, skip the ledger debit when the
  moisture does not move.
