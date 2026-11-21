# Stage 1 — Orientation

**Intended behavior (design).** An agent must be able to see what protected infrastructure and climate state exist before acting. `lat.md/crops.md#Greenhouse climate and IPM` defines the field-local climate/IPM seam and the `manage_greenhouse` status read; `lat.md/tool-catalog.md#Crop and animal expansion` registers the protected-structure and postharvest status tools; `lat.md/tools#Observations` promises compact observations that surface alerts, deadlines, and labelled profit levers without leaking hidden truth.

## What works now

- **`get_protected_structure_status` — exposed, reachable, functional.** Registered in [`src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`] at order 145 with `phase: '*'`. Seed-1 probe returned `OK {"structures":[],"profiles":{...}}`, and after a build it listed `PROTECTED-0-1` on `F-001`. The published `PROTECTED_STRUCTURES` profiles (yield multipliers, energy, season-extension days) come from [`src/farmbench/engine/protected-cultivation.ts#PROTECTED_STRUCTURES`].
- **`get_postharvest_status` — exposed, reachable, functional.** Same registry at order 143, `phase: '*'`; probe returned installed lines, `processedKg`, and the `POSTHARVEST_LINES` profiles.
- **`get_field_status` — exposed and functional.** Probe on the opening field returned acres, trafficability, soil water/temp, GDD, crop, and history; it is the standard field read.
- **`manage_greenhouse status` — exposed, reachable, functional.** [`src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries`] `status` maps every field with a `greenhouseClimate` seam to `{mode, setpointC, humidityPct, degreeHours, stickyCount, beneficialReleases, diseaseFactor}` plus greenhouse alert ids (`:114-139`). Probe after enabling heat showed all fields populated; a later probe at 95 % humidity showed `diseaseFactor: 1.85` and a `greenhouse:humidity:F-001` alert.
- **Greenhouse alerts reach the agent.** [`src/farmbench/engine/observe.ts#buildObservation`] imports `greenhouseAlerts` (`:115`) and spreads them into `allAlerts` (`:934`). High humidity and overdue sticky cards are therefore visible in `get_observation`.
- **Protected levers are now in the observation's `opportunities`.** [`src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`] publishes `protected_structure`, `greenhouse`, and `postharvest_line` levers (`:71-85`, gated at `:417-428`), and `buildObservation` projects them into `opportunities` (`:1142`). This resolves the "no protected lever" half of v2 G11.
- **Tool discoverability fixed (G15).** Although the protected tools rank at indices 304–381 of the 388-item seed-1 tool list, [`src/farmbench/providers/prompt.ts#visibleToolNames`] (`:146-177`) promotes `EXPANSION_TOOL_NAMES` (including all eight protected tools) and lever tools into the head of the 200-name text slice. Probe: `buildDayPrompt(...).prompt` "Available tools:" line contains `manage_greenhouse`, `process_harvest_lot`, and `raise_transplants`.

## What is broken or missing now

- **No structured protected/greenhouse/postharvest/transplant view in `Observation` (G11, PARTIAL).** The `Observation` interface ([`src/farmbench/engine/observe.ts:440`]) has `opportunities`, `fields`, `alerts`, and deadlines but no `protected`, `greenhouse`, `postharvest`, or `transplant` block; `FieldObservation` likewise has none. There are no `postharvestAlerts` or `transplantAlerts` functions. The agent must call four separate status tools to assemble the protected picture, even though those tools are now discoverable.
- **`lat.md` drift (G16).** `lat.md/crops.md#Greenhouse climate and IPM` still claims the nightly climate call is skipped on owner-only farms; that is false (Stage 2). This audit cannot edit `lat.md/`.

## Exact fixes

1. Add bounded `protected`, `greenhouse`, `postharvest`, and `transplant` views to `Observation` and `FieldObservation` in [`src/farmbench/engine/observe.ts`], populated from `state.extendedSystems.protectedStructures`, `.postharvest`, `.transplants`, and each field's `.greenhouseClimate`. Add `postharvestAlerts` (unprocessed lots / exhausted daily capacity) and `transplantAlerts` (ready batches) and spread them into `allAlerts` near `:934`.
2. Update the stale paragraph in `lat.md/crops.md#Greenhouse climate and IPM` to point at `runNightDomainPasses` (parent-agent task; not edited here).
