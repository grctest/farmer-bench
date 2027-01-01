# Findings and fixes — seam-ordering farmer

Severity-ranked. Each finding cites a live-caller chain and/or a fixed-seed
(`--seed 1`) probe. Probe outputs are under `probes/`.

---

## F1 — HIGH — `scheduler` runs before `agronomy`, so the scheduler acts on last tick's trafficability

**What.** `CANONICAL_SYSTEM_ORDER` orders the consumer before the producer.
`runScheduler` gates on the persisted `field.trafficable`, which is the flag
`createAgronomySystem` wrote on the previous tick. On the tick where the flag
flips, the scheduler uses the old value.

**Live chain.**
`end_phase` tool (`src/farmbench/tools/registry/clock.ts:15`) → `invokeToolCore`
(`src/farmbench/runner/dispatcher.ts:1722`) → `advanceSessionPhase`
(`src/farmbench/runner/phase-advance.ts:116`) → `endPhase`
(`src/farmbench/engine/facade.ts:300`, `runTick` at `:344`) →
`runTick` (`src/farmbench/engine/tick.ts:83`) iterates
`CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`): `scheduler` index 3 before
`agronomy` index 4 → `createSchedulerSystem`
(`src/farmbench/engine/scheduler/index.ts:2299`) → `runScheduler` (`:662`) reads
`field.trafficable` at `:986`, `:1264`, `:1834`, `:1912` → later
`createAgronomySystem` (`src/farmbench/engine/agronomy.ts:1282`) writes
`trafficable` at `:1597`.

**Evidence.**
- `probes/probe-01-orientation-canonical-order.seed1.out`:
  `schedulerIndex: 3`, `agronomyIndex: 4`, `producerBeforeConsumer: false`;
  reordering to `[agronomy, scheduler]` throws
  `"tick systems must follow canonical order; scheduler is out of order"`.
- `probes/probe-02-same-tick-seam.seed1.out`: scheduler saw `true` on the
  freeze tick while agronomy wrote `false` (and the reverse on thaw);
  `consumerSawFreshProducerValue: false`, then the next tick sees the new value.
- `probes/probe-05-order-progression.seed1.out`: on saturated soil with the
  stale flag `true`, a `till` order progresses 39.29%; the fresh-flag control
  pauses with `paused_weather` / `"field not trafficable"`.

**Fix.**
- Split the producer so trafficability exists before the scheduler: extract the
  soil/weather + trafficability settle from `createAgronomySystem`
  (`agronomy.ts:1282-1600`, especially `settleFieldWeatherAndSoil` and the
  `trafficable` derivation at `:1491-1504`) into a pre-scheduler TickSystem (e.g.
  a `fieldConditions` slot between `events` and `scheduler`), or run the
  agronomy weather/soil pass in that slot and keep crop evolution in `agronomy`.
- Add the slot to `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-43`) and to
  `standardSystemNames` / `createStandardSystems` (`systems.ts:210`, `:232`) in
  the same order, and update the pinned order test
  (`tests/unit/engine/tick.test.ts:74`) plus `lat.md/simulation.md#Tick ordering`.
- Do **not** simply swap `scheduler` and `agronomy`: `agronomy` reads
  `state.workOrders` that the scheduler advances (`agronomy.ts:1506`, `:1725`),
  so a wholesale swap moves the lag to the work-order seam.
- Add a regression test asserting the scheduler observes the trafficability
  written in the same tick (lift the `probe-02` shape into
  `tests/unit/engine/`).

---

## F2 — MEDIUM-HIGH — `trafficableSourceTick` / `trafficableAsOf` are stamped from the observation clock

**What.** The observation advertises a producer provenance that does not exist.
`buildObservation` sets `trafficableSourceTick: clock.ticks` and
`trafficableAsOf: year:day:phase` at observation time, independent of when
agronomy last wrote the flag. At tick 0 it reports source tick 0 even though no
agronomy pass has run. After a tick it reports the current clock, which hides
the one-tick consumer lag.

**Live chain.**
`get_observation` (`src/farmbench/tools/registry/observe.ts:350`) →
`buildObservation` (`src/farmbench/engine/observe.ts:5509`) → field projection
`observe.ts:6207-6208`; types at `observe.ts:1408-1416`.
The stamp is consumed by no decision anywhere (`rg` shows only the declaration
and the two assignments) — an advisory metric.

**Evidence.** `probes/probe-01-orientation-canonical-order.seed1.out`
(`trafficableSourceTick: 0` at tick 0; `1` after one tick);
`probes/probe-02-same-tick-seam.seed1.out` (post-tick observation stamps
`trafficableSourceTick: 1` while the scheduler in that tick read the prior
value).

**Fix.**
- Persist the writer tick in state when agronomy writes the flag (e.g.
  `trafficabilityWrittenTick` on the field, alongside `trafficable` at
  `agronomy.ts:1597`), and copy it in `buildObservation` (`observe.ts:6207`)
  instead of `clock.ticks`.
