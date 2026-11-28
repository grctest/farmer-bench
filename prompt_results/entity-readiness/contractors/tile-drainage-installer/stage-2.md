# Stage 2: Real effect versus recorded-only

This document audits the **real effect versus recorded-only** stage of the entity against current source. Every trace row is a direct read of the current tree; no runtime claim is made.

**Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

## End-to-end trace (current source)

| Trace field | Current source value | Evidence |
|---|---|---|
| Real effect | `contractorTileInstallEffect` `coop-system.ts:643-680`, `machinery.ts:2910-2922`; `installTile` `tile-drainage.ts:154-161` | source-verified |
| Drainage value | `contractorTileWaterloggingRelief` `tile-drainage.ts:240-254` persisted on `field.drainage` | source-verified |
| Night settlement | `coop-system.ts:1147-1157,1158-1170` posts to `structures` (TD-04) and applies relief | source-verified |
| Gates | `machinery.ts:2149-2164` checks only already-tiled/frozen (TD-03) | source-verified |
| Cost | `machinery.ts:2418,2555` locks `ratePerAcre * acres` from the state-derived quote | source-verified |
| Ledger | `machinery.ts:2987-2999` posts `contractor_expense` (or `structures` for tiling) debit and cash credit once | source-verified |

## Gate assessment

Gate failure(s): TD-01, TD-02, TD-03, TD-04 — see findings-and-fixes.md.

**Stage verdict:** Partially functional

## Evidence matrix

| Claim | Symbol / artifact | Class |
|---|---|---|
| Real effect | `contractorTileInstallEffect` | source-verified |
| Drainage value | `contractorTileWaterloggingRelief` | source-verified |
| Night settlement | `coop-system.ts:1147-1157,1158-1170` | source-verified |
| Gates | `machinery.ts:2149-2164` | source-verified |
| Cost | `machinery.ts:2418,2555` | source-verified |
| Ledger | `machinery.ts:2987-2999` | source-verified |

## Findings raised by this stage

TD-01, TD-02, TD-03, TD-04
