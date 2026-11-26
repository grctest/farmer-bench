# Stage 5 — Task assignment, review and delegation of trades

This stage verifies that `trade_with_neighbour` validates neighbour id, goods and quantity and standing preconditions before mutation, that the handler (not the caller) sets price/terms, that rejection rolls back, that `ORG_OWNER_ID` governs commitment, and that equipment lend/borrow is a reviewed transfer with a return obligation.

## Evidence matrix

| Material claim | Public tool / action and schema | Registration / availability predicate | Handler and engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Neighbour id, product and quantity validated before mutation | `trade_with_neighbour` action, `neighbourId`, `product`, `quantity` | order 85, phase `M/A/E` | `findNeighbour`, catalog product lookup, `Number.isFinite(quantity) && quantity<=0` check, `INSUFFICIENT_INVENTORY`/`INSUFFICIENT_FUNDS` returns leave state untouched | none | standing/inventory unchanged on rejection | specific rejection codes | no ledger post on rejection | `tools/registry/community.ts#trade_with_neighbour:332` | source-verified |
| Standing precondition / hostile refusal | n/a | n/a | no standing gate; only `neighbourSaleBlock` food-safety gate | n/a | n/a | n/a | n/a | `engine/community.ts#neighbourSaleBlock:214` | source-verified (gap) |
| Handler determines price and terms | caller price args not read by this tool | n/a | `neighbourPriceCents(neighbour.standing, product.base_price.amount_cents, isBuy)` | n/a | n/a | returns unitPrice/total | balanced ledger | `tools/registry/community.ts#neighbourPriceCents:55` | source-verified |
| `ORG_OWNER_ID` governs who may commit the farm | no tool in `communityToolEntries` reads `ORG_OWNER_ID` | n/a | community handlers do not check an owner/delegation gate | n/a | n/a | n/a | n/a | search: no `ORG_OWNER_ID` reference in `registry/community.ts` | source-verified (gap) |
| Equipment lend/borrow is a reviewed transfer with return state | `share_equipment` `direction`/`mode`, `neighbourId`, `feeCents` (schema includes `feeCents`, `neighbourId`, `mode`) | order 86, phase `M/A/E` | checks `state.machinery.machines.length>0`, posts caller `feeCents`, adjusts standing +5; **no machine moved, no return record** | none | no loan state field written | returns direction/cash delta | balanced cash post but caller-controlled amount | `tools/registry/community.ts#share_equipment:483` | source-verified (gap) |

## Full trace

**Public tool/action and exact schema.** `trade_with_neighbour` generated schema (input-schema-fallbacks.json) exposes `action`, `neighbourId`, `product`, `productId`, `product_id`, `quantity`, `qty`. `share_equipment` exposes `feeCents`, `neighbourId`, `mode`, `action` (but not `direction`; `mode` is the alias the handler reads). The dispatcher validates with `validationInputSchema` (`runner/tool-validation.ts`) and normalizes aliases with `normalizeToolArgKeys` (`registry-types.ts#TOOL_ARG_ALIASES:206`).

**Registration/availability predicate.** Both single registrations, phase `M/A/E`, no `available`, no `prerequisite`, not in `LIVESTOCK_ONLY_TOOLS`. No capacity/inventory/cash/certification predicate gates the call; cash and inventory are checked inside the handler as rejections.

**Handler and engine mutation.** `trade_with_neighbour.invoke` resolves neighbour and product, checks quantity finite/positive, computes engine price, and only then posts cash/inventory and standing. Rejections return the *original* `state` object so no mutation leaks (dispatcher commits `result.state` at dispatcher.ts:1439). `share_equipment.invoke` checks an owned machine exists and a valid direction, then posts a caller-chosen `feeCents` through `applyCashLedger` and calls `adjustNeighbourStanding(..., +5, clock)`. It never identifies *which* machine, never removes/returns it, and records no condition or due date.

**Scheduler/Night caller.** None for either tool. Work-order machinery (scheduler/Night) is not involved; the "task assignment" for a trade is the tool call itself.

**Persisted state and invariants.** Standing deltas are bounded and persisted (`adjustNeighbourStanding`). `share_equipment` writes no loan state. The owned-machine precondition is a one-time `length` check, not a binding of a specific machine.

**Observation/alert.** Trade results disclose unit/total price and standing change; `get_community` reflects new standing. `share_equipment` results disclose `direction`, `feeCents`, `standingGain`, `cashDeltaCents` but no machine id, condition or return date.

**Ledger/NAV settlement.** `applyCashLedger` posts a balanced entry for all cash effects. For `trade_with_neighbour` the amount is engine-derived, so no caller price mint. For `share_equipment` the `feeCents` amount is caller-chosen on both lend and borrow: lending credits `custom_work` income and cash by that amount, which is an unearned cash mint (NF-01). `postLedgerEntry` enforces only debit=credit balance (`ledger.ts:155`), not economic reality.

**Owner/delegation boundary.** No community tool reads `ORG_OWNER_ID`; there is no review/delegation gate on committing the farm through these tools. This is a partial gap relative to the stage's "reviewed transfer" expectation.

## Stage verdict

**Partially functional.** Trade validation, engine-determined pricing and non-destructive rejection are present. The standing precondition/refusal is absent, `ORG_OWNER_ID` is not consulted, and equipment lend/borrow is a cash-fee-plus-standing operation with no real machine transfer or return obligation (NF-04) and a caller-controlled cash mint (NF-01). The fractional-quantity path (NF-02) also breaks the next-tick invariant.

Gates: Exposed pass; Reachable pass; Executed pass (with NF-02); Effective partial (price derived; machine transfer missing); Observable partial; Settled fail for lend fee (NF-01); Repeatability not probed.
