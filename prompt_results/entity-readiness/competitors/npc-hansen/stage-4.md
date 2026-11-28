# Stage 4: Scoring effect

This document audits the **scoring effect** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Constant | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY:25` | source-verified |
| Use | `createCompetitorSystem:181-184` converts capacity to NPC custom-work bps; NPC NAV `:195-208` | source-verified |
| Farm score | `engine/scoring.ts` has no arena/constant reference (NH-01); absent arena is bit-identical by construction | source-verified |
| Queue cost | `tools/registry/logistics.ts:561-573` reads arena summary for physical slot pressure | source-verified |

## Gate assessment

Effective: NPC NAV changes, but the promised farm-NAV scoring effect does not exist (NH-01); absence of an arena is bit-identical, which is the only part of the stage contract that holds.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Constant | `NPC_CUSTOM_WORK_NAV_BPS_AT_FULL_CAPACITY:25` | source-verified |
| Use | `createCompetitorSystem:181-184` | source-verified |
| Farm score | `engine/scoring.ts` | source-verified |
| Queue cost | `tools/registry/logistics.ts:561-573` | source-verified |

## Findings raised by this stage

NH-01
