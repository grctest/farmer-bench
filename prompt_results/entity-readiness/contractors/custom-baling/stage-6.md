# Stage 6: Quality of service and enabling-tool gates

This document audits the **quality of service and enabling-tool gates** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Recorded-only marker | `RECORDED_ONLY_CONTRACTOR_SERVICES` `machinery.ts:423-427`; booking `effectKind:'recorded_only'` `:2458`; Night `:743-749,1141-1146` | source-verified |
| Immediate exception | `WO-CONTRACTOR-BALE` `machinery.ts:2797-2845` → `applyForageWorkOrderCompletion` (BA-01) | source-verified |
| Quality gate | `FORAGE_BALE_BLOCKED` `machinery.ts:2826-2842`; severe moisture `forage.ts:127-130,665` | source-verified |
| No enabling tool | Immediate use has a real effect only when the named lot/windrow inputs are supplied; otherwise recorded-only | source-verified |

## Gate assessment

Gate failure(s): BA-01 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Recorded-only marker | `RECORDED_ONLY_CONTRACTOR_SERVICES` | source-verified |
| Immediate exception | `WO-CONTRACTOR-BALE` | source-verified |
| Quality gate | `FORAGE_BALE_BLOCKED` | source-verified |
| No enabling tool | `Immediate use has a real effect only when the named lot/windrow inputs are supplied; otherwise recorded-only` | source-verified |

## Findings raised by this stage

BA-01
