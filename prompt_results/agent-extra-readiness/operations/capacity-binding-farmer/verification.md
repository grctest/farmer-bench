# Verification

Audit date: 2026-12-29. Current tree re-verified against `src/`, `lat.md/`,
`tests/` and the committed reference artifact. Two fixed-seed (`--seed 1`)
dispatcher probes were executed; full 365-day live runs were not.

## Evidence classes

| Class | Where used |
|---|---|
| `source-verified` | Live-caller chains and symbol behaviour across `src/farmbench/` |
| `runtime-probed` | `probes/probe-orientation-capacity.seed1.{ts,out}`, `probes/probe-binding-seed.seed1.{ts,out}` |
| `test-verified` | `tests/scheduler-capacity.test.ts`, `tests/unit/engine/capacity.test.ts`, `tests/unit/engine/enh-capacity-arbitration.test.ts`, `tests/unit/engine/enh-governing-constraint.test.ts`, `tests/unit/engine/p2-capacity-night-controls.test.ts` |
| `docs-verified` | `lat.md/scheduler.md#Capacity`, `lat.md/tool-domains.md#Work-order tools`, `lat.md/scheduler.md#Work orders` |
| `reference-artifact` | `docs/reference/scripted-year-baseline.json` (legacy, indirect) |

## Probe commands

```sh
bun prompt_results/agent-extra-readiness/operations/capacity-binding-farmer/probes/probe-orientation-capacity.seed1.ts
bun prompt_results/agent-extra-readiness/operations/capacity-binding-farmer/probes/probe-binding-seed.seed1.ts
```

### probe-orientation-capacity.seed1 (seed 1, day 1 morning)

- `get_observation`: `capacity` slice present (23 keys).
- `get_action_capacity`: `crew: 1, machines: 10, trucks: 1, crewHours: 6,
  availableCrewHours: 5.66, overheadReserveHours: 1.36, schedulableCrew: 1`.
- `observationMatchesDerived: true` (crew/machine/truck slots and 4 phase
  boards match `capacityResourcesForState` + `phaseCapacity`).

### probe-binding-seed.seed1 (seed 1, day 2 morning after delivery; barley)

| Scenario | Result |
|---|---|
| A — unconfigured `plant_field` | `QUEUED`, `queuedReason: phase_capacity`, `enablingTool: activate_work_order`, seed 3600→3600 |
| A — `activate_work_order` on queued order | `OK { alreadyScheduled: true }`, no binding |
| B — configured implement, bound | `OK`, `status: active`, `seedSettled: true`, inventory 3600→0, `Crop seed expense` posting |
| B — cancel at 0% progress | `OK`, `cancelled`, inventory stays 0, `seedReversedOnCancel: false` |
| C — owner busy → queue → promote | `QUEUED` seed 3600→3600; after tick `active`, `seedSettled: true`, seed 0, consumed exactly once |
| D — explicit `attachmentId` on `plant_field` | `NO_CAPABLE_EQUIPMENT`, `proposed`, seed unchanged |

## Prompt-cited anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | yes | yes | yes | 25 |
| `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | yes | yes | yes | 22 |
| `src/farmbench/tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | yes | yes | 14 |
| `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |

Additional inspected symbols/files:

- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`
- `src/farmbench/engine/scheduler/index.ts#runScheduler`, `#createSchedulerSystem`
- `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`,
  `#requireSeedInventoryForPlantOrder`
- `src/farmbench/engine/scheduler/work-orders.ts#cancelWorkOrder`
- `src/farmbench/tools/input-schema-fallbacks.ts` and
  `src/farmbench/tools/input-schema-fallbacks.json`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/scheduler.md#Capacity` | yes |
| `lat.md/scheduler.md#Work orders` | yes |
| `lat.md/tool-domains.md#Work-order tools` | yes |
| `lat.md/machinery-labor.md#Labor` (`@lat` cross-link on capacity) | yes |

## Limitations

- **No live 365-day dispatcher run.** Simulated days cost roughly 5 s each (a
  3-day `end_phase` sleep took ~15.2 s, so a 365-day run would be ~30 minutes).
  Year-scale evidence therefore relies on short fixed-seed `--seed 1` probes,
  source/test verification, and the committed reference artifact.
- **Reference artifact is legacy.** `docs/reference/scripted-year-baseline.json`
  is `ruleset: "standard"` with no `artifactHash` and `harvestedCropLots: 0`,
  so it is context, not proof of capacity binding.
- **Probe clock shortcut.** Probes order seed on day 1, advance four phases via
  `end_phase` + `end_day`, and then plant on day 2 (winter). Machines are laid
  up by the night pass, so probes call `draw_machine_from_layup` before binding,
  mirroring the intended spring sequence. Soil temperature is not forced; the
  probe uses barley (min soil temp 4 °C, day-2 soil ~5.8 °C), which is inside
  the winter germination gate but outside the catalog planting window (warning
  only).

## Summary

- Prompt anchors checked: 5; missing: 0; zero-caller prompt anchors: 0.
- Dispatcher probes executed: 2; scenarios: 6 (A, B, C, D and two capacity
  readouts).
- Findings recorded: 6 (2 high, 2 medium, 2 low).
- Verdict: pass with defects (F1 seed-strand on cancel; F2 queue/activation
  wiring; F3 dropped attachment; F4 seed fill; F5 dead helpers; F6 readout).


## Post-audit verification (2026-12-31)

Commands executed against the fixed tree, with results:

```sh
bun test tests/unit/extra-capacity-binding-farmer.test.ts
# 7 pass, 0 fail — F1 cancel reversal (3), F2 (2), F4 partial fill (1), F5/F6 (1)

bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts \
  -t "capacity shortfall|non-contractor"
# 2 pass, 0 fail — contractor fallback and capability-reminder notices

bun test tests/unit/engine/capacity.test.ts
# 5 pass, 0 fail

bun prompt_results/agent-extra-readiness/operations/capacity-binding-farmer/probes/probe-binding-seed.seed1.ts
# exit 0 — scenario A binds OK (auto-pairs planter); scenario B cancel restores
# seed 400 -> 4000 with `seedReversedOnCancel: true`; scenario C promotion settles
# once; scenario D explicit attachmentId binds OK / active

bun run lat check   # existing repo-wide baseline reports 286 errors; the
                    # scheduler.md edits introduce no new errors
bun run types       # environment-limited: timed out (SIGTERM) at 180 s; scoped
                    # tsc also timed out, so type-checking was not completable here
```

Golden/reference artifacts were not regenerated. The noop golden run does not
plant seed, so the new optional `inputMarketSeedConsumption.settlements` field is
not populated and its hashes are unaffected.
