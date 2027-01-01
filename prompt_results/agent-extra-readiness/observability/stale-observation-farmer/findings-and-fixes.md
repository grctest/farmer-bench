# Findings and fixes

Re-derived 2026-12-29 from the current tree for
`prompts/extra-prompts/observability/09-stale-observation-farmer.md`.
Evidence classes: `source-verified`, `runtime-probed-seed1`,
`time-injected-seed1-state`, `committed-reference-artifact`. Probe outputs are
under `probes/`.

Severity-ranked findings:

---

## F1 — Medium — `apply_imagery_prescription` rejection envelope drops `enablingTool` and `reason`

**What is wrong.** `src/farmbench/engine/imagery.ts#applyImageryPrescription`
returns a rich rejection payload:

- stale reading (`engine/imagery.ts:277`) →
  `{code: 'PRECONDITION_FAILED', data: {reason: 'imagery reading has expired;
  re-order before prescribing', enablingTool: 'order_imagery'}}`;
- unzoned field (`engine/imagery.ts:295`) →
  `{code: 'NO_MANAGEMENT_ZONES', data: {fieldId, enablingTool: 'soil_test',
  args: {samplingMode: 'precision_grid'}, reason: …}}`.

The tool wrapper at `src/farmbench/tools/registry/imagery.ts:68` throws that
payload away:

```ts
return result.ok
  ? { state: result.state, code: 'OK', data: result.data }
  : { state, code: result.code, data: { orderId } };
```

**Live-caller chain.** `get_observation` / agent turn → `dispatcher.invokeTool`
→ `apply_imagery_prescription` (`tools/registry/imagery.ts:57`) →
`applyImageryPrescription` → wrapper replaces `data`.

**Observed.** `probes/probe-03-stale-alert-timing.seed1.out` day 16:
`{ok: false, code: 'PRECONDITION_FAILED', data: {orderId:
'IMG-F-001-0-1-1'}}` — no `enablingTool`, no `reason`. The unit test
(`tests/unit/engine/imagery.test.ts:136`) checks the *engine* result
`expired.data?.enablingTool`, so the wrapper loss is not covered.

**Fix.** In `src/farmbench/tools/registry/imagery.ts:68`, pass the engine data
through, e.g.
`data: { orderId, ...(result.data ?? {}) }`. Add a dispatcher-level test that
invokes `apply_imagery_prescription` on an expired order and asserts
`enablingTool === 'order_imagery'`.

---

## F2 — Low — same-phase re-order returns an identical reading

**What is wrong.** `orderImagery` draws the three index offsets with
`normal(seed, 'imagery', clock.day, phase, index, 0, noiseScale)`
(`engine/imagery.ts:182–190`). The coordinate contains the day, phase and the
index (0/1/2 for vigour/moisture/nitrogen) but not the product id or the order
id, so ordering the same product twice on the same field in the same phase
yields the same draw (scaled only by the current `noiseScale`).

**Live-caller chain.** `order_imagery` → `orderImagery`.

**Observed.** `probes/probe-05-sensor-noise.seed1.out`: the
`withWeatherStation` and `withSoilProbeAlso` satellite orders (both day 1,
morning, same sensors) return identical values
(`0.015 / 1.000 / 0.540`). A second paid order in a phase buys no new
information.

**Fix.** Include the product and/or a per-field order counter in the `normal`
derivation coordinate (e.g. pass `productId` and
`orders.filter(o => o.fieldId === fieldId).length` into the stream address),
so each paid read is an independent draw while remaining deterministic.

---

## F3 — Low — `NO_MANAGEMENT_ZONES` is unreachable in the shipped single mode

**What is wrong.** `lat.md/crops.md#Precision imagery and decision support`
advertises that `applyImageryPrescription` refuses a field with no management
zones and names `soil_test` in precision-grid mode. In the shipped single
mode every field materialises two opening zones
(`engine/scenario.ts:304/725`), and
`engine/state/invariants-advanced-systems.ts:403` rejects `field.zones` with
length outside 1..6. A live agent therefore cannot reach the branch: the
dispatcher rejects the state first.

**Live-caller chain.** `apply_imagery_prescription` → dispatcher
`assertStateInvariants` → `assertRealismContracts`; only the unit test
(`tests/unit/engine/imagery.test.ts:128`) constructs a zoneless state and
exercises the branch.