- Or, if no writer tick is persisted, remove `trafficableSourceTick` /
  `trafficableAsOf` rather than claiming false provenance.
- Add `trafficableSourceTick` to the `get_fields` / `get_field_status` views or
  remove the inconsistency.

---

## F3 — MEDIUM — Booking gate and scheduler gate use different trafficability authorities

**What.** `createOperationWorkOrder` checks fresh soil
(`isTrafficable(field.soil)`, `src/farmbench/tools/registry-work-orders.ts:1100`)
while the scheduler checks the persisted flag
(`src/farmbench/engine/scheduler/index.ts:986`). For one tick the two gates can
disagree: a newly wet/frozen field is refused at booking but an already-active
order keeps progressing, and a drained field is admitted while the scheduler
still pauses it.

**Live chain.** Booking: `plant_field` / work-order creation →
`createOperationWorkOrder` (`registry-work-orders.ts:1100`) →
`workWindowGateForOrder(state, operation, isTrafficable(field.soil) || override)`.
Scheduler: `runScheduler` → `field.trafficable` (`scheduler/index.ts:986`);
the intent is pinned by `tests/unit/engine/enh-slice-06.test.ts:89`
("a stale trafficable flag does not admit an order on saturated soil").

**Evidence.** `probes/probe-05-order-progression.seed1.out`: saturated soil,
stale flag true → scheduler progresses 39.29% while
`isTrafficable(field.soil)` is false.

**Fix.** After F1 the persisted flag is fresh and the divergence closes. As a
minimal guard, have `runScheduler` compute
`isTrafficable(field.soil) || tileReopensField(...)` through a shared helper
(the same predicate as `agronomy.ts:1491`) for the four gate sites (`:986`,
`:1264`, `:1834`, `:1912`).

---

## F4 — MEDIUM — Scheduler resume conditions read stale soil temperature/moisture

**What.** `observedConditionsForOrder` (`scheduler/index.ts:550`) reads
`state.fields[...].soil` (temperature and water), which agronomy updates later
in the same tick. The resume gates (`:1865`, `:1968`, `:2499`) therefore decide
on the previous tick's soil state, on top of the stale trafficability flag.

**Evidence.** Source-verified; same ordering root cause as F1.

**Fix.** Same split as F1: the pre-scheduler field-conditions producer makes the
soil current before the scheduler's resume check. Add a resume-gate regression
test that flips soil temperature across a tick.

---

## F5 — MEDIUM — Seed-1 reference year is stale and has no ordering telemetry

**What.** `docs/reference/scripted-year-baseline.json` (mtime 2026-11-30)
records `"ruleset": "standard"` while current `resolveRunConfig` returns
`"realism_v1"`. The seed-1 attempt harvests 0 crop lots and loses 23,045,970 c.
Neither the reference artifact nor `realism/baseline/2026-12-01/baseline.perf.json`
records ordering, seam order, or a trafficability writer tick.

**Evidence.** `probes/probe-04-year-evidence.seed1.out`:
`rulesetMatchesCurrent: false`, `seed1HarvestedCropLots: 0`,
`hasOrderingTelemetry: false` (perf), no seam data in the reference.

