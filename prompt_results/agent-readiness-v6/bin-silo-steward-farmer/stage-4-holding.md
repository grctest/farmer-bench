# Stage 4 — Holding (bin-and-silo steward farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`manage_storage action=aerate` and `get_storage_status`: airflow caps, equilibrium moisture, fan cost, dry-matter quantity/value changes, wet-holding advancement, heating notices, repeated-call behavior.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `aerate` action registered once in storage entries. | source-verified |
| Reachable | Requires a stored lot and fan/energy state. | source-verified |
| Executed | Single live caller `registry/storage.ts:989` passes rule-owned `AERATION_FAN_COST_CENTS_PER_HOUR` (H-42-1 fixed). | source-verified |
| Effective | `aerationEquilibriumMoisturePct:642` and `aerateGrainLot:1228` conserve dry matter; `advanceWetHoldingClocks:405` advances clocks. | source-verified |
| Observable/recoverable | Heating notices via `grainStorageRiskReadout:920` and alerts. | source-verified |
| Settled/durable | Aeration result persists on lot; `assertBinEntryState:361`. | source-verified |
| Repeatable/economical | Re-aeration recomputes toward equilibrium; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `manage_storage(action=aerate, structureId, hours?, ...)`.
- **Registration/availability:** `registry/storage.ts`; `TOOL_REGISTRY:579`.
- **Handler:** aeration handler at `:989`.
- **Engine mutation:** `drying.ts#aerateGrainLot:1228`, `#aerationEquilibriumMoisturePct:642`; `storage-logistics.ts#advanceWetHoldingClocks:405`.
- **Scheduler/Night caller:** Night wet-holding and shrink updates; aeration is synchronous.
- **Persisted state/invariants:** lot moisture/quantity/value; `assertBinEntryState:361`.
- **Observation/alert:** `drying.ts#grainStorageRiskReadout:920`; `get_storage_status`.
- **Ledger/NAV:** fan cost posts at the rule-owned rate (H-42-1 fixed).
- **Exact symbols:** `src/farmbench/tools/registry/storage.ts:989`; `src/farmbench/engine/drying.ts:642,920,1228`; `src/farmbench/engine/storage-logistics.ts:405`.

## Positive path
Aerate a wet lot; assert moisture moves toward equilibrium and fan cost posts at the rule rate.

## Negative / guard path
Aerate beyond airflow cap; assert bounded effect and no caller-controlled cost. H-42-1 re-verified fixed.

## Findings raised in this stage
None (H-42-1 fixed).

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Historical stage analysis above is retained; no runtime probe was run.
