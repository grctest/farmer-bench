# Stage 1 — Identity and terms

**Verdict: Partially functional** — the receipt is a real state record keyed by lot id and its value is derived from state, but the id is not restricted to a stored-grain lot.

Scenario: seed `warehouse-receipt-audit-1`, ruleset `standard`, opening `buildStartingState(catalog)`, horizon 365 days. No runtime probe was run; all rows are `source-verified` unless marked.

## What must be true

The receipt must be identified by a real stored-grain lot id, its value must come from state in `grainWithReceiptsCents`, and a caller-declared value or invented receipt id must be rejected.

## End-to-end trace

| Trace element | Source reality | Evidence |
|---|---|---|
| Public tool / action | `record_warehouse_receipt` (`domain: finance`, `action: record_warehouse_receipt`, phase `M/A/E`), order 21.93 in `financeCreditToolEntries`. | `source-verified` |
| Exported schema | Provider schema exposes `lot_id` (accepts `lot_id`; dispatch alias expansion also accepts `lotId`) plus unrelated legacy keys; `additionalProperties: false`. No value field is exposed. | `source-verified` (read-only registry inspection) |
| Registration / availability | Registered once (no duplicate name; registry asserts uniqueness) and exposed through `providerVisibleTools`/`exportToolSchemas`. Available in morning/afternoon/evening, not night/reflection; no state predicate. | `source-verified` |
| Handler | `financeCreditToolEntries` → `record_warehouse_receipt`: reads `lotId`/`lot_id`; `UNKNOWN_LOT` if absent; calls `recordWarehouseReceipt`. | `src/farmbench/tools/registry/finance-credit.ts` |
| Engine mutation | `src/farmbench/engine/lender.ts#recordWarehouseReceipt` appends `warehouse_receipt:<lotId>` to `programsState.applications`; idempotent when already filed; throws on blank/unknown lot only. | `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `#warehouseReceiptKey`, `#hasWarehouseReceipt`, `#recordWarehouseReceipt` |
| Scheduler / Night | No work order or Night action: the receipt is a synchronous marker with no scheduled follow-up. | `source-verified` |
| Persisted state / invariants | Marker persists in `programsState.applications`; funds re-derived on read. `assertStateInvariants` → `assertProgramsState` verifies non-empty unique strings but does not validate that a receipt marker names an existing grain lot. | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` |
| Observation / alert | No receipt-specific alert. Receipted status is later exposed as `warehouseReceipt` per pledged lot in `buildObservation().lender` and `receiptedGrainCents`; before a pledge the lender slice is absent. | `src/farmbench/engine/observe.ts#lenderObservation` |
| Ledger / NAV | No ledger posting and no NAV asset: the marker changes eligibility only. `collectRawSums` still counts the lot once through `inventory`. | `src/farmbench/engine/scoring.ts#collectRawSums` |
| Value derivation | `eligibleCollateralFromState` values a receipted lot with `collateralOutletLotDecision(lot, state).valueCents` (lot `valueCents`, or 0 when refused/contaminated). `resolveCollateralValueCents` also requires a live receipt for a lot id. | `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `#resolveCollateralValueCents` |

## Evidence matrix

| Gate | Check | Result | Evidence |
|---|---|---|---|
| Exposed | One registry entry, finance domain, M/A/E phase, provider-visible, no placeholder | Pass | `source-verified` |
| Exposed | Schema admits the handler's `lotId`/`lot_id` | Pass at dispatch (alias expansion); provider schema shows only `lot_id` | `source-verified` |
| Reachable | Tool callable on an opening state with a stored lot | Partial — standard opening inventory has no grain lots, so the agent must harvest/store first; no state predicate blocks the tool | `source-verified` |
| Executed | Unknown lot id rejected | Pass (`UNKNOWN_LOT`) | `source-verified` |
| Executed | Duplicate receipt idempotent | Pass (`alreadyFiled`, state unchanged) | `source-verified` |
| Effective | Caller-declared value rejected | Pass — handler computes value from state; `valueCents` in data is `lot.valueCents` | `source-verified`; committed test `tests/collateral-receipt.test.ts` |
| Effective | Receipt restricted to stored **grain** lot | **Fail** — `recordWarehouseReceipt` only checks `state.inventory.find(id)`. Diesel, layer ration, straw bedding, spare parts and processed goods all pass. | `src/farmbench/engine/lender.ts#recordWarehouseReceipt` |
| Settled | Receipt marker survives a tick and phase change | Pass (plain string marker in state) | `source-verified` |
| Repeatable | Receipt can be re-filed after release/sale | Pass for same ids (idempotent); cycle limits are in stage 3 | `source-verified` |

## Defect (open)

- **WR-05 (High):** `recordWarehouseReceipt` / `record_warehouse_receipt` accept any inventory lot, not stored grain. The standard opening inventory contains no grain, so the first exploitable call is `record_warehouse_receipt` on diesel `L-001` (120,000 cents), which then enters `eligibleCollateralFromState().grainWithReceiptsCents` at 120,000 cents and raises the 60% borrowing base by 72,000 cents. See [findings-and-fixes.md](findings-and-fixes.md#wr-05).
