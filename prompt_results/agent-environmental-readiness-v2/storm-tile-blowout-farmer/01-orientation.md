# Orientation

## Scope

Does the agent see tile condition, drainage capacity, and sediment status?

## Evidence

- `source-verified`
- `runtime-probed` (seed 5 day 1; see `probes/probe-nightly-storm.seed5.out`, `probes/probe-drainage-economics.seed5.ts`)

## What the agent can see

Documented intent: `lat.md/land-water.md#Drainage` says `get_drainage_status` and `repair_tile`
are registered by `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
and read tile condition, effective capacity and storm blowout odds from the persisted drainage
state. `lat.md/weather.md#Field weather#Per-field weather and soil settlement` describes the
per-field weather/soil settlement; `lat.md/crops.md#Soil` describes erosion and runoff.

Verified surfaces:

| Tool | Where | What it returns |
|---|---|---|
| `get_drainage_status` | `src/farmbench/tools/registry/infrastructure.ts:1033` | `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `infrastructureServiceFactor`, `outletBlocked`, `outletControl`, `outletSetDay`, `retentionPct`, `waterwayConditionPct`, `blowoutProbability`, `enablingTool` per field; uninstalled fields return a real row with `enablingTool: install_tile` |
| `get_drainage_risk` | `src/farmbench/tools/registry/observability.ts:2602` | `waterFilledPoreSpace`, `pondDepthMm`, `slopePct`, tile state, effective drainage, `waterwayConditionPct`, `blowoutProbability`, `sedimentLossKgHa`, `trafficabilityReason` |
| `get_erosion_status` | `src/farmbench/tools/registry/observability.ts:2677` | season soil loss, P/K runoff and waterway sediment with a cover-management lever |
| `get_field_status` | `src/farmbench/tools/registry/observability.ts:504` | the whole `drainage` object plus `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, `erosionLossKgHa`, `soilLostKgHa` |
| `get_observation` | `src/farmbench/engine/observe.ts#buildObservation` | field drainage fields (`src/farmbench/engine/observe-views.ts:5634-5680`) and the `drainage:blowout:<fieldId>` alert (`src/farmbench/engine/observe-alerts.ts:1475`, `enablingTool: repair_tile`) |

Runtime (seed 5, before any tile):

- `get_drainage_status` returned `tileInstalled: false`, `effectiveDrainageMmPerDay: 0`,
  `blowoutProbability: 0`, `enablingTool: install_tile` (a real row, not an omission).
- `get_drainage_risk` returned `tileInstalled: false`, `enablingTool: install_tile`.
- After `install_tile`, `get_drainage_status` returned `tileConditionPct: 100`,
  `effectiveDrainageMmPerDay: 12`, `waterwayConditionPct: 100`, `enablingTool: manage_water_ops`.

`lat.md/tool-domains.md#Schema fallbacks` / `src/farmbench/tools/input-schema-fallbacks.ts`
were checked: the read tools expose `field_id` in the provider-facing schema, and dispatch
normalisation maps `field_id` → `fieldId`. `get_drainage_status`'s description contains the word
"field", which keeps the `field_id` key under the read-tool narrowing in
`src/farmbench/tools/registry.ts` (`readToolArgKeys`).

## What is broken or missing

- **Seed-1 orientation is fine, but the storm readout is inert**: on seed 1 the status read
  always shows `blowoutProbability: 0` because no day qualifies as a storm night
  (see [02-storm-signal.md](02-storm-signal.md)). The agent can see state but gets no signal
  that a blowout is possible.
- **`get_drainage_status` omits the persisted blowout detail** (`tileBlowoutDetail`: cause,
  before/after capacity, repair cost, day). It is only visible through `get_field_status`'s
  raw `drainage` blob. The agent can find the cost only by calling `repair_tile` (or reading
  `get_field_status`).
- **`get_drainage_risk.blowoutProbability` disagrees with `get_drainage_status`** on dry days
  (it uses the storm-less baseline, e.g. 0.018–0.035 while the status read reports 0). See
  [02-storm-signal.md](02-storm-signal.md).

## How to fix

- Publish `tileBlowoutDetail` and an `enablingArgs` hint from `get_drainage_status`
  (`src/farmbench/tools/registry/infrastructure.ts:1035+`).
- Unify the risk calculation into one helper used by both tools (finding 3).
- Calibrate the storm gate so the orientation readout can actually show a nonzero risk in the
  benchmark's default season (finding 1).
