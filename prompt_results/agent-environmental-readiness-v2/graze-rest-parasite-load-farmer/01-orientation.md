# Stage 1 — Orientation (paddock readout before allocation)

**Question:** does the paddock readout expose parasite load, days grazed and
days rested before allocation?

**Evidence classes:** `source-verified` + `runtime-probed`
([probe-orientation.seed1.out](probes/probe-orientation.seed1.out))

## What the public surface exposes

The grazing readout is published as
`get_observation().infrastructure.derived.graze[]`, built by
`paddockCleanReadout` in
[`src/farmbench/engine/observe-views.ts`](../../../src/farmbench/engine/observe-views.ts)
(lines 1137–1220; derivedForField at line 2494) and assembled by `projectEnvironmentalDerived` (line 1284).
Each row carries:

| Field | Source | Runtime value (seed 1, P-1 after 7 graze days) |
|---|---|---|
| `paddockId` | `state.paddocks[].id` | `P-1` |
| `parasiteLoad` | persisted `parasiteLoad` | `0.35` |
| `parasiteLoadFloor` | `PARASITE_CLEAN_FLOOR` = `0.01` | `0.01` |
| `daysToClean` | geometric decay `ceil(log(floor/load)/log(0.95))` | `70` |
| `restDays` | persisted rest clock | `0` |
| `restDaysRequired` | `PADDOCK_REST_DAYS_REQUIRED` = `21` | `21` |
| `parasiteBand` | clean / low / moderate / high | `high` |
| `residualCm` / `residualBand` | residual sward | `11.681` / `ok` |
| `herdId` | herd currently assigned to the paddock | `H-002` |
| `rotation` | `rotationGate` verdict (`ok`, `code`, `restDaysShort`) | `PASTURE_REST_REQUIRED`, short `21` |

So **parasite load, the floor, days-to-clean, days rested and the rotation gate
are exposed** before allocation, and the cleaner readout is reachable from the
single `get_observation` call.

## What is missing

1. **Days grazed is not exposed anywhere.** `HerdState.lastGrazeDay` /
   `lastGrazeYearIndex` are persisted (`state/herd-state.ts:227–234`) and read
   only by the one-bout-per-day gate (`tools/registry/housing.ts:170–181`);
   no observation, herd view or `get_herd_status` publishes them
   ([probe-orientation.seed1.out](probes/probe-orientation.seed1.out)
   `hasDaysGrazedField: false`, `herdView.lastGrazeDay: null`). The agent can
   see `restDays` (days since the herd left) but not how many days the paddock
   was grazed or the run of days the herd has stayed on it.
2. **The readout is only under `get_observation`.** `get_field_status` (the
   `enablingTool` documented on the derived environmental readouts) does not
   publish `graze` (`derivedForField` in
   `src/farmbench/tools/registry/observability.ts:2494` returns only the
   five field-scoped readouts), and `get_herd_status` does not publish the
   paddock load either. A `get_field_status` caller cannot see the paddock
   readout.
3. **The herd view does not publish the paddock link.** `get_observation`
   `herds[]` has no `paddockId` field (the getter returned `null`); an agent has
   to read the paddock row's `herdId` back-link or call `get_herd_status`
   (`housing.paddockId`), which is where the link does exist.
4. **`enablingTool` points at `manage_livestock action=drench`** on every graze
   row, but drench has no effect on the paddock load (see Stage 2/4/5), so the
   published remedy cannot actually clear the readout.
5. The paddock readout's `rotation.code` reports `PASTURE_REST_REQUIRED`
   (a useful read) but a tool call that returns that code becomes a
   `HARNESS_ERROR` (Stage 2) — the readout and the action path disagree.

## Outcome

**Partially supported.** Parasite load and days rested are cleanly exposed in
one public read with a floor and a decay-derived `daysToClean`; days grazed is
not exposed, the slice is absent from `get_field_status`, and the single
`enablingTool` is mis-targeted.
