# Findings and fixes

Re-derived on 2026-12-28 from current source and fixed-seed probes for
`prompts/environmental-prompts/29-weather-livestock-sale-logistics-farmer.md`.

Severity is ranked on impact to a competent agent playing a full year:
- **High** — breaks the loop or makes the mechanic unreachable.
- **Medium** — misleads the agent's sale-timing decision or omits a required
  consequence.
- **Low** — observability, labelling or documentation defect.

No High-severity findings: the weather→miss→delay→discount→settlement loop runs and
settles in the ledger. Four Medium findings and five Low findings follow.

---

## F-01 — `get_herd_status` reports a false "low / 0" pickup risk beyond the 7-day forecast window (Medium)

**Where.** `src/farmbench/tools/registry/foundation.ts`, `herdStatus` pickup-risk
closure (lines 358–404, around the `forecastWeatherWithConfidence` call and the bare
`catch` at lines 396–403), and the tool description at line 152.

**What happens.** `horizonDays` is computed as an absolute day difference and passed
straight to `forecastWeatherWithConfidence`. `forecastWeather`
(`src/farmbench/engine/weather.ts`, lines 686–692) rejects any
`horizonDays > 7`, and a next-year pickup makes `targetDay − issuedDay` negative.
Both throw a `RangeError` that the bare `catch` turns into
`{ weatherSeverity: 0, missProbability: 0, forced: false, riskBand: 'low' }`.
Runtime probe: 2/3/5 days → `missProbability 0.03`; 7 days → `0.1325`; 8/10/14 days
→ `0`; next-year → `0`. The default pickup is 14 days out, so the normal case returns
a false all-clear. This is the highest-impact defect because the agent is told there
is no weather risk while a storm is actually due.

**Fix.**
1. Compute the horizon once in absolute ordinals and guard it before forecasting:

   ```ts
   const dueOrdinal =
     (nextProcessorPickup.dueYearIndex ?? state.clock.yearIndex) * 365 +
     nextProcessorPickup.dueDay;
   const todayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
   const horizonDays = dueOrdinal - todayOrdinal;
   if (horizonDays < 0 || horizonDays > 7) {
     return {
       weatherSeverity: 0,
       missProbability: null, // unknown, not zero
       forced: false,
       riskBand: 'unknown' as const,
       forecastHorizonDays: horizonDays,
       forecastAvailable: false,
     };
   }
   ```

2. Make the `catch` return the same `unknown` shape, not `low`.
3. Update the `get_herd_status` description (line 152) to state the 7-day forecast
   horizon and that `riskBand` is `unknown` past it.
4. Add a regression test in `tests/unit/runner/` (or a new
   `tests/unit/tools/herd-status-pickup-risk.test.ts`) asserting a 14-day pickup
   returns `riskBand: 'unknown'`/`missProbability: null`, not `low`/`0`.

---

## F-02 — `buildObservation` prices pickup risk from actual future weather, not a forecast (Medium)

**Where.** `src/farmbench/engine/observe-views.ts`, `projectHerdBlocks`, lines
6560–6589 (`weatherForStateRead` at lines 6572–6580 feeding `processorPickupRisk`).

**What happens.** The herd observation reads `weatherForStateRead` for the future
due day — the generated weather truth — so it is an oracle. Probe on `seed1` day 1:
a pickup due day 102 returns `processorPickupRisk: 'high'` on day 1, matching the
37.4 mm storm that cannot be forecast 101 days out. This contradicts the 7-day
forecast economy and lets an agent trivially pick `low`-band days.

**Fix.**
1. Extract a single shared helper (e.g.
   `src/farmbench/engine/livestock-health.ts#processorPickupRiskPreview`) that takes
   `{ seed, climate, clock, item, welfareScore }`, applies the same `horizonDays`
   clamp as F-01, uses `forecastWeatherWithConfidence` for horizons ≤ 7 and returns
   `unknown` beyond it.
2. Call that helper from both `projectHerdBlocks` (`observe-views.ts`, lines
   6572–6589) and `herdStatus` (`foundation.ts`, lines 373–395), so the observation
   and the tool cannot diverge.
3. Add a test asserting the observation never reports a weather band for a pickup
   beyond the forecast horizon unless the band came from a forecast.

---

## F-03 — No pre-emptive reschedule or cancel of a booked pickup (Medium)

