# Verification ledger

Verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified` (symbol/path read) and `runtime-probed` (executed through `createRun`/`createSession`/`invokeTool` with a fixed seed).

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Runtime probed |
|---|---|---|---|---|
| `src/farmbench/engine/tile-drainage.ts#dailyTileDrainageMm` | yes | yes | yes | yes |
| `src/farmbench/engine/tile-drainage.ts#drainedWaterloggingFactor` | yes | yes | yes | source |
| `src/farmbench/engine/tile-drainage.ts#tileReopensField` | yes | yes | yes | yes |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | yes |
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | yes | yes |
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | yes | yes | yes |
| `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` | yes | yes | yes | source |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | yes (via `get_observation`) |
| `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks` | yes | yes | yes | source |
| `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays` | yes | yes | yes | source |
| `src/farmbench/engine/water-operations.ts#applyReplantFieldCompletion` | yes | yes | yes | source (no production caller) |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | n/a | n/a | schema probed |

## Source files cited

- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/emergency-response.ts` — present
- `src/farmbench/engine/events-breadth.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/tile-drainage.ts` — present
- `src/farmbench/engine/water-operations.ts` — present
- `src/farmbench/engine/crop-kill-gates.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/field-work.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `README.md` (root) | yes |

## Runtime probes executed (all fixed-seed, in-memory)

| Probe | Seed | Result |
|---|---|---|
| Tool exposure / orientation | 1 | 14 relevant tools exposed; tile capacity, trafficability and drainage risk readable |
| `install_tile` cash + capacity | 1 | OK, 3,800,000c debited, effective 12 mm/day |
| `dailyTileDrainageMm` / `pondDepthMmForField` / `tileReopensField` | 1 | 12 vs 0 drainage; pond 7.20 → 0.108 mm; reopen true warm / false frozen |
| Soil wetness gate | 1 | 0.95 available water → `saturated`; 0.80 → `trafficable` |
| Flood event trafficability + work window | 1 | `trafficable: false`; harvest/outdoor `TRAFFICABILITY` |
| Flood young-stand drown | 1 | `stage: failed`, `deathCause: drown` on first active tick |
| Flood incident playbook | 1 | `move_machinery` / `sandbag` mutate assets and charge 6,000c total; `pump` charges 3,000c with no water-state change; replay refused |
| Replant-squeeze playbook | 1 | `order_seed` mints 100 kg; `replant_field` resets stand at 0.85 factor and consumes seed |
| `get_replant_advice` on failed stand | 1 | `replantRecommended: false`, `replantFeasible: true` |
| Natural flood reachability (RNG replay) | 1–10, 1–200 | 0 floods seeds 1–10; 25/200 seeds have a flood; seed 12 day 28 night hits |
| Natural flood auto-incident | 12 | flood event 12 ticks auto-opens incident; 18 unprotected assets notice |
| Armed flood incident handoff | 1 | armed 70-tick event does NOT auto-open an incident |
| Schema readout | 1 | provider schemas present; `get_drainage_risk` exposes `field_id` only |

## Notes

- No production, test, catalog, config or `lat.md/` file was modified by this audit.
- Probes were run from `/tmp/flood-probes/`; `prompt_results/.../probes/` (if present) was left untouched.
- A full 365-day standard run was not executed: `realism/bench/bench.json` reports 1460 ticks, p95 ~6.2 s/tick, ~40 minutes total for seed 1.


---

# Implementation verification (2026-12-30)

Exact targeted commands run after remediation:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/flood-waterlogging-remediation.test.ts` | 9 pass, 0 fail (21 expect calls) |
| `bun test tests/unit/engine/flood-waterlogging-remediation.test.ts tests/unit/engine/flood-machinery-emergency.test.ts tests/unit/engine/replant-seed-guard.test.ts tests/unit/reachable-thresholds.test.ts` | 35 pass, 0 fail (110 expect calls) |
| `bun test tests/unit/wire-canonical-helpers.test.ts tests/unit/engine/drainage-status-unknown.test.ts` | pass (existing replant/tile guards) |
| `bunx biome check` on all touched `src/` files plus the new test | clean (format applied; no errors) |

Behavior pinned by the new test file:

- `majorFloodYieldFactor('C') === 0`, `'B' === 0.5`, `'A' === 0.75` (calibrated `lowlandYieldLoss` band is live).
- A 150 mm/day storm on an undrained lowland field produces pond depth ≥ `DROWN_POND_MM` (2.5 mm), `fieldTrafficableForWork` blocks at `TRAFFICABILITY_POND_MM`, and `evaluateCropKillGates` returns `drown`.
- `fieldTrafficabilityReason` returns `flood` during an active flood event.
- `respondToIncident(..., 'pump', [fieldId])` lowers pond depth and soil water and reports `affectedFieldIds`.
- An active armed flood is reconciled into a `flood` incident with `INCIDENT_FLOOD_OPENED`.
- `replant_field` targets a named field, clears `deathCause`, and leaves other failed fields untouched.
- `get_replant_advice` returns `replantRecommended: true` and `failedStand: true` for a failed stand.
- `get_drainage_status` returns `tileConditionPct: null` for an untitled field.
- `createRun({ seed: '1', floodScenario: { startDay: 40 } })` arms the calibrated major flood.

Known unrelated pre-existing failures left untouched (not caused by this remediation):

- `tests/unit/engine/emergency-response.test.ts`: expects `UNKNOWN_ID`; the dispatcher surface maps it to `NOT_FOUND` (`src/farmbench/tools/tool-codes.ts`).
- `tests/infrastructure-observation.test.ts`: asset view now includes `daysUntilDue` not in the old expectation.