**Observed.** `probes/probe-04-action.seed1.out`:
`unzonedBranch: {ok: false, code: 'VALIDATION_ERROR', data: {reason:
'INVARIANT_VIOLATION', message: 'field F-001 zones must list 1..6 zones'}}`.

**Fix.** Either (a) delete the branch and the `NO_MANAGEMENT_ZONES` claim from
the docs/`lat.md`, or (b) if a zoneless field is a real intended state, relax
the invariant for fields without a crop/seam and route the agent through
`soil_test` with the enabling payload (after F1). Do not leave an unreachable
documented gate.

---

## F4 — Low — legacy expiry fallback mis-dates a year-crossing order

**What is wrong.** `imageryExpiry` (`engine/imagery.ts:87`) composes
`validUntilYearIndex ?? orderedYearIndex` with `validUntilDay`. If a legacy
record lacks `validUntilYearIndex` and was written near the year end with a
wrapped day, the expiry lands in the ordered year instead of the next one.

**Live-caller chain.** `get_imagery_status`, `imageryObservation`,
`imageryAlerts`, `applyImageryPrescription`, `ecosystemImageryEvidence` all
route through `imageryExpiry`.

**Observed.** `probes/probe-02-date-arithmetic.seed1.out`:
`legacyWrappedNoYearField_expiry: {yearIndex: 0, day: 10}` for an order
ordered day 360 (so `daysToExpiry` is wrong and the read reports
`legacyWrapped_freshAtDay361: false`). All orders written by `orderImagery`
persist `validUntilYearIndex`, so only old snapshots are affected.

**Fix.** In `imageryExpiry`, when `validUntilYearIndex` is absent and
`validUntilDay < orderedDay`, use `orderedYearIndex + 1`. Alternatively
migrate/normalise missing `validUntilYearIndex` at load.

---

## F5 — Low — imagery actions omit an enabling tool on `INSUFFICIENT_FUNDS` and the sensor-kind split is undocumented

**What is wrong.**

1. `orderImagery` (`engine/imagery.ts:155`) and
   `applyImageryPrescription` (`engine/imagery.ts:304`) return
   `INSUFFICIENT_FUNDS` with no `enablingTool`. The sibling `scout_field`
   returns `enablingTool: 'borrow_operating_line'` together with
   `requiredCents`/`cashCents`
   (`tools/registry/info-economy.ts:750`); the imagery path leaves the agent
   without a recovery hint.
2. Only `weather_station` sensors feed imagery noise
   (`orderImagery` → `weatherSensorMultiplier` → `sensorNoiseMultiplier(['weather_station'])`).
   A `soil_moisture_probe` (0.62) does not change imagery confidence
   (`probe-05`: confidence stays 0.904), even though its catalog description
   advertises reduced sampling error. The docs do not say which hardware
   improves imagery.

**Fix.** Return `{enablingTool: 'borrow_operating_line', requiredCents,
cashCents}` on both `INSUFFICIENT_FUNDS` paths; state in the imagery tool
description/`lat.md/crops.md` that the on-farm weather station is the device
that reduces imagery noise (or deliberately include `soil_probe` in the
imagery multiplier and update the docs).

---

## F6 — Low — no year-scale committed evidence for imagery freshness

**What is wrong.** `docs/reference/scripted-year-baseline.json` publishes
twelve `mechanicScenarios` and none covers imagery or sensors
(`probes/probe-07-evidence-settlement.seed1.out`:
`imageryOrSensorScenarios: []`). Nothing in the reference artifact records an
order, the 2-day warning, the expiry boundary, or a rejected stale
prescription.

**Fix.** Add an imagery-freshness mechanic scenario to the scripted-year
scenario driver (order day 1, assert alert appears day 13, assert prescription
OK day 15, assert `PRECONDITION_FAILED` day 16) and commit its hashes so
year-scale drift covers the mechanic.

---

## F7 — Low — `get_imagery_status` recomputes `imageryAlerts` three times

**What is wrong.** `tools/registry/imagery.ts:97–103` calls
`imageryAlerts(state)` three separate times per status read (for `stale`,
`expiringSoon` and `alerts`). Correctness is unaffected, but the helper runs
`imageryDaysToExpiry` over every order three times per call.