**Where.** No handler: `kind === 'processing'` rows are only created
(`src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`, lines
529–561; `src/farmbench/tools/registry/markets.ts`, lines 2392–2405;
`src/farmbench/tools/livestock/registry-livestock-sales.ts`, lines 1566–1587) and
mutated by the Night miss path (`src/farmbench/engine/livestock.ts`, lines 730–785).
No tool accepts a scheduled-item id to move it.

**What happens.** An agent that books a pickup, then sees a bad 7-day forecast, has
no action available. The only lever is choosing `pickupDay` at booking time, which is
the wrong shape for a rollout horizon.

**Fix.**
1. Add a scheduler-level action (e.g. extend `manage_schedule` with
   `action: 'reschedule_pickup'` / `'cancel_pickup'`, or a new `manage_pickup` entry
   near order 74.2 in `src/farmbench/tools/registry/markets.ts`).
2. Semantics for `reschedule_pickup { id, pickupDay, pickupYearIndex }`: find
   `state.scheduled` where `id === id && kind === 'processing'`; validate the new day
   is `>= today` and `<= yearIndex*365 + 730` (mirror the validation at
   `markets.ts` lines 1929–1945); rewrite `dueDay`/`dueYearIndex`; keep
   `pickupMissCount`/`missedPickupCents`; emit a reschedule notice.
3. For `cancel_pickup`: only allow when the pickup has no removed head
   (`headAlreadyRemoved === 0`) — return the quantity to inventory and reverse the
   receivable. If head was already removed by `send_to_processing`, either refuse
   with an enabling message or restore the head/value from the persisted
   `headAlreadyRemoved` and `sourceHerdId`. Document the chosen rule in the result.
4. Expose the scheduled processing items (id, due day, amount, quantity) in the
   observation or `get_herd_status` so the agent can discover the id to reschedule.

---

## F-04 — 7-day forecast vs 14-day default pickup (Low)

**Where.** `src/farmbench/tools/registry/observe.ts#get_weather_forecast`, lines
562–579 (`days > 7` rejected); `src/farmbench/engine/weather.ts#forecastWeather`,
lines 686–692; default pickup at
`src/farmbench/tools/livestock/registry-livestock-sales.ts`, line 1567
(`state.clock.day + 14`) and `src/farmbench/tools/registry/markets.ts`, line 1916.

**What happens.** A freshly booked pickup is outside any available forecast, so the
agent cannot price weather risk at booking without a manual `pickupDay` ≤ 7 days out.

**Fix.** Choose one: (a) lower the default pickup to 7 days (or to the horizon the
forecast actually covers) and let the agent pass a longer `pickupDay` explicitly; or
(b) publish a seasonal climatology band for horizons 8–14 (e.g. from
`weatherYear`/regime normals) in `processorPickupRiskPreview`, labelled
`basis: 'climatology'`. Option (a) is the smallest change and makes the default
bookable with the existing forecast tool.

---

## F-05 — The weather penalty is a flat payment cut; no weight/quality discount (Medium)

**Where.** `src/farmbench/engine/livestock-health.ts#processorPickupOutcome`
(lines 530–538, `penaltyPct = 10 + round(weatherSeverity × 10)`);
`src/farmbench/engine/livestock.ts`, lines 735–745 (`reducedAmount`).

**What happens.** A heat/rain delay cuts the payable 10–20% but never shrinks the
carcass or downgrades the product. The lens explicitly asks about weight and quality
discounts; the mechanism is thinner than that. `transportWelfare` shrink exists
(`src/farmbench/engine/livestock-welfare.ts`, lines 315–370) but is driven by the
caller's `transportCondition` and journey hours, not weather.

**Fix.**
1. Add published weather-delay shrink and downgrade terms, e.g.
   `PICKUP_WEATHER_SHRINK_MAX_PCT = 3` and a grade-downgrade rule for heat stress,
   in `livestock-health.ts` next to the existing `PICKUP_*` constants.
2. Extend `processorPickupOutcome` to return `shrinkPct` and a `gradeDowngrade` flag
   alongside `penaltyPct`.
3. Apply them in the Night miss path (`livestock.ts`, lines 735–780) and expose
   them in the miss notice and the `get_herd_status`/observation risk readout so the
   agent can account for them before booking.
4. Add a unit test asserting a forced-heat pickup applies both a payment cut and a
   shrink, with the shrink capped by the constant.

---

