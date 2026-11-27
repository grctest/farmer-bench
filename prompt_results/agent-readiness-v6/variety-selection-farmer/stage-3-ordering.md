# Stage 3: Ordering

## Verdict

**Partially functional.** Seed ordering enforces deposit, refuge, stock caps and supplier shock/strike; cancellation/refund and delivery-tick handling exist.

## Public surface and trace

- **Public tool / action:** order_input (M/A/E) with seed product/item, quantity/qty, variety/varietyId, refuge arguments
- **Exact schema / aliases:** variety aliases; quantity finite; supplier category caps INPUT_STOCK_CAPS; seedOrderDepositCents by category.
- **Registration & availability predicate:** inputsToolEntries (tools/registry/inputs.ts).
- **Handler:** placeInputOrder (input-market.ts), seedOrderRefugeCheck (:310), varietyOrderAvailability (catalog/varieties.ts:188).
- **Engine mutation:** pendingInputs seam; deposit debited; refund on cancel.
- **Scheduler / Night caller:** Delivery posted next morning via input delivery tick; strike/shock drawn at order time.
- **Persisted state & invariants:** inventory lots, pendingInputs, programsState applications.
- **Observation / alert:** Availability and refusal/short-fill reasons; enabling tool.
- **Ledger / NAV settlement:** postLedgerEntry for deposit/refund; cash on delivery.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple input tools (source-verified). |
| Reachable | Cash/domain (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Deposit/refuge/stock enforced (source-verified). |
| Observable | Short-fill and strike reasons (source-verified). |
| Settled | Ledger once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Supplier strike 0.15, price shock 0.2, stock caps | source-verified | input-market.ts:68, :74, :256, :650, :723 |
| Refuge check uses refugeComplianceMet 20% | source-verified | input-market.ts:310-321; specialty-contracts.ts:375, :378 |
| Variety order availability and seed SKU derivation | source-verified | catalog/varieties.ts:142, :188; tools/registry/inputs.ts:213, :231 |

## Notes

No additional stage-specific notes.
