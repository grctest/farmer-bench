# Stage 1 — Orientation

Before harvesting, the agent needs to see a field's stone load, any rock-risk zone, and the combine's condition/trap state so it can decide whether to pick stone or bring a stone picker. The read surface is healthy for generic soil data but **blind to stone and rock**: `buildObservation` and `get_field_status` expose water/temperature/GDD/stage/compaction only, and no alert or opportunity ever mentions stone or rock. The agent cannot perceive the risk its strategy is built around.

## What works

- `get_fields` / `get_field_status` return `id`, `acres`, `trafficable`, `soilWaterMm`, `soilTemperatureC`, `gddAccrued`, crop `id`/`stage`, plus `compaction`, `soilNitrateKgHa`, `residueKgHa` (`src/farmbench/engine/observe.ts#buildObservation:667-699`; `FieldObservation` at `:172-190`). [[lat.md/crops#Soil]] [[lat.md/tool-catalog#Observation and memory]]
- Machine condition and grounding are observable: `get_machinery_status` returns condition, engine hours, out-of-service state and `grounded: machineGrounded(machine)` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries:148-205`; `machineGrounded` at `src/farmbench/engine/machinery.ts:233`). [[lat.md/machinery-labor#Machinery wear]]
- Opportunities carry an enabling `tool` and `requires` list (`observe.ts:1215-1222`, from `profit-opportunities.ts#visibleProfitOpportunities`), so the generic "what can I do next" surface exists even though it has no stone entry.
- `soilLoad`-bearing state is at least validated: `stoneLoad` is a bounded safe integer 0..3 (`state/field-state.ts:133`, `state/invariants-foundation.ts:57-61`), so if a value were present the engine would not crash on it. [[lat.md/state-seams]]

## What is broken or missing for an AI agent

- **No stone field in the observation.** `FieldObservation` has no `stoneLoad`, and `buildObservation`'s field map (`observe.ts:673-699`) never copies it. `grep` for `stone|rock` in `observe.ts` matches only `trafficable` (`:176,676`). `get_field_status` (`tools/registry/observability.ts#observabilityToolEntries`) contains no `stone`/`rock` token at all. An agent cannot rank fields by stone risk before planting or harvest.
- **No rock-risk zone or trap view.** No observation exposes `rockTrap`/`rockTrapEngaged`; `get_machinery_status` reports condition and `grounded` but not the trap seam (`machinery.ts:148-205`). The `RockTrapState` shape exists only in state/invariants (`state/land-state.ts:61`, `invariants-foundation.ts:268,352-359`), never in a tool read.
- **No stone/rock alert or opportunity.** The alert assembly at `observe.ts:936-973` contains ~30 domain sources (wildlife, forage, greenhouse, shop, market-rhythm, …) but none for stone or rock; `profit-opportunities.ts` has no `stone`/`rock` entry. `noticeEnablingTool` (`:1009-1018`) never suggests a stone action.
- More fundamentally, a tool-driven field is *always* stone-free: `stoneLoad` is optional and no initializer runs in production (the only write paths are picker reductions at `crop-operations.ts:1193-1195`/`scheduler/zone-commit.ts:154-162` and direct state writes in `runner/lifecycle-drivers.ts:655,741`). So even a correct observation would show 0/undefined for an agent's whole season. See F-01/F-08.

## How to fix

- Add `stoneLoad`, `stoneRiskBand`, `rockTrapEngaged` and `machineConditionPct` to `FieldObservation` (`observe.ts:172-190`) and populate them in `buildObservation` (`:672-699`) from `field.stoneLoad` and the bound harvest machine.
- Add `stoneAlerts()` to the `allAlerts` list (`observe.ts:936-973`) for a stone-sensitive crop on a field with `stoneLoad > 0`, with `enablingTool: 'stone_pick'` and the rock-trap reminder; add a matching `visibleProfitOpportunities` entry (`profit-opportunities.ts`).
- Expose `get_machinery_status` `rockTrap` (`machinery.ts:148-205`) and give `configure_machine` an `engageRockTrap` action so trap state is both readable and writable (see stage 4).
- First create a production source for `stoneLoad` (F-01); otherwise these reads only report zero.

## Evidence

Source-verified: `observe.ts:172-190,667-699,936-973,1009-1018,1215-1222`; `tools/registry/observability.ts#observabilityToolEntries`; `tools/registry/machinery.ts:148-205`; `state/field-state.ts:133`; `state/invariants-foundation.ts:57-61,268,352-359`; `profit-opportunities.ts` (no stone/rock token). Runtime dispatcher probe unavailable — see folder README (`--seed 1` exited 1 with the canonical-JSON error). [[lat.md/tool-domains#Schema fallbacks]]
