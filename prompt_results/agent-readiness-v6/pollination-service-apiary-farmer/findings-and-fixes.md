# Findings and fixes — pollination-service apiary farmer

Severity-ranked, fully re-derived from current source on 2026-11-28. Regression scenarios are **proposed, not executed**. All claims are **source-verified**.

| ID | Sev | Stage | Grounded finding (current source) | Exact source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F100-01 | High | 4 | Every pollination settlement is booked `debit contractor_expense / credit cash` (`bees.ts:1591-1608`), so cash falls when the farm rents its own colonies out (`registry-apiary-contracts.ts:406-414` selects `state.apiary` colonies). No receivable/revenue credit is posted; `accountBalanceCents` treats `cash` as an asset, so the credit is a decrease. | `src/farmbench/engine/bees.ts#settleApiaryTick` (~1591), `src/farmbench/engine/ledger.ts#accountBalanceCents`; `src/farmbench/tools/livestock/registry-apiary-contracts.ts:406-414` | Branch on contract ownership: when contracted colonies belong to `state.apiary`, post `debit cash_receivable / credit custom_work_income` and sync `finance.cashCents` on collection; keep the expense posting only for hired-in colonies. Persist an ownership flag so the invariant can re-derive direction. | Accept a same-farm pollination contract, settle at bloom, assert a positive cash/receivable delta equal to `settlementCents`. | Settle a hired-in contract and assert the existing expense posting and negative cash delta remain; assert no double posting. |
| F100-02 | Medium | 1,2 | `cancel_contract` is implemented (`registry-apiary-contracts.ts:263`, removes contract and frees `apiarySeams`) but is not in the `invokeApiaryTool` routing set (`apiary.ts:20-24`), so the public `manage_bees` tool cannot reach it; recovery and colony release are dead. | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool:13-26`; `registry-apiary-contracts.ts#manageApiaryContracts:263` | Add `cancel_contract` to the routing condition and to the `manage_bees` description; keep `POLLINATION_WINDOW_ELAPSED`/`NOT_FOUND` guards. | Accept then cancel before `startDay`; assert `apiaryContracts` shrinks and reserved ids leave `activePollinationContractColonyIds`. | Cancel after window elapsed / twice; assert `POLLINATION_WINDOW_ELAPSED` then `NOT_FOUND` with unchanged state. |
| F100-03 | Low | 1 | `apiaryToolEntries` description (`apiary.ts:49-50`) says only "list and accept seasonal pollination offers"; `inspect_contracts`, `cancel_contract`, `offerId` and `hiveCount` are not disclosed, so the contract sub-API is undiscoverable although the generated schema admits the keys. | `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries:41-53` | Extend the description with the four contract actions and required keys, or add a dedicated `manage_apiary_contracts` entry with one schema. | Provider schema shows `action` alternatives and `offerId`/`hiveCount`; a schema-driven call reaches `manageApiaryContracts`. | An unknown action still returns `VALIDATION_ERROR` with no state mutation. |

## Now-fixed / resolved since prior audit (source-verified)

- **No-delivery booking-fee settlement:** `bees.ts:1555-1580` records `settlementKind:'booking'`, `settlementNote` and calibrated band/midpoint (wave-1 remediation per `lat.md/remediation-state.md`). This does not fix the revenue-direction defect F100-01.
- **Accept-contract deadline observability:** `registry-apiary-contracts.ts:468-472` now returns `settlementDueDay` (commit `d65e9624`).
- **Live colony briefing:** `registry-apiary-contracts.ts:443-457` stamps `fieldId` on `apiarySeams` at signing (HF-6 guard), so delivered contracts have recorded field delivery.

## Checked non-findings

- `calibratedPollinationFeeCentsPerHive` is state/catalog-derived; caller prices are ignored.
- `assertApiaryContracts` bounds contracts and colony ids across ticks/year.
- `inspect_contracts` is routed and discloses status/settlement; only the cancel path and description are defective.