**Fix.** Regenerate the reference artifact under the current single-mode config
(and have `scripts/check-reference-year.ts` assert the ruleset matches
`resolveRunConfig`), and include a small deterministic ordering witness in the
published evidence (see F1's regression test).

---

## F6 — LOW — Docs do not publish the producer-before-consumer guarantee

**What.** `lat.md/simulation.md#Tick ordering` lists the fixed order but never
states a producer-before-consumer contract; the listed order matches the code
(scheduler before agronomy). The guarantee the prompt attributes to the docs is
not written down.

**Fix.** After F1, document the producer-before-consumer contract and the exact
slot that produces `trafficable` in `lat.md/simulation.md#Tick ordering`.

---

## F7 — LOW — Agronomy leaves `trafficable` stale for skipped field classes

**What.** `createAgronomySystem` returns the field unchanged for energy-use,
fully-committed perennial, aquaculture pond and conservation-restricted fields
(`agronomy.ts:1365-1368`). Those fields keep their creation-default
`trafficable: true` forever.

**Evidence.** Source-verified.

**Fix.** When a field is skipped, set `trafficable` from a live
`isTrafficable(field.soil)` read (or mark it unavailable) so the observation
does not advertise an untested default.

---

## F8 — LOW — `runTick` test pins the inverted order and no test asserts the seam

**What.** `tests/unit/engine/tick.test.ts:74-92` asserts the exact current
`CANONICAL_SYSTEM_ORDER` (scheduler before agronomy). Ordering tests elsewhere
only assert `agronomy < livestock/apiary`
(`tests/unit/agent-readiness-v2-p2-crossfile.test.ts:413-420`). Nothing asserts
that the producer of a consumer's input runs first.

**Fix.** Update the pinned array when fixing F1 and add an explicit
`producerIndex < consumerIndex` assertion plus the same-tick observation test.

---

## F9 — LOW — Work-window night cache is written after the scheduler in the tick order

**What.** `advanceWorkWindowNight` is invoked inside `createLaborSystem`
(`src/farmbench/engine/labor-system.ts:572`), i.e. slot `labor` (index 9), after
`scheduler` (index 3). The cached `workWindow.today` is computed for the
*upcoming* day, so the normal morning path is correct, but at the Night-close
tick the scheduler runs before the next day's cache is written.

**Evidence.** Source-verified (no observable defect reproduced at seed 1).

**Fix.** Move the upcoming-day work-window cache into the pre-scheduler
conditions slot created for F1 so the scheduler always sees the current day's
window inside the tick.


---

## Implementation status (2026-12-31)

All findings are fixed in the current tree at the root cause; the reference-year
artifact was **not** regenerated (per scope), so F5 is closed by a checker guard
plus documentation of its comparability impact rather than by a new artifact.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F1 | HIGH | Fixed | `src/farmbench/engine/tick.ts` (`CANONICAL_SYSTEM_ORDER` gained `fieldConditions` at index 3 before `scheduler`/`agronomy`); new `src/farmbench/engine/field-conditions.ts#createFieldConditionsSystem`; `src/farmbench/engine/agronomy.ts#createAgronomySystem` reuses the tick's cached settlement; `src/farmbench/engine/systems.ts#createStandardSystems` / `standardSystemNames` push the slot in canonical order | `tests/unit/engine/seam-ordering.test.ts` (scheduler reads the same-tick flag); `probes/probe-01`, `probe-02`, `probe-05` .out (all show producer-before-consumer) |
| F2 | MEDIUM-HIGH | Fixed | `src/farmbench/engine/state/field-state.ts` (`trafficabilityWrittenTick`); `field-conditions.ts` / `agronomy.ts` write it; `src/farmbench/engine/observe.ts#buildObservation` copies it (fixed to read the source field, not the projected view); `tools/registry/observe.ts`, `tools/registry/observability.ts` surface it | `tests/unit/engine/seam-ordering.test.ts` (stamp equals writer tick); `probes/probe-02` .out (`trafficableSourceTick` follows the writer) |
| F3 | MEDIUM | Fixed | `src/farmbench/engine/tile-drainage.ts#fieldWorkable` (shared live authority); `src/farmbench/engine/scheduler/index.ts#schedulerFieldWorkable`; `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` uses the same helper | `probes/probe-05` .out (stale-true field now pauses with 0 progress); `tests/unit/engine/seam-ordering.test.ts` |
| F4 | MEDIUM | Fixed | `src/farmbench/engine/field-conditions.ts` settles soil temperature/moisture before `scheduler`; `agronomy` reuses the same settlement | `tests/unit/engine/seam-ordering.test.ts` (recorded soil temperature equals post-settle value) |
| F5 | MEDIUM | Closed — documented, not regenerated | `scripts/check-reference-year.ts` asserts `artifact.ruleset === resolveRunConfig(catalog, {}).rulesetId`; comparability impact recorded below | `probes/probe-04` .out still reports `rulesetMatchesCurrent: false`, `hasOrderingTelemetry: false`; the checker guard now fails if the stale artifact is presented as current |
| F6 | LOW | Fixed | `lat.md/simulation.md#Tick ordering` publishes the producer-before-consumer contract and the `fieldConditions` slot; `lat.md/design-decisions.md` updated to seventeen slots / thirteen physics systems | doc anchors resolve |
| F7 | LOW | Fixed | `field-conditions.ts` writes `trafficable` + writer tick for every field class; `agronomy.ts` skipped-field branch refreshes trafficability from live soil when called without the cache | `tests/unit/engine/seam-ordering.test.ts` (energy-use field) |
| F8 | LOW | Fixed | `tests/unit/engine/tick.test.ts` pinned order updated + `producerIndex < consumerIndex < agronomyIndex`; new `tests/unit/engine/seam-ordering.test.ts` (5 seam regressions) | both tests pass under `bun test` |
| F9 | LOW | Fixed | `advanceWorkWindowNight` moved from `labor-system.ts` into `field-conditions.ts` (pre-scheduler slot) so the scheduler reads the current day's window in the same tick | `tests/unit/engine/seam-ordering.test.ts` (night tick refreshes the upcoming cache) |

### F5 comparability impact

- `docs/reference/scripted-year-baseline.json` records `ruleset: "standard"` and
  predates the single `realism_v1` config; its seed-1 attempt harvests 0 crop
  lots and carries no ordering telemetry. It therefore cannot witness the seam
  either way.
- The checker now asserts the ruleset match, so the stale artifact is reported
  as drift rather than silently treated as current evidence.
- Ordering evidence is carried by the deterministic seam regression tests and
  the refreshed single-seed probe outputs; a year-scale regeneration would be a
  separate, ~1.5–2 h run and is intentionally out of scope here.
