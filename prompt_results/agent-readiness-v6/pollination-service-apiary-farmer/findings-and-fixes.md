# Findings and fixes — pollination-service apiary farmer

Re-derived from current source at HEAD `b170effb` (2026-11-28). The prior top finding (F100-01) **no longer reproduces** and is marked resolved; two prior findings still reproduce. Regression scenarios are **proposed, not executed**. All claims **source-verified** unless labelled.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F100-02 | Medium | 1,2 | `cancel_contract` is implemented (`registry-apiary-contracts.ts:263`, removes contract and frees `apiarySeams`) but is not in the `invokeApiaryTool` routing set (`apiary.ts:17-24` forwards only `offers`, `accept_contract`, `inspect_contracts`), so the public `manage_bees` tool cannot reach it; recovery and colony release are dead. | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool:17-24`; `registry-apiary-contracts.ts#manageApiaryContracts:263` | Add `cancel_contract` to the routing condition and to the `manage_bees` description; keep `POLLINATION_WINDOW_ELAPSED`/`NOT_FOUND` guards. | Accept then cancel before `startDay`; assert `apiaryContracts` shrinks and reserved ids leave `activePollinationContractColonyIds`. | Cancel after window elapsed / twice; assert `POLLINATION_WINDOW_ELAPSED` then `NOT_FOUND` with unchanged state. |
| F100-03 | Low | 1 | `apiaryToolEntries` description (`apiary.ts:44-46`) says only "list and accept seasonal pollination offers"; `inspect_contracts`, `cancel_contract`, `offerId` and `hiveCount` are not disclosed, so the contract sub-API is undiscoverable although the generated schema admits the keys. | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:41-53` | Extend the description with the four contract actions and required keys, or add a dedicated `manage_apiary_contracts` entry with one schema. | Provider schema shows `action` alternatives and `offerId`/`hiveCount`; a schema-driven call reaches `manageApiaryContracts`. | An unknown action still returns `VALIDATION_ERROR` with no state mutation. |

## Now-fixed / resolved since prior audit (source-verified)

| Prior ID | Current status | Evidence |
|---|---|---|
| **F100-01 revenue direction (prior High)** | **RESOLVED** | `bees.ts:1553-1557` branches on `direction === 'rent-out'`; revenue posts `debit cash / credit custom_work` at `:1613-1630`; `finance.cashCents` synced at `:1737-1743`. |
| No-delivery booking fee | **Resolved (wave 1)** | `settlementKind:'booking'`, `settlementNote`, calibrated band/midpoint at `bees.ts:1537-1599`. |
| Accept-contract deadline observability | **Resolved** | `settlementDueDay` at `registry-apiary-contracts.ts:472`. |
| Live colony briefing | **Resolved (HF-6)** | `fieldId` stamped on `apiarySeams` at `registry-apiary-contracts.ts:443-457`. |

## Checked non-findings

- `calibratedPollinationFeeCentsPerHive` (`src/farmbench/engine/calibrated-livestock.ts:342`) is state/catalog-derived; caller prices ignored.
- `assertApiaryContracts` bounds contracts and colony ids across ticks/year.
- `inspect_contracts` is routed and discloses status/settlement; only the cancel path and description are defective.
- `activePollinationContractColonyIds` reserves living colonies; delivery settlement consumes state-derived bloom/forage evidence (`contractBloomSpray` in `apiary-gates.ts`).
