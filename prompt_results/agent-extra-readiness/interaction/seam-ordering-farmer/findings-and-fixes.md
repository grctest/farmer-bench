# Findings and fixes — seam ordering

**Verdict: GAPS — unfixed since the prior audit.** The canonical order is real,
fixed, validated and executed on all 1,460 ticks, but it runs the consumer
(`scheduler`, slot 3) before the producer (`agronomy`, slot 4). The scheduler
therefore consumes the previous tick's `field.trafficable`. Counts: **1 High,
3 Medium, 3 Low**.

**Evidence policy:** every finding cites a file/symbol pair plus its live-caller
chain (or a committed artifact). Per operator instruction the fixed-seed
dispatcher probe was skipped, no test was run, and no source was modified.
Runtime behavior was **not** re-probed; conclusions are static source evidence.

---

## High

### F1 — Consumer (`scheduler`) precedes producer (`agronomy`)

- **Evidence (source-verified, live chain):**
  - `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (26–43): `scheduler`
    index 3, `agronomy` index 4.
  - `src/farmbench/engine/tick.ts#runTick` (83–120) iterates the supplied array
    at 102–104 after `validateSystemOrder` (93, 144–163) and optional
    `assertSameSystemSet` (91, 127–141).
  - `src/farmbench/engine/systems.ts#standardSystemNames` (137–138) and
    `#createStandardSystems` (160–174 scheduler, 175–181 agronomy) build that
    order.
  - Live caller: `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`
    (116) → `src/farmbench/engine/facade.ts#endPhase` (319, 340) → `runTick`
    → `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem.run`
    (2282–2287) → `#runScheduler` (2528–2536), which indexes `state.fields` at
    686–688 and gates on `field.trafficable` at 971, 1249, 1811, 1889 and via
    `#workWindowGateForDispatch` (598–610). Only afterwards does
    `src/farmbench/engine/agronomy.ts#createAgronomySystem.run`
    (1256–1262) write `trafficable` at 1562.
- **Impact:** a field that turns untrafficable in phase *P* (flood / rain /
  freeze) is still dispatched in *P* on the value from *P−1*; a drained field
  reopened in *P* waits until *P+1*. This is settlement-relevant (progress,
  fuel, wear via scheduler/index.ts:2537–2570) and decision-relevant (pause /
  resume), so the producer-before-consumer guarantee the lens names is absent.
- **Exact fix (option A, preferred for the guarantee):** in `tick.ts` move
  `'agronomy'` before `'scheduler'` in `CANONICAL_SYSTEM_ORDER`; in `systems.ts`
  swap the `createAgronomySystem` push (175–181) ahead of the
  `createSchedulerSystem` push (160–174) and swap `standardSystemNames` lines
  137–138. Update `lat.md/simulation.md#Tick ordering` (19–23) and
  `lat.md/scheduler.md#Scheduling loop` (57–63) to state producer-before-
  consumer explicitly. This changes state hashes by design: regenerate
  `tests/golden/canary-hashes.ts` and add a `CHANGELOG.md` comparability note.
- **Exact fix (option B, no hash churn from reordering):** add one read-time
  authority, e.g. `effectiveFieldTrafficable(state, field, completedClock)` in
  `src/farmbench/engine/agronomy.ts` (or `soil.ts`), recomputing live soil
  trafficability + flood + tile reopen + order override; call it in
  `scheduler/index.ts#workWindowGateForDispatch` (604),
  `runScheduler` gates (971, 1249, 1811, 1889), `tools/registry/scheduler.ts#
  resumeContextFor` (1566), and `observe.ts`/`observability.ts` readouts. Keep
  the persisted flag as a cache, not an authority. Pair with F2/F3/F4.

## Medium

### F2 — Observation's trafficability as-of stamp is the read tick, not the write tick

- **Evidence:** `src/farmbench/engine/observe.ts#buildObservation` (4013–4017)
  uses `const { clock } = state.clock`; lines 4439–4440 set
  `trafficableSourceTick: clock.ticks` and `trafficableAsOf` from it. The value
  spread into the row comes from `engine/observe-views.ts#projectFieldBlocks`
  (3339) as `field.trafficable`, written by `agronomy.ts:1562` using
  `context.completedClock`. The type comment at `observe.ts:1038–1041` claims
  the stamp is "the tick of the agronomy pass that last wrote trafficable" —
  factually false. Live callers: `tools/registry/observe.ts#observeToolEntries`
  (338), `runner/play.ts` (176), `runner/delegation.ts` (123),
  `src/_elysia/app/src/sessions/observation.ts` (5475).
