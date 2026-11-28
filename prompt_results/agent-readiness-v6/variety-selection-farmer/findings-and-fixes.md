# Findings and fixes — Variety-selection farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every finding cites exact source and gives a fix plus positive and negative regression scenarios. Status is re-derived from current source; `RESOLVED` items were recently fixed and are no longer open.

## VS-01 — [Medium] [OPEN] get_variety_ranking cannot consume field stress or market destination

**Current status (source-verified):** The tool accepts only crop/remainingGdd/frostRisk (tools/registry/observe.ts:1501-1505) and rankVarieties has no field or destination parameter (engine/varieties.ts:197). The strategy's defining fit join is entirely agent-side with no persisted ranking decision. source-verified.

**Fix (exact file/symbol):** Add optional fieldId and destination/crop-market arguments to get_variety_ranking and pass field soilClass/compaction/stone and market price into rankVarietiesCanonical (engine/varieties.ts:278) so output is field-specific.

- **Positive regression:** A ranking request for a droughty, high-stone field returns a different order than the same crop on a prime field.
- **Negative regression:** A request without fieldId retains current crop-only behavior.

## VS-02 — [Medium] [OPEN] Planting activation requires both machine_id and operator with no auto-bind fallback

**Current status (source-verified):** plant_field description requires both machine_id and operator to activate (tools/registry/field-work.ts:156); unlike spray_field there is no auto-bind fallback in createPlantingWorkOrder, so an unattended farm cannot run a planting order. source-verified.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder auto-bind an available qualified machine and operator as spray_field does, and emit QUEUED with a named activation tool when binding cannot be satisfied.

- **Positive regression:** A planting order with no explicit operator but a qualified hired hand becomes QUEUED and can be activated.
- **Negative regression:** A farm with no qualified hand leaves the order PROPOSED with the enabling tool named.

## VS-03 — [Low] [OPEN] Seed units vs inventory units normalized only at completion

**Current status (source-verified):** seedUnits is accepted as a whole number and converted to acres via seedRateSeedsPerAcre at completion (engine/crop-completion.ts:730); seedProductIdForVariety creates the SKU at order time (catalog/varieties.ts:73) with no order-time units check. source-verified.

**Fix (exact file/symbol):** Validate seedUnits against seedRateSeedsPerAcre and varietySeedCostCentsPerAcre at order time in tools/registry/inputs.ts so short-fill and over-order are rejected before deposit.

- **Positive regression:** An order whose seedUnits do not cover the target acres is rejected with a units reason.
- **Negative regression:** A correctly sized order debits the exact seed inventory units at completion.

## VS-04 — [Low] [OPEN] Stewardship audit clears refuge without planted-stand evidence

**Current status (source-verified):** stewardshipAudit(true) is caller-independent (tools/registry/inputs.ts:532) but refugeComplianceMet evaluates refuge acres from records (engine/specialty-contracts.ts:378), not from a planted stand; a caller-authored refuge claim can pass ordering. source-verified.

**Fix (exact file/symbol):** In engine/input-market.ts#seedOrderRefugeCheck and specialty-contracts.ts#stewardshipAudit require planted-stand or work-order evidence of refuge acres before clearing the gate.

- **Positive regression:** An order claiming refuge but with no planted refuge acres is refused.
- **Negative regression:** A verified planted refuge clears the specialty chain.

## Resolved since the prior v6 audit (source-verified)

These findings are recorded for continuity but are **not** open defects; each was verified fixed in current source and must not be carried forward.
