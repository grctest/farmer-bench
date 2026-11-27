# Stage 4: Application

## Verdict

**Partially functional.** Lime is ordered through inputs then applied through a priced, spreader-gated work order; inventory is debited once and soil mutated through applyLime.

## Public surface and trace

- **Public tool / action:** order_input lime; apply_lime (M/A/E) with field_id/fieldId, tonsPerAcre/rateTonsPerAcre/rate_t_ac/tons_per_acre, zoneId/zones, spreaderId, machine/operator
- **Exact schema / aliases:** Rate alias set; zone and spreader aliases; machine/operator binding or queue.
- **Registration & availability predicate:** inputsToolEntries; fieldWorkToolEntries; createLimeWorkOrder (registry-work-order-lime.ts).
- **Handler:** applyLimeWorkOrder (crop-operations.ts:377) via createLimeWorkOrder.
- **Engine mutation:** applyLime (soil.ts:672) changes ph; inventory debit; queue promotion.
- **Scheduler / Night caller:** maybeActivateCropWorkOrder + bindRunnableCropWorkOrder; applyCropWorkOrderCompletion (crop-completion.ts:2659).
- **Persisted state & invariants:** field.soil.ph, lime history, work-order status, inventory.
- **Observation / alert:** pH delta estimate (registry-work-order-lime.ts:185); work-order status.
- **Ledger / NAV settlement:** postLedgerEntry once at completion.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Distinct apply_lime from VRA (source-verified). |
| Reachable | Inventory/spreader/operator (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Soil pH persists (source-verified). |
| Observable | Delta estimate (source-verified). |
| Settled | Debit once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| applyLime changes soil ph | source-verified | soil.ts:672 |
| Lime work order consumes inventory once | source-verified | crop-operations.ts:436; crop-completion.ts:2659 |
| Spreader capability gate present | source-verified | registry-work-order-lime.ts |
| Class ceiling separate from pH sufficiency | source-verified | soil.ts:690 vs soil-grading.ts:79 |

## Notes

No additional stage-specific notes.
