# Stage 1 — Orientation

The agent needs to see protein, moisture, germination and contract terms before choosing malting over feed. A guidance tool exists and the harvest report is readable on the lot, but the field-status read omits the protein inputs and no tool publishes the acceptance reason before commitment.

## What works

- `get_malting_n_guidance` (`src/farmbench/tools/registry/observability.ts:849-851`) is registered and is invoked by the committed scripted scenario (`src/farmbench/runner/scripted.ts:1089`), so the nitrogen guidance lever is reachable.
- `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:696`) exposes the `malting_barley` programme's `documents`, `obligations`, `traps` and numeric 150¢/bu premium (`src/farmbench/engine/specialty-contracts.ts:635-657`).
- A harvested lot carries `harvestReport.proteinPct`, `lot.moisturePct`, `lot.grade` and report `germinationPct`/`cumulativeDailyQuality` (`markets-specialty.ts:1132-1155`); `get_inventory`-style reads return lot objects including `grade`, so the realized quality is observable after harvest. [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## What is broken or missing for an AI agent

- `get_field_status` rows omit `proteinInputs` (`src/farmbench/tools/registry/observability.ts`), even though `src/farmbench/engine/crop-operations.ts:261-280` writes protein rate/timing/soil supply. A grep for `proteinInputs` in observability/observation views finds no field.
- No tool returns `maltingBarleyQuality`'s `accepted`/`reason`/`valueFactor` (`src/farmbench/engine/crop-quality.ts:665-703`); the agent must infer acceptance from spec bands.
- The `specialty_sale` opportunity (`src/farmbench/engine/profit-opportunities.ts:42-46`) points at `settle_specialty_contract` but is subject to the capped observation slice (`src/farmbench/engine/observe.ts:564,1243`), so it can be crowded out.
- The committed artifact's guidance call uses `crop: 'corn'` (`scripted.ts:1089`), not barley, so even the guidance step is not representative of this persona.

## How to fix

1. Add `proteinInputs`, `cumulativeQuality` and a predicted `maltingAcceptance` with reason to `get_field_status` and `get_inventory`.
2. Pin the `specialty_sale` opportunity when a barley lot exists.
3. Change the scripted guidance step to barley (stage 8). [[lat.md/tool-catalog#Tool catalog#Observation and memory]]

## Evidence

`observability.ts:849-851`; `markets-specialty.ts:696,1132-1155`; `specialty-contracts.ts:635-657`; `crop-operations.ts:261-280`; `profit-opportunities.ts:42-46`; `observe.ts:564,1243`; `scripted.ts:1089`; grep finds no `proteinInputs` in observability/observation views. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/crops#Crops and soil#Crop quality and rotation memory]]
