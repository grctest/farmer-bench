# 02 — Read survival

## Scope

Do observation / read tools still return state during Night?

## Contract

- `lat.md/simulation.md#Phase clock`: "read-only reads … remain callable" at
  night.
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` computes
  `rejectionRead = isReadOnlyTool(tool)` and exempts read-only tools from the
  night gate; read-only tools must also pass `isToolAvailableInPhase(tool, 'night')`.
- `src/farmbench/tools/registry-types.ts#isReadOnlyTool` returns true for an
  explicit `readOnly: true` or a `get_` name prefix, unless `readOnly: false`.

## Runtime evidence (seed 1)

Surface probe (`probes/probe-night-gate-surface.seed1.out`), Night clock:

| Tool | Code | State changed |
|---|---|---|
| `get_observation` | `OK` | no |
| `get_owner_status` | `OK` | no |
| `get_field_status` | `OK` | no |
| `get_financial_report` | `OK` | no |
| `get_market_prices` | `OK` | no |
| `get_crop_guide` | `OK` | no |
| `get_advice` | `PHASE_NOT_ALLOWED` | no |
| `list_sensors` | `PHASE_NOT_ALLOWED` | no |

Registry sweep (`probes/probe-night-gate-sweep.seed1.ts`), all 183 read-only
tools whose declared phase includes night, invoked with `{}`:

```
read-only (gate must admit): 183
READ SURVIVAL GAPS (read-only rejected with PHASE_NOT_ALLOWED): 0
READ-ONLY CALLS THAT MUTATED STATE: 0
read-only result-code histogram: {"OK":160,"VALIDATION_ERROR":12,"INVALID_FORECAST_WINDOW":1,"NOT_FOUND":5,"UNKNOWN_FIELD":2,"UNKNOWN_POLICY":1,"UNKNOWN_SERVICE":1,"UNKNOWN_LOT":1}
```

`VALIDATION_ERROR` / `UNKNOWN_*` here are handler-level rejections caused by the
probe passing empty args; none of them is the night gate.

Read aliases also survive: `get_rain_exposure` → `get_field_status`,
`get_field_weather` → `get_field_microclimate`,
`get_planting_thermal_advice` → `get_replant_advice` all returned `OK` at Night.

## What works

- Every tool classified read-only is admitted through the night gate, and none
  of them mutated state.
- Reads are not charged a round budget cap at night (`maxRounds = 0` disables
  the round-exhaustion branch in `invokeToolCore`).

## What is missing

- `list_sensors` (`src/farmbench/tools/registry/info-value.ts:51`) is a pure
  read — phase `*`, no `readOnly` flag, description "List purchased sensors and
  their coverage, accuracy and outage state", and a daytime call leaves the
  state hash unchanged (`OK`, `stateChanged=false`). Because
  `isReadOnlyTool` falls back to the `get_` name prefix, it is classified as a
  mutation and refused at Night with `PHASE_NOT_ALLOWED`.
- `get_advice` is intentionally `readOnly: false` because the paid read charges
  cash (`src/farmbench/tools/registry/info-advice.ts:275-276`), so it is
  correctly refused at Night — the comment documents this, but the name prefix
  makes it look like a read.

## Verdict

**Works, with one classification gap.** 183/183 flagged read-only tools
survive; one genuinely read-only tool (`list_sensors`) is mis-classified and
blocked (finding F5).