## F-06 — Product pickup rows are labelled `unit: 'head'` (Low)

**Where.** `src/farmbench/tools/livestock/registry-livestock-sales.ts`, lines
1568–1575 (`processorPickupFromSale({ head: headRemoved > 0 ? headRemoved : quantity, ... })`);
`src/farmbench/engine/livestock-processing.ts#processorPickupFromSale`, lines
529–561 (`unit: 'head'`).

**What happens.** Probe: selling 120 eggs with `channel: 'processor'` booked
`{ productId: 'layer', quantity: 120, unit: 'head' }`. The number is eggs/dozen,
not head, so an agent reading the schedule can misread the load.

**Fix.** Add `unit?: string` to `processorPickupFromSale` input and default it to
`'head'`; set `unit: input.unit ?? 'head'`. In `sellLivestockProduct`, pass the sold
product unit when `headRemoved === 0` (e.g. `inventoryUnit`/`priceUnit`) and `'head'`
when a live cull product removed head. Add a test for a processor-channel egg sale
asserting `unit: 'egg'`.

---

## F-07 — Observation publishes only the band; no probability or forced flag (Low)

**Where.** `src/farmbench/engine/observe-views.ts`, lines 6583–6588
(`processorPickupRisk: processorPickupRisk(...).riskBand`); type at
`src/farmbench/engine/observe.ts`, line 2153 (`readonly processorPickupRisk?: string`).

**What happens.** `get_herd_status` returns
`processorPickupRisk`, `processorPickupMissProbability`,
`processorPickupWeatherSeverity` and `processorPickupForcedMiss`, while the
observation returns only the band. An agent cannot see how close a pickup is to the
28 mm / 35 °C threshold.

**Fix.** Have the shared preview helper return the full object and publish it in the
herd block as a nested `processorPickupRisk: { band, missProbability, weatherSeverity,
forced, ... }`, keeping the top-level band string for backwards compatibility or
migrating consumers.

---

## F-08 — `herdDetailView` whitelist drops `processorPickupRisk` (Low)

**Where.** `src/farmbench/engine/observe-views.ts#herdDetailView`, lines 6210–6258.

**What happens.** The top-level herd observation carries `processorPickupRisk`, but
the typed `detail` projection (built at `observe.ts` line 6266) copies a whitelist
and omits it, so any consumer that renders `detail` loses the field.

**Fix.** Add `...(herd.processorPickupRisk === undefined ? {} : { processorPickupRisk:
herd.processorPickupRisk })` to `herdDetailView` and add the field to the
`HerdDetailView` type.

---

## F-09 — No `lat.md` documentation for the weather pickup mechanic (Low)

**Where.** `lat.md/` has no mention of `processorPickupOutcome`,
`processorPickupRisk`, `PICKUP_FORCED_MISS_PRECIP_MM`, `PICKUP_FORCED_MISS_TMAX_C` or
`PROCESSOR_PICKUP_MISSED` (grep over `lat.md/` returns nothing). The only related
prose is `lat.md/tool-plumbing.md` line 25 (booking/rollover) and
`lat.md/livestock-systems.md` line 113 (processor doors).

**What happens.** An agent that has read the design docs cannot discover the weather
pickup mechanic; it has to infer it from tool descriptions.

**Fix.** Add a subsection to `lat.md/livestock-systems.md#Movement, processing, and
reportables` (or `lat.md/marketing-channels.md`) covering: the 28 mm / 35 °C forced
thresholds, the base and severity-scaled miss probability, the +3-day reschedule, the
10–20% first-miss cut, the `PROCESSING-MISSED-PICKUP` write-off once-key, and the
limited forecast horizon. Add a sentence in `lat.md/weather.md` linking rain/heat to
missed processor pickups.

---

## Verified working (no fix needed)

- `processorPickupOutcome` forces a miss at ≥ 28 mm / ≥ 35 °C and scales probability
  with severity; deterministic on the `livestock` stream.
- `sellLivestockProduct` (product sale) and `send_to_processing` mutate inventory or
  live head, book a `kind: 'processing'` receivable, and settle cash plus a
  once-keyed loss write-off at the due date.
- The shared `processorPickupRisk` constants are used by both the Night outcome and
  the herd-status read, so the published band and the settlement draw agree once F-01
  is fixed.
- `PROCESSOR_PICKUP_MISSED` is in the alert-enabling-tool map
  (`src/farmbench/engine/observe-alerts.ts`, line 5638) and points to `sell_product`.
