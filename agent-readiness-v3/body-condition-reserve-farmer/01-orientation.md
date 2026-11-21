# Stage 1: Orientation - `get_herd_status`

## Intended behavior

The condition watcher orients by calling `get_herd_status` and must see, per herd:
condition score, trend direction, reserve days, and quality. The design states the
status tool publishes care ages and neglect flags so an agent can see due feed, water,
bedding, vet and inspection work without hidden truth
(`lat.md/livestock.md#Herds`; `lat.md/nutrient-herd-detail.md#Body condition and hazards`,
`#Reserves and mortality`). The placeholder contract advertises "herd condition,
feed/water quality, frozen waterers ... status"
(`src/farmbench/tools/registry/foundation.ts:61-69`).

## What works now (seed 1)

- `get_herd_status` is exposed, available with a herd present, and returns OK. Probe day 1
  returned `healthPct:100`, `conditionScore:5`, `feedQuality.qualityScore:1`,
  `waterQuality.qualityScore:1`, `feedReserveKg:0`, a full `care` block (lastFedDays,
  lastWaterDays, `neglected`, `reasons`), `colostrum`, `minerals`, `standstill`, and
  breeding/dairy fields.
- The `care` block is ledger-derived (`careStatus`, foundation.ts:181) and does flag
  overdue feed/water once a chore has been logged (probe: after one feed/water action and
  3 days, `care.reasons:["feed","water"]`, `neglected:true`, `healthPenaltyPerDay:3`).
- `detail=cohort|individual` paths exist and are paged (`foundation.ts:142-258`).

## What is broken or missing now

- **No water reserve volume.** `herdStatus` base object (`foundation.ts:156-229`) includes
  `feedReserveKg` (line 182) but never `waterReserveL`. A probe logging `waterReserveL`
  from the status result got `undefined` on every day, even after 4000 L was added. The
  watcher cannot see how much water it has from this tool.
- **No BCS trend or reserve days.** The returned object has no `bcsTrend`,
  `conditionScoreHistory`, `feedDaysRemaining`, or `waterDaysRemaining`. Those live only
  in `get_welfare_report` and `manage_livestock action=reserves` respectively.
- **Freeze is hardcoded to calm.** `waterQuality.frozenFraction` defaults to
  `waterFreezeFraction(10)` (`foundation.ts:171`) = 0 regardless of weather. Probe day 1
  status reported `frozenFraction:0` while `manage_livestock action=reserves` reported
  `tMinC:-1.8`, `frozenWaterFraction:0.43`, and a "water frozen" alert. The status tool
  actively hides the freeze the watcher exists to catch.
- **No alert in the primary observation.** `buildObservation` herd block
  (`src/farmbench/engine/observe.ts:684-724`) omits condition/trend/reserve days, and its
  alert list (observe.ts:909-939) has no reserve, freeze, or BCS-trend alert. `forageAlerts`
  (observe.ts:927) is the only reserve-adjacent alert and covers home-grown feed cover,
  not herd reserves. A dying, never-fed herd (probe day 4-7) had `care.reasons:[]` and
  `neglected:false`, so even care alerts stayed silent until the first chore.

Findings F-02 (status fields + freeze) and F-05 (no observation alert).

## Exact fixes

1. In `src/farmbench/tools/registry/foundation.ts#herdStatus`, add `waterReserveL:
   herd.waterReserveL ?? 0`, and for tracked herds add
   `bcsTrend: bcsTrend(herd.conditionScoreHistory ?? [])` (import already available
   pattern from `animal-care.ts`).
2. Replace `waterFreezeFraction(10)` at foundation.ts:171 with a weather-derived value:
   call `dailyWeather(context.seed, clock.day).tMinC` (as
   `registry-livestock-depth.ts:151-161` does) and pass it to `waterFreezeFraction`, with
   the existing `heated`/`qualityScore` from `herd.waterQuality`.
3. Add `feedDaysRemaining`/`waterDaysRemaining` to status by reusing
   `reserveQualityReport` with catalog per-head needs multiplied by `herd.head`
   (see 03-reserves.md / F-01 for the scaling fix).
4. Add a `reserveAlerts(state)` producer in `observe.ts` that emits `feed under N days`,
   `water frozen`, and `condition falling` per herd, and spread it into `allAlerts`
   alongside `forageAlerts` (observe.ts:927). This makes the early warning visible in the
   tool the agent calls first.
