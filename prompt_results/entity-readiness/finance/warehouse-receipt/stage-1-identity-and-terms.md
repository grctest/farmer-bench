# Stage 1 — Identity and terms (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified** throughout (persona: seed `1`, `standard`, standard opening scenario, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Public tool / action | `record_warehouse_receipt`, domain `finance`, action `record_warehouse_receipt`, phase `M/A/E`, `order: 21.93` — `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries` (1360–1405) |
| Exported schema | Generated closed fallback schema: canonical provider property `lot_id`; `lotId` mirrored at invoke by `normalizeToolArgKeys` (`registry-types.ts#TOOL_ARG_ALIASES` `lot_id→lotId`, 270–285, 354–378); validation via `validationSchemaFor('finance', true)` whose `VALIDATION_ARG_KEYS` includes both spellings (`tools/registry.ts#VALIDATION_ARG_KEYS` 638–653). No hand-written schema, no `required` group. |
| Registration / availability | `financeCreditToolEntries` → `TOOL_REGISTRY` (registry.ts 844–905); uniqueness asserted by `TOOL_BY_NAME` (908–917); `providerVisibleTools()` filters `isAgentAdmitted` (962–970); `availableToolsForState` selects `toolsForPhase(phase)` with no `available`/`prerequisite` gate on this tool (1054–1088). No duplicate or shadow entry. |
| Handler | `finance-credit.ts#record_warehouse_receipt` (1368–1402): `lotId = stringArg('lotId') \|\| stringArg('lot_id')`; blank → `VALIDATION_ERROR`; `state.inventory.find(id === lotId)` undefined → `UNKNOWN_LOT`; success returns `lotId`, `receiptKey = warehouseReceiptKey(lotId)`, `valueCents = lot.valueCents`, `alreadyFiled`, `enablingTool: 'pledge_collateral'`. |
| Engine mutation | `lender.ts#recordWarehouseReceipt` (178–198): blank check, lot existence check, idempotent via `hasWarehouseReceipt`, appends `warehouseReceiptKey(lotId)` to `programsState.applications`, preserves `funds`. `#WAREHOUSE_RECEIPT_PREFIX = 'warehouse_receipt:'`, `#warehouseReceiptKey`, `#hasWarehouseReceipt` (161–174). |
| Scheduler / Night caller | None required: filing is a synchronous mutation on `programsState.applications`. No work order, no Night system consumes the receipt writer; its value is read on demand by `eligibleCollateralFromState`. |
| Persisted state / invariants | `programsState.applications` (string marker); `state.invariants.ts#assertStateInvariants` → `assertProgramsState` bounds the applications seam at each phase boundary. |
| Observation / alert | `observe.ts#LenderObservation` (3720–3737) has `pledgedLots[].warehouseReceipt` and `receiptedGrainCents`, but `lenderObservation` returns `undefined` until a pledge/breach/default exists (3964–3970) — see WR-2026-03. `get_lender_status` does not echo the receipt flag. |
| Ledger / NAV settlement | No posting on filing. `computeNav#collectRawSums` prices `inventory[].valueCents` once (scoring.ts 771–779); the receipt marker adds no second asset (scoring.md LC-16). |
| Dispatcher | `invokeTool` → normalize → `validateToolArgs` → handler (`runner/dispatcher.ts#invokeToolCore` 1346–1381, `tool-validation.ts#validateToolArgs` 252–327); `normalizeToolArgKeys` mirrors snake ids before validation. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exactly one registry entry | Pass | One `record_warehouse_receipt` entry plus distinct aliases for other actions; `TOOL_BY_NAME` throws on duplicates. |
| Correct phase/domain, provider-visible | Pass | `finance` / `M/A/E`, `isAgentAdmitted`, `providerVisibleTools`, `exportToolSchemas` share admission authority. |
| Schema admits id + alias | Pass | `lot_id` provider property, `lotId` mirrored at invoke, both in `VALIDATION_ARG_KEYS`. |
| Real lot id required | Pass | `UNKNOWN_LOT` for an id absent from `state.inventory`; no caller-supplied receipt id is trusted. |
| Caller-declared value rejected | Pass | Value is read from `lot.valueCents`; `pledge_collateral` echoes `collateralValueCents`/`collateral_value_cents` in `ignoredArgs` (finance-credit.ts 800–807). |
| Grain-only scope | **Fail** | Both engine and tool check existence only — WR-2026-02 (High). A clean diesel/flower/forage lot can carry a "stored grain" receipt. |
| Idempotent filing | Pass | `#hasWarehouseReceipt` early return; `alreadyFiled: next === state`. |

## Fix / regression

See WR-2026-02 in `findings-and-fixes.md` for the exact grain-handling-class + storage check and the positive/negative regression pair.