- The sale argument surface (species, channel, quantity, pickup day) validates as
  designed; `weight` is expressible and explicitly echoed as ignored because weight
  is state-derived.

## Unrelated test-suite state

`bun test` on the three most relevant test files: 30 pass, 4 fail. The four failures
(`milk sales refuse withdrawal and high-SCC milk like collect does`,
`multi-seed observation fuzzing > seeds never leak…`,
`enterprise activation and schema determinism > identical states…`,
`bait, evidence and call-limit semantics > bait text is inert…`) are pre-existing
and sit in unrelated paths; they do not touch the weather pickup loop. See
[verification.md](verification.md).

---

## Implementation status (2026-12-30)

All nine findings are implemented at the root cause and verified with targeted
tests. No blockers.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | Medium | Implemented and verified | `src/farmbench/engine/livestock-health.ts#processorPickupRiskPreview`, `src/farmbench/tools/registry/foundation.ts#herdStatus` | `bun test tests/unit/engine/pickup-risk-weather.test.ts` → "get_herd_status returns unknown for a 14-day pickup" |
| F-02 | Medium | Implemented and verified | `processorPickupRiskPreview` shared by `foundation.ts` and `src/farmbench/engine/observe-views.ts#projectHerdBlocks`; no `weatherForStateRead` future read | same test file → "preview within 7 days uses the forecast, not future truth", "observation reports unknown risk and carries the full readout" |
| F-03 | Medium | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-pickup.ts#managePickup`, tool entry `manage_pickup` (order 74.2) in `registry/markets.ts`, `processorPickups` in `get_herd_status`, `sourceHerdId`/`headAlreadyRemoved` on `send_to_processing` items | same test file → "manage_pickup reschedules and cancels a booked pickup" |
| F-04 | Low | Implemented and verified | `PROCESSOR_PICKUP_DEFAULT_DAYS` in `livestock-processing.ts`; used by `processorPickupFromSale`, `sellLivestockProduct`, and `send_to_processing` (max 7 days default) | `bun test tests/standing-pricing.test.ts` → "processor sale resolves a per-id key and applies terms to settlement lag" (expects day+7 / day+6) |
| F-05 | Medium | Implemented and verified | `PICKUP_WEATHER_SHRINK_MAX_PCT`, `PICKUP_GRADE_DOWNGRADE_PCT`, `PICKUP_HEAT_GRADE_DOWNGRADE_TMAX_C`; `processorPickupOutcome` returns `shrinkPct`/`gradeDowngrade`; applied in `livestock.ts` Night miss path with notice and persisted item fields | same test file → "forced heat applies a payment cut, capped shrink and grade downgrade"; `bun test tests/unit/engine/processing-pickup-writeoff.test.ts` (2 pass) |
| F-06 | Low | Implemented and verified | `processorPickupFromSale` accepts `unit` (default `head`); `sellLivestockProduct` passes the sold product's `inventoryUnit` when no live head was removed | same test file → "product pickup rows carry the sold unit and restore provenance" |
| F-07 | Low | Implemented and verified | `HerdObservation` + `projectHerdBlocks` publish `processorPickupMissProbability`, `processorPickupWeatherSeverity`, `processorPickupForcedMiss`, `processorPickupShrinkPct`, `processorPickupGradeDowngrade`, `processorPickupHorizonDays`, `processorPickupForecastAvailable`, `processorPickupId` | same test file → "observation reports unknown risk and carries the full readout" |
| F-08 | Low | Implemented and verified | `HerdDetailView` union in `observe.ts`, projection in `observe-views.ts#herdDetailView` | same test file compiles/projects the detail type (typecheck via bun test) |
| F-09 | Low | Implemented and verified | `lat.md/livestock-systems.md#Weather-driven pickup outcomes`; rain/heat pickup sentence in `lat.md/weather.md` | docs verified by source read (`rg` finds the new symbols in `lat.md/`) |

Notes:
- Intentional value change: default processor pickup lag dropped from 14 to 7 days
  (`PROCESSOR_PICKUP_DEFAULT_DAYS`), and `tests/standing-pricing.test.ts` was updated
  to expect 7/6 days rather than 14/13.
- Pre-existing unrelated failure still present in `tests/standing-pricing.test.ts`
  ("lender reputation terms price interest with a neutral no-op"); not touched by
  this work.