**Fix.** Compute `const alerts = imageryAlerts(state);` once and derive the two
counts from it.

---

## Verified negative (not a finding)

- **Alerts are not "after expiry only".** `imageryAlerts`
  (`engine/imagery.ts:368`) fires when `daysToExpiry <=
  IMAGERY_EXPIRY_WARNING_DAYS` (2), i.e. two days before expiry, on the expiry
  day (still fresh), and afterwards. Live loop
  `probe-06-live-day-loop.seed1.out` shows days 13/14/15 `low` alerts and
  day 16 `medium` stale alert.
- **Alerts and the observation slice do name the enabling tool.**
  `imageryAlerts` sets `enablingTool: 'order_imagery'`;
  `imageryObservation` sets `apply_imagery_prescription` while fresh and
  `order_imagery` when stale; `get_imagery_status` publishes a top-level
  `enablingTool`. Only the prescription rejection envelope loses it (F1).
- **No zero-caller helper.** `infoNotExpired` (19 occurrences), `offsetInfoDays`
  (info-advice.ts:651), `imageryAlerts` (observation fan-in + status),
  `imageryFresh` / `imageryDaysToExpiry` / `imageryExpiry` (status,
  observation, prescription, ecosystem evidence), `sensorNoiseMultiplier`
  (imagery, scouting, trials, observation, forecast) all have live callers.
- **Sensor noise reaches confidence.** `farm_weather_station` moves satellite
  confidence 0.808 → 0.904 (`probe-05`) and the sensor expires inclusively on
  its expiry day.
- **Freshness is not cosmetic.** It gates the paid per-zone VRI mutation
  (`probe-04`: 10 mm applied → 7 mm effective at factor 0.7) and the
  remote-sensing ecosystem uncertainty floor.

---

# Implementation status

Implemented and verified 2026-12-31 against the current tree.

## F1 — Medium — Implemented and verified (current tree already carried the fix)

- **Status.** Implemented and verified. When this implementation pass started,
  `src/farmbench/tools/registry/imagery.ts#apply_imagery_prescription` already
  spread the engine payload (`data: { orderId, ...(result.data ?? {}) }`), and
  `tests/unit/engine/imagery.test.ts` already covered the dispatcher refusal.
  This pass confirmed the current behavior with fresh seed-1 evidence.
- **Files/symbols.** `src/farmbench/tools/registry/imagery.ts#imageryToolEntries`
  (`apply_imagery_prescription` wrapper).
- **Evidence.** `probes/probe-08-post-fix.seed1.out` (F1) returns
  `PRECONDITION_FAILED` with `data.reason` and
  `data.enablingTool: 'order_imagery'`. Targeted test:
  `tests/unit/engine/imagery.test.ts > a stale prescription refusal forwards
  the enabling tool`; `bun test tests/unit/engine/imagery.test.ts` (17 pass).

## F2 — Low — Implemented and verified

- **Status.** Implemented and verified.
- **Files/symbols.** `src/farmbench/engine/imagery.ts#orderImagery` — the RNG
  phase coordinate now addresses `fieldId:productId:orderSequence` instead of
  only `fieldId`; the monotonic per-order sequence is computed before the three
  normal draws.
- **Intentional behavior change.** Two paid orders for the same product on the
  same field in the same phase now draw independent values (still deterministic
  for the same initial state and seed). First-order readings and all freshness
  dates are unchanged in meaning but their noise draws change because the
  stream address changed.
- **Evidence.** New regression test:
  `tests/unit/engine/imagery.test.ts > sequential same-phase orders draw
  independent readings`; probe-05 post-fix shows three distinct sequential
  readings and probe-08 F2 (`different: true`).

## F3 — Low — Verified reachable (not a defect)

- **Status.** Verified reachable; no code change required.
- **Finding correction.** The audit's `probe-04` stripped F-001 to
  `zones: []`/`managementZones: []`, which the dispatcher rejects as an invalid
  zone array. That does not prove the branch is unreachable: fields created by
  a land auction
  (`src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`) have
  neither `zones` nor `managementZones`, and
  `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts`
  only validates `field.zones` when it is defined. Such a valid state reaches
  `NO_MANAGEMENT_ZONES` through the public dispatcher and returns the
  `soil_test` precision-grid enabling payload (which creates
  `managementZones` on success).
