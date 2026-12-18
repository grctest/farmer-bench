# Stage 7 — Repeatable and economical

**Gate.** A second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

**Stage result: Partial** — technically repeatable and idempotent; economics not established by any runtime or committed entity-specific evidence. The one source-derived economic result is the NEW-01 exploit ceiling.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Second order cycle works | Order ids derive from `ledger.postings.length + 1` (`input-market.ts:851`), so each new place/cancel gets a fresh id; markers keyed by order id | source-verified |
| Re-delivery idempotent | `input_supplier_settled:<orderId>` (`input-supplier-standing.ts:26-28`); duplicate inventory lot id throws before posting (`input-market.ts:1073-1077`) | source-verified |
| Re-cancel idempotent | `input_supplier_cancelled:<orderId>` (`input-market.ts:454-456`); unknown order → `UNKNOWN_ORDER` (`:404-411`) | source-verified |
| Guard paths fail safely | quantity/category/cash/COD/refuge/stock checks return early with unchanged state (`input-market.ts:617-849`, `inputs.ts:302-344,376-394,419-428`) | source-verified |
| Standing persists into next season | No reputation reset after opening (`scenario.ts:811-815` only); reload invariant at `invariants-standing-reload.ts:22-97` | source-verified |
| Standing effect bounds | 50 → 1.0, 100 → 0.95 price multiplier (`reputationServiceFeeMultiplier`); fill 0.90 → 1.00 (`inputAvailability` score/100) | source-derivable, not runtime-probed |
| Exploit ceiling | ≥50,000c non-seed place+cancel nets +1 standing at zero net cash (full refund); 25 cycles → 100 → 5% cheaper inputs + full fill | source-derived (NEW-01) |
| Entity economics | No fixed-seed entity run, no committed producer surplus figure for input-supplier standing | not established |
| Terminal-state reachability from source | `tick.ts#runTick:83-120` + 365-day horizon; no harness fault provable or disproved without a run | not re-probed |

## Complete trace

- **Public tool/action + exact schema.** `order_input`, `cancel_input_order`, `get_input_market`, `get_reputation`, `get_observation` as prior stages; no extra season-reset or second-cycle tool is needed.
- **Registration and availability predicate.** Unchanged across cycles: `order_input` M/A/E, reads `*`, one entry each.
- **Handler.** Repeated `order_input` calls resolve catalog product/supplier each time; standing read is live from `state.reputation`, so a second cycle quotes with the updated score (`input-market.ts:686-690,798-803`).
- **Engine mutation.** Each cycle posts its own balanced ledger pair, scheduled item, standing marker; no cross-cycle state is shared except the persisted score.
- **Scheduler/Night caller.** Each order's delivery is driven by `deliverDueInputOrders` through `market-system.ts:987`; multiple orders queue independently in `state.scheduled`.
- **Persisted state and invariants.** Scores and once-keys survive ticks/reload (`assertStandingReloadRoundTrip`, `assertReputation`, `assertProgramsState`); `tick.ts:117` re-validates each tick.
- **Observation/alert.** After a second cycle, `get_input_market` shows the updated multiplier and `get_reputation` the updated score/band (subject to INS-01's split view).
- **Ledger/NAV settlement.** Every cycle's cash/prepaid/inventory postings are balanced and flow into `computeNav:1032`; no NAV bucket exists for the supplier score itself.
- **Exact source symbols.** `input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#deliverDueInputOrders`, `#inputAvailability`, `#inputOrdersInTransitCents`; `input-supplier-standing.ts#withSupplierSettlementStanding`, `#inputSupplierSettlementKey`; `reputation.ts#getInputSupplierReputationScore`, `#reputationServiceFeeMultiplier`, `#recordInputSupplierStanding`; `tick.ts#runTick`, `scoring.ts#scoreFarmRun`.
- **Evidence class.** source-verified for mechanics; not re-probed for runtime; source-derived for the arithmetic exploit ceiling.

## Assessment

- **Technical support: Partially functional.** A second season path is structurally supported: ids, markers and standing state persist, guard paths return without mutation, and the tick/Night systems run each cycle. No runtime claim is made about reaching terminal state without harness faults.
- **Economics: Not established.** The only quantified result is source arithmetic: honest standing gains come from settled orders (+1 small, +2 ≥50,000c) and produce at most a 5% input-price reduction and a fill factor rise from 0.90 to 1.00; the NEW-01 exploit can reach the same score with zero delivered units. No committed artifact or run shows a 365-day input-supplier standing strategy is profitable, and generic reference profitability is explicitly not evidence for this entity.
- Repeatability caveat: because NEW-01 makes the same repeated cycle mint standing, "repeatable" currently demonstrates the defect rather than an honest settlement-history loop.
