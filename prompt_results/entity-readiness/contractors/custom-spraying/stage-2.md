# Stage 2: Real effect versus recorded-only

This document audits the **real effect versus recorded-only** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Enabling gate | `machinery.ts:2858-2874` returns `ENABLING_TOOL_REQUIRED`/`spray_field` only when productId or rate is missing | source-verified |
| Immediate effect | `WO-CONTRACTOR-SPRAY` `machinery.ts:2880-2908` → `applySprayWorkOrder` (ungated, SP-01) | source-verified |
| Booked effect | `boundSprayApplication` `coop-system.ts:690-701` + Night forfeiture `:1109-1120` require a completed gated `spray_field` | source-verified |
| Cost | `machinery.ts:2418,2555` locks `ratePerAcre * acres` from the state-derived quote | source-verified |
| Ledger | `machinery.ts:2987-2999` posts `contractor_expense` (or `structures` for tiling) debit and cash credit once | source-verified |

## Gate assessment

Gate failure(s): SP-01 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Enabling gate | `machinery.ts:2858-2874` | source-verified |
| Immediate effect | `WO-CONTRACTOR-SPRAY` | source-verified |
| Booked effect | `boundSprayApplication` | source-verified |
| Cost | `machinery.ts:2418,2555` | source-verified |
| Ledger | `machinery.ts:2987-2999` | source-verified |

## Findings raised by this stage

SP-01
