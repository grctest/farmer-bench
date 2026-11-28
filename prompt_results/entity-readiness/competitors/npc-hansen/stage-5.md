# Stage 5: Reachability

This document audits the **reachability** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Discovery | `get_competitors` `advanced-systems.ts:1850-1914`, domain `competitors`, phase `*`, `readOnly:true` | source-verified |
| Refusal | `SLOT_FULL` `logistics.ts:648,1253` names `npcBookedBu`, `nextAvailableDay`, `schedule_delivery` | source-verified |
| Disclosure | Arena summary plus `publicCompetitorRows` and published contractor quotes are returned on every read (NH-04) | source-verified |

## Gate assessment

Reachable: discovery is a phase-`*` read and the write gate emits a specific, non-destructive `SLOT_FULL` with next-day guidance; attribution of the refusal to the read tool is documentation drift (NH-04).

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Discovery | `get_competitors` | source-verified |
| Refusal | `SLOT_FULL` | source-verified |
| Disclosure | `publicCompetitorRows` | source-verified |

## Findings raised by this stage

NH-04
