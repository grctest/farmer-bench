# Stage 2 — Label table — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

Trace `get_crop_protection_label` and the engine label table: coherent rate/crop/stage/buffer/pollinator/re-entry/plant-back/resistance data per catalog SKU, and that catalog notes cannot override engine rules.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_crop_protection_label` `w3-read-tools.ts:179`, phase `*`, readOnly | Exposed | source-verified |
| Provider schema / fallback / aliases | optional `productId`/`product_id` | Admits alternative | source-verified |
| Dispatcher validation | `validateToolArgs` with fallback schema | Enforced | source-verified |
| Handler | `w3-read-tools.ts:191-210` enumerates `CROP_PROTECTION_LABELS` and `protectionProductLabel` | Real read | source-verified |
| Engine mutation | None | N/A | source-verified |
| Scheduler / Night caller | None | N/A | source-verified |
| Persisted state / invariants | table is a source constant, not persisted | Static | source-verified |
| Observation | published as tool data, not in `buildObservation` | Partial | source-verified |
| Ledger / NAV / scoring | None | N/A | source-verified |

## Positive path

The tool publishes `labels`, `stageLadder`, `reiModes` and an explicit `basis` string; `protectionProductLabel(id, label)` produces one normalized record. `driftDepositionFactor` and `bufferMet` consume the same engine label constants (`application-constraints.ts:173`, `weather.ts:1219`).

## Negative / guard path

Unknown ids are rejected (`UNKNOWN_ID`). The catalog note for `herbicide-broadleaf` is descriptive only; the engine table is the single authority now that the tool exposes it. There is no completeness check asserting every crop-protection SKU has a full label row, so a missing SKU silently degrades to `??` defaults in `crop-operations.ts:588` and `crop-interventions.ts:242`.

## Exact citations

- `src/farmbench/tools/registry/w3-read-tools.ts#cropProtectionLabelTool` (`:179`)
- `src/farmbench/engine/application-constraints.ts#CROP_PROTECTION_LABELS` (`:515`)
- `src/farmbench/engine/application-constraints.ts#protectionProductLabel` (`:623`)
- `src/farmbench/engine/application-constraints.ts#bufferMet` (`:173`)
- `src/farmbench/engine/weather.ts#driftDepositionFactor` (`:1219`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-05 | Low | No completeness assertion that every crop-protection SKU has a coherent engine label row; settlement falls back to `?? 0` buffer. |