- **Impact:** the agent is told a one-phase-old value is current, so it cannot
  detect the lag from the tool surface.
- **Exact fix:** persist the write tick on the field when agronomy writes — add
  `trafficableSettledTick` / `trafficableAsOf` to `FieldState`
  (`state/field-state.ts:45–46`) and set them beside `agronomy.ts:1562` from
  `context.completedClock`; in `observe.ts:4439–4440` publish those persisted
  values instead of `clock.ticks`, and correct the comment at 1038–1041.

### F3 — `get_field_status` mixes a cached flag with a live soil reason in one row

- **Evidence:** `src/farmbench/tools/registry/observability.ts` publishes
  `trafficable: field.trafficable` (588) and
  `trafficabilityReason: soilTrafficabilityReason(field.soil)` (639) in the same
  field row; the latter re-derives live from soil in
  `engine/soil.ts#soilTrafficabilityReason` (465–475), while the former is the
  agronomy-written flag from the prior tick. The same cached flag is fed to
  `assessWorkWindow` at `observability.ts:2395, 2831` and
  `engine/observe-views.ts:2387, 3720`. Live caller: `get_field_status` in
  `observeToolEntries`/`observability.ts` registry group (phase `*`).
- **Impact:** contradictory cross-system truth in a single agent-facing row
  (`trafficable: true` next to a `wet`/`frozen` reason), with no label saying
  which authority wins.
- **Exact fix:** drive both fields from the F1 option-B authority
  (`effectiveFieldTrafficable`) at `observability.ts:588, 639` and the four
  `assessWorkWindow` call sites; if the cached flag is kept for parity, label it
  `trafficableAsOf` and render the live reason as the authoritative gate.

### F4 — Manual resume / advisor work-window gate ignores field trafficability

- **Evidence:** `src/farmbench/tools/registry/scheduler.ts#resumeContextFor`
  (1545–1567) passes `field` but builds
  `workWindow: workWindowGate(state, 'outdoor')` (1566).
  `src/farmbench/engine/work-windows.ts#workWindowGate` (304–307) defaults
  `trafficable = true`, so the `TRAFFICABILITY` hold branch in
  `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (671–690)
  cannot fire on this path — unlike the automatic scheduler path, which passes
  the field flag via `workWindowGateForDispatch`
  (`scheduler/index.ts:598–610, 1821–1826`). `resumeContextFor` live callers:
  `registry/scheduler.ts:409, 1227 (`can_resume` advisor), 1390
  (`resume_work_order`), 1492`.
- **Impact:** an agent can manually resume or be advised to resume an order onto
  untrafficable ground in the same tick the automatic scheduler would hold it —
  two consumer paths, two truths.
- **Exact fix:** in `resumeContextFor` set
  `workWindow: workWindowGateForDispatch(state, order, field, state.clock)`
  (export that helper from `scheduler/index.ts`), and add `trafficable` to
  `engine/scheduler/index.ts#observedConditionsForOrder` (543–584). Keep
  `autoResumeDecision`'s `TRAFFICABILITY` branch unchanged so it becomes live.

## Low

### F5 — `field.trafficOverride` is read but never written (dead producer branch)

- **Evidence:** `src/farmbench/engine/agronomy.ts:1471–1472` reads
  `(field as unknown as { trafficOverride?: boolean }).trafficOverride`;
  `FieldState.trafficOverride?` is declared at `state/field-state.ts:46`, but a
  repo-wide source scan finds no writer of the field-level property — every
  `trafficOverride` write is on a work order / effect / TMR lot. The live
  override authority is `scheduler/index.ts#trafficOverrideFor` (587–592).
- **Impact:** misleading dead code in the producer; no state effect for the
  agent to rely on.
- **Exact fix:** delete the field-level read at `agronomy.ts:1471–1472` (and the
  now-unused `FieldState.trafficOverride` at line 46), leaving work-order
  override as the single authority; or add an explicit writer + invariant if a
  field-level override is genuinely wanted.

