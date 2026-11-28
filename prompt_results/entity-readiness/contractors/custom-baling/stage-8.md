# Stage 8: Interaction with fields, herds, machines and staff

This document audits the **interaction with fields, herds, machines and staff** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Field binding | `field = state.fields.find(...)` `machinery.ts:2101-2107`; settlement mutates only `field.id` | source-verified |
| Labour | Crew-days substitute for owned kit: `fuelCents:0`, `wearHours:0` `machinery.ts:3086-3088` | source-verified |
| Distinct services | `opMap` `machinery.ts:2566-2577` and `RECORDED_ONLY_CONTRACTOR_SERVICES` `:423-427` keep services separate | source-verified |

## Gate assessment

All applicable gates pass on source evidence for this stage.

**Stage verdict:** Fully functional (source-only)

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Field binding | `field = state.fields.find(...)` | source-verified |
| Labour | `fuelCents:0` | source-verified |
| Distinct services | `opMap` | source-verified |

## Findings raised by this stage

None.
