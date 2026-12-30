# Stage 5 — Cross-season persistence

**Question.** Does the `herbicide carryover` state persist across a tick, a phase and a year boundary, and does a second season show the carryover or resistance consequence of first-season choices?

**Gate verdict: Pass with caveat** (source-verified). The residue is persisted on the field across every tick/phase/year with no reset, and it continues to decay. The caveat is economic: with the opening 4.2 % organic matter, a full-rate day-300 spray has decayed to below the 0.1 "clear" band by the following spring, so only late or stacked applications carry a meaningful next-season consequence.

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Persisted shape | `FieldState.herbicideCarryover?: number` is part of the canonical field record, not a transient seam | `src/farmbench/engine/state/field-state.ts:119` | source-verified |
| Tick persistence | Agronomy reads the persisted value, decays it, and writes the new value back into the field object each tick | `src/farmbench/engine/agronomy.ts:1525–1530, 1607` | source-verified |
| Phase persistence | `runTick` advances the phase, runs systems in canonical order and passes the mutated field state forward; nothing resets `herbicideCarryover` per phase | `src/farmbench/engine/tick.ts:83–125`; `src/farmbench/engine/clock.ts:112–140` | source-verified |
| Year-boundary persistence | `advancePhase` resets only `day`/`phase` and increments `yearIndex` at day 365→1; field state (including residue) is not re-initialised. No year-rollover writer clears the scalar. | `src/farmbench/engine/clock.ts:112–140`; `src/farmbench/engine/state/field-state.ts:119` | source-verified |
| Work-order provenance survives | Completed spray work orders are retained in `state.workOrders` (no year-boundary prune), so the plant-back gate can find the last spray across the boundary | `src/farmbench/engine/state/types.ts` (`workOrders`); `src/farmbench/tools/registry/field-work.ts:290–312` | source-verified |
| Invariant at boundary | `assertFieldChemicalState` runs from the tick invariant hub (default `validate: true`) and rejects out-of-range carryover after rollover ticks too | `src/farmbench/engine/state/invariants.ts:191, 256, 750–756`; `src/farmbench/engine/tick.ts:116–120` | source-verified |
| Second-season consequence (resistance) | `fieldMoaResistance` rebuilds from completed work orders in completion order, resets the same-mode streak at year changes, and lets mechanical passes relieve pressure; persisted reviews read it | `src/farmbench/engine/agronomy.ts:604–700`; `lat.md/precision-agronomy.md` | source-verified |
| Second-season consequence (residue, arithmetic) | OM 4.2 % → `daily = 0.02 + 4.2×0.006 = 0.0452`; full-rate spray adds 0.25; after 100 days `0.25×0.9548^100 ≈ 0.0025` (below the 0.1 clear band and below the 1-day plant-back threshold `0.0167`). A late-day-300 spray clears by day ~1 of the next year. | `src/farmbench/engine/soil.ts:1352`; `src/farmbench/engine/crop-operations.ts:1212–1217`; `src/farmbench/engine/scenario.ts:100` | source-verified (arithmetic) |
| What does persist visibly | `field.herbicideCarryover` continues into the new year; observation band/plant-back/days-to-safe recompute from the persisted value; alerts fire while ≥ 0.4 | `src/farmbench/engine/observe-alerts.ts:2916–2930, 4675–4720` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | `get_field_status` / `get_observation` after the boundary; `plant_field` gate reads the persisted residue | `src/farmbench/tools/registry/observability.ts:1022`; `src/farmbench/tools/registry/field-work.ts:285` | source-verified |
| Registration / availability | `observe` and `field_work` domains, phase `*`/`M/A/E`, no year predicate | `src/farmbench/tools/registry.ts:1092` | source-verified |
| Handler | Read handlers project persisted fields; `plant_field` enforces the gate | `src/farmbench/tools/registry/field-work.ts:280–344` | source-verified |
| Engine mutation | Per-tick decay continues across the boundary; no clearing writer | `src/farmbench/engine/agronomy.ts:1525` | source-verified |
| Scheduler / Night caller | Agronomy tick each phase including the rollover night | `src/farmbench/engine/tick.ts:83–125` | source-verified |
| Persisted state / invariants | Scalar persisted; invariant bounds hold at every tick | `src/farmbench/engine/state/invariants.ts:750–756` | source-verified |
| Observation / alert | Band/plant-back/days-to-safe recomputed each read; alert at ≥ 0.4 | `src/farmbench/engine/observe-alerts.ts:4675–4720` | source-verified |
| Ledger / NAV settlement | Yield carryover drag is recomputed per stand; no year-boundary carryover liability/asset bucket | `src/farmbench/engine/yield.ts:384–393` | source-verified |

## Caveat

- On the canonical two-zone opening, the residue is never written at all because the zoned spray path skips the whole-field writer (HC-01); cross-season persistence is therefore only observable on unzoned fields until HC-01 is fixed.
- The persistence plumbing is real, but the decay curve makes a single early-season application economically negligible by the next spring. A second season "shows the consequence" only for late-season or stacked applications (or where the agent plants immediately after a spray under the plant-back gate). This is a calibration observation, not a wiring defect.
- Runtime behavior was not probed.