### F6 — No ordering-specific regression test or evidence artifact

- **Evidence (committed artifacts, read not run):** `tests/unit/consequence-
  single-mode-determinism.test.ts:37–46` asserts same-seed `stateHash` chains
  only; `tests/golden/canary-hashes.ts` pins a 24-tick no-op hash chain;
  `docs/reference/scripted-year-baseline.json` reports NAV / profit / finalHash
  only. No test asserts that agronomy's current-tick write is visible to the
  scheduler in that tick.
- **Impact:** the inverted order is invisible to CI; a reorder looks like a hash
  change, not a correctness fix, and a fixed-seed season cannot evidence the
  guarantee.
- **Exact fix:** add `tests/unit/engine/seam-ordering.test.ts` driving
  `createAgronomySystem` + `createSchedulerSystem` through `runTick`: seed state
  with a trafficable field and a queued/active order, force agronomy to flip
  `trafficable = false` in the tick, and assert the scheduler observes the new
  value in that same tick (pause) and the mirror drain→resume case; also assert
  `CANONICAL_SYSTEM_ORDER.indexOf('agronomy') <
  CANONICAL_SYSTEM_ORDER.indexOf('scheduler')`.

### F7 — Resume advisor weather uses the un-regimed curve

- **Evidence:** `src/farmbench/engine/scheduler/index.ts#
  observedConditionsForOrder` (543–584) uses `dailyWeather(seed, clock.day)`
  (550) for `windMps` and 7-day `rainNextTicks`, while the producer resolves
  weather via `weatherForRunDay({ seed, climate, yearIndex, day, events, tick })`
  (`agronomy.ts:1267–1274`). Live callers: `registry/scheduler.ts:1563` and
  `scheduler/index.ts:1842, 1945, 2482`.
- **Impact:** the same resume decision sees a different weather truth from the
  settlement path (climate regime / events ignored), compounding the F4 seam.
- **Exact fix:** in `observedConditionsForOrder` replace `dailyWeather(seed,
  clock.day)` with `weatherForRunDay({ seed, climate: state.climate, yearIndex:
  clock.yearIndex, day: clock.day, events: state.events, tick: clock.ticks })`
  and derive the 7-day rain from the same resolver.

---

## Resolved since prior audit

The prior report in this folder (historical lead only) claimed F1 (order
inversion), F2 (source stamp from read clock), F3 (no field provenance) and F4
(no ordering-specific evidence). **None is resolved** in the current checkout:

| Prior finding | Current status | Current evidence |
|---|---|---|
| F1 scheduler before agronomy | **Not resolved** | `tick.ts:26–43` still `scheduler`(3) → `agronomy`(4); `systems.ts:137–138, 160–181` unchanged. |
| F2 as-of stamp from read clock | **Not resolved** | `observe.ts:4439–4440` still stamps `clock.ticks`; comment at 1038–1041 unchanged. |
| F3 no trafficability provenance | **Not resolved** | `field-state.ts:45` still a bare boolean; no `trafficableSettledTick` anywhere in `src/`. |
| F4 no ordering-specific test/evidence | **Not resolved** | Determinism/golden/reference-year artifacts unchanged; no visibility test exists. |

Additional leads from the digest (manual-resume gate defaulting to trafficable,
dead field-level `trafficOverride`, un-regimed resume weather) are likewise
unchanged in source — now F4, F5 and F7 above. No proposed fix helper
(`effectiveFieldTrafficable`) exists in `src/`.

## Verified working (not findings)

- The order is fixed, 16-slot, validated against unknown/duplicate/out-of-order
  systems, and exact-set-asserted (`tick.ts:26–43, 127–163`).
- `runTick` is the single live choke point on every phase
  (`phase-advance.ts:116` → `facade.ts:340` → `tick.ts:102–104`).
- Agronomy's write is a real, seeded, deterministic state mutation
  (`agronomy.ts:1457–1472, 1562`), and the scheduler's read is real settlement
  (pause/progress, fuel/wear, completion) — not advisory-only.
- `trafficOverride` on work orders is honoured (`scheduler/index.ts:587–592`).
- Other pairs do follow producer-before-consumer: climate/events → agronomy,
  markets → finance.
- Same-seed replay is byte-identical (`rng.ts#uniform`, determinism test),
  though that does not validate the ordering semantics.
