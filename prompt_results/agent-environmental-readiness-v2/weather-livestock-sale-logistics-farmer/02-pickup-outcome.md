# 2. Pickup outcome

## Scope

`processorPickupOutcome` under rain and heat, and whether bad weather actually forces
a miss.

## Mechanism (source-verified)

`src/farmbench/engine/livestock-health.ts`:

- Published thresholds (lines 413–421):
  `PICKUP_BASE_MISS_PROBABILITY = 0.03`,
  `PICKUP_WELFARE_MISS_PROBABILITY = 0.04`,
  `PICKUP_WEATHER_MISS_PROBABILITY = 0.25`,
  `PICKUP_FORCED_MISS_PRECIP_MM = 28`, `PICKUP_FORCED_MISS_TMAX_C = 35`.
- `processorPickupRisk` (lines 428–461) derives
  `weatherSeverity = clamp(max((precip − 8)/20, (tMax − 32)/8), 0, 1)`.
  Rain or heat at/above 28 mm or 35 °C sets `forced = true` and
  `missProbability = 1`. Otherwise
  `missProbability = min(1, 0.03 + welfareRefusal×0.04 + weatherSeverity×0.25)`.
- `processorPickupOutcome` (lines 476–539) draws a deterministic `uniform` on the
  `'livestock'` stream keyed by day, year, phase and `processing_pickup:${itemId}`.
  `draw < missProbability` is a miss. Reason priority is
  `WELFARE_REFUSAL` (welfare < 50) → `WEATHER` (severity > 0) → `BASE_RISK`.
  `penaltyPct` is 15 on welfare refusal, else `10 + round(weatherSeverity × 10)`.
- Night path `src/farmbench/engine/livestock.ts`, lines 689–785: only when
  `completedClock.phase === 'night'` and only for `kind === 'processing'` items whose
  `dueOrdinal === todayOrdinal`. Weather comes from
  `weatherForRunDay` for the **completed day** (lines 427–431), so the miss decision
  uses the actual weather of the due date. Welfare is the mean herd welfare over
  herds of the item's species (60 if none remain).

## Runtime probes

- Forced weather is a real forced miss: 50/50 draws missed with reason `WEATHER` at
  `precipMm = 30` (welfare 80); `processorPickupRisk` returns `forced: true`,
  `missProbability: 1` at 30 mm and at 36 °C.
- `seed1`, 365-day sweep: **4 forced-miss days** (days 102 = 37.4 mm, 113 = 59.2 mm,
  117 = 34.4 mm, 168 = 63.0 mm), **40 days** with `weatherSeverity > 0`, mean
  per-pickup miss probability **0.0466**.
- End-to-end `send_to_processing` probe on `seed1` (clock set to day 101, layer herd,
  pickup day 102): after the day-102 Night tick a `PROCESSOR_PICKUP_MISSED` notice
  fired with `reason = WEATHER`, payment cut 20% (150c on a 752c receivable) and due
  day moved 102 → 105.
- Unit regression `tests/unit/engine/livestock-dairy-depth.test.ts` ("a missed
  processor pickup reschedules and discounts the receivable") passes.

## Verdict

- Outcome: **pass** — bad weather does force a miss (rain ≥ 28 mm, heat ≥ 35 °C), and
  sub-threshold weather raises the miss probability through the same helper the
  observation publishes. The outcome is deterministic per seed and reason-labelled.
- Minor note (not a failure): when the whole herd has been removed by the sale, the
  outcome falls back to welfare 60 instead of the sold herd's real score; the
  `welfareScore`-driven refusal path is therefore unreachable for fully-depleted
  herds. Low severity.
- Evidence: `source-verified` + `runtime-probed`.