- **Evidence.** New regression test:
  `tests/unit/engine/imagery.test.ts > the dispatcher reaches
  NO_MANAGEMENT_ZONES on a zoneless field`; probe-08 F3 returns
  `NO_MANAGEMENT_ZONES` with `enablingTool: 'soil_test'` and
  `args: { samplingMode: 'precision_grid' }` on an invariant-valid state.

## F4 — Low — Implemented and verified

- **Status.** Implemented and verified.
- **Files/symbols.** `src/farmbench/engine/imagery.ts#imageryExpiry` — when
  `validUntilYearIndex` is absent and `validUntilDay < orderedDay`, the expiry
  year is inferred as `orderedYearIndex + 1`.
- **Evidence.** New regression test:
  `tests/unit/engine/imagery.test.ts > a legacy wrapped expiry resolves into
  the next crop year`; probe-02 post-fix reports
  `legacyWrappedNoYearField_expiry: {yearIndex: 1, day: 10}` and
  `legacyWrapped_freshAtDay361: true`; probe-08 F4 agrees.

## F5 — Low — Implemented and verified

- **Status.** Implemented and verified.
- **Files/symbols.**
  - `src/farmbench/engine/imagery.ts#orderImagery` and
    `#applyImageryPrescription` now return
    `{ enablingTool: 'borrow_operating_line', requiredCents, cashCents }` on
    `INSUFFICIENT_FUNDS`.
  - `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` — the
    `order_imagery` wrapper now spreads `result.data` on rejection, so the
    enabling payload survives the public surface; the tool description states
    that the farm weather station reduces imagery noise and other sensors do
    not.
  - `lat.md/crops.md#Precision imagery and decision support` documents the
    weather-station-only imagery noise path and the borrowing enabling tool.
- **Evidence.** New regression test:
  `tests/unit/engine/imagery.test.ts > insufficient funds returns the enabling
  borrowing tool on both paths` (public code `INSUFFICIENT_CASH`, raw handler
  code `INSUFFICIENT_FUNDS`); probe-08 F5.

## F6 — Low — Implemented and verified

- **Status.** Implemented and verified for the seed-1 scenario; the full
  365-day reference artifact was not regenerated (see verification scope).
- **Files/symbols.**
  - `src/farmbench/runner/scripted.ts#SalesMechanicScenario`,
    `#SALES_MECHANIC_SCENARIOS` and
    `#SALES_MECHANIC_SPECS.imagery_freshness_lifecycle` add a scripted
    freshness lifecycle: order day 1, wake to day 13 (`get_imagery_status`),
    wake to day 15 (`apply_imagery_prescription` OK), `advance_one_day` to day
    16 (`apply_imagery_prescription` → `PRECONDITION_FAILED`).
  - `docs/reference/scripted-year-baseline.json` gains the matching
    `mechanicScenarios` row and `mechanicBands` entry (only the new scenario
    was run; existing year/attempt/lens hashes were not regenerated).
- **Evidence.** `runSalesMechanicScenario('imagery_freshness_lifecycle', '1')`
  produced the committed `toolCodes` sequence
  `OK, OK, OK, OK, OK, OK, PRECONDITION_FAILED`; probe-08 F6 reads the
  committed scenario from the artifact. The existing `bun run reference:year`
  full-year regeneration was intentionally not run (environment-limited).

## F7 — Low — Implemented and verified (current tree already carried the fix)

- **Status.** Implemented and verified. `get_imagery_status` in the current
  tree computes `const alerts = imageryAlerts(state).filter(...)` once and
  derives `stale`/`expiringSoon` from it.
- **Files/symbols.** `src/farmbench/tools/registry/imagery.ts#imageryToolEntries`
  (`get_imagery_status`).
- **Evidence.** Source inspection plus `get_imagery_status` calls in
  probe-08 / existing unit tests.

## Artifact / comparability note

`docs/reference/scripted-year-baseline.json` changed only by appending the new
imagery scenario and its band. Existing attempts, other mechanic scenarios and
lens counterfactuals were not regenerated, so their hashes remain comparable;
the full-year reference check was not run in this environment.


