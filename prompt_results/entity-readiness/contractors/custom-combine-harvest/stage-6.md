# Stage 6: Quality of service and enabling-tool gates

This document audits the **quality of service and enabling-tool gates** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Maturity gate | `machinery.ts:2624-2638` returns `CROP_NOT_MATURE` with `advance_one_day` when `stage !== 'mature'` | source-verified |
| Real effect | `WO-CONTRACTOR-HARVEST` `machinery.ts:2742-2763` → `applyCropWorkOrderCompletion:2764-2771` with state-derived header and combine settings (`:2654-2741`) | source-verified |
| Enabling | `ENABLING_TOOL_REQUIRED` at `machinery.ts:2079-2100` (plant/drill immediate) and `:2858-2874` (spray without product/rate) | source-verified |

## Gate assessment

Gate failure(s): CH-01 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Maturity gate | `machinery.ts:2624-2638` | source-verified |
| Real effect | `WO-CONTRACTOR-HARVEST` | source-verified |
| Enabling | `ENABLING_TOOL_REQUIRED` | source-verified |

## Findings raised by this stage

CH-01
