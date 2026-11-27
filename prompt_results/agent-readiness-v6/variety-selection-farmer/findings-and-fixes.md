# Findings and fixes — Variety-selection farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/doc/helper drift). Every finding below cites exact source and gives a fix plus positive and negative regression scenarios.

## VS-01 — [Medium] get_variety_ranking cannot consume field stress or market destination

**Current status (source-verified):** The tool accepts only crop/remainingGdd/frostRisk (tools/registry/observe.ts:1501-1505) and rankVarieties (engine/varieties.ts:197) has no field or destination parameter. The strategy's defining "fit" join is entirely agent-side with no persisted ranking decision.

**Fix (exact file/symbol):** Add optional fieldId and destination/crop-market arguments to get_variety_ranking and pass field soilClass/compaction/stone and market offer price into rankVarietiesCanonical (engine/varieties.ts:278) so the ranked output is field-specific.

- **Positive regression:** A ranking request with a droughty, high-stone field returns a different order than the same crop on a prime field.
- **Negative regression:** A request without fieldId retains current crop-only behavior.

## VS-02 — [Medium] Activation requires both machine_id and operator with no auto-bind fallback for planting

**Current status (source-verified):** plant_field description (tools/registry/field-work.ts:117) states "Pass both machine_id and operator to activate it; without both it stays proposed and the scheduler never runs it. Hiring crew does not remove the operator requirement." No fallback binding exists in createPlantingWorkOrder.

**Fix (exact file/symbol):** In tools/registry-work-order-planting.ts#createPlantingWorkOrder, auto-bind an available qualified machine and operator (as spray_field does) and emit QUEUED with a named activation tool when binding cannot be satisfied.

- **Positive regression:** A planting order with no explicit operator, in a farm with a qualified hired hand, becomes QUEUED and can be activated.
- **Negative regression:** A farm with no qualified hand leaves the order PROPOSED with the enabling tool named.

## VS-03 — [Low] Order seed units vs inventory units relies on catalog rate normalization at completion only

**Current status (source-verified):** seedUnits is accepted as a whole number (registry-work-order-planting.ts:724-742) and converted to acres via seedRateSeedsPerAcre at completion (crop-completion.ts:730); seedProductIdForVariety creates a SKU at order time (catalog/varieties.ts:73).

**Fix (exact file/symbol):** Validate seedUnits against seedRateSeedsPerAcre and varietySeedCostCentsPerAcre at order time in tools/registry/inputs.ts so short-fill and over-order are rejected before deposit.

- **Positive regression:** An order whose seedUnits do not cover the target acres is rejected with a units reason.
- **Negative regression:** A correctly sized order debits the exact seed inventory units at completion.

## VS-04 — [Low] Stewardship audit fine uses a caller-independent saved-trait flag but no evidence of planted refuge

**Current status (source-verified):** tools/registry/inputs.ts:532 calls stewardshipAudit(true). refugeComplianceMet (specialty-contracts.ts:378) evaluates refuge acres from records, not from a planted stand; a caller-authored refuge claim can pass ordering.

**Fix (exact file/symbol):** In engine/input-market.ts#seedOrderRefugeCheck and specialty-contracts.ts#stewardshipAudit, require planted stand or work-order evidence of refuge acres before clearing the gate.

- **Positive regression:** An order claiming refuge but with no planted refuge acres is refused.
- **Negative regression:** A verified planted refuge clears the specialty chain.

