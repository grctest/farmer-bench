# 05 — Task assignment, review and delegation

**Scope.** Neighbour/lot/quantity validation before mutation, owner authority,
rollback on refusal, alias normalisation and no route into a sale handler.

**Stage verdict: Partially functional** (source-verified; FB-M1).

## Trace

| Element | Exact source |
|---|---|
| Neighbour validation | `findNeighbour(state, neighbourId)` → `UNKNOWN_NEIGHBOUR`; kind gate in `donationPreconditions` → `INVALID_COUNTERPARTY` |
| Lot validation | `resolveDonationLot(state, productId, lotId)`; index resolved by `state.inventory.findIndex`; `lot.quantity < quantity` → `INSUFFICIENT_INVENTORY` |
| Quantity validation | `Number.isSafeInteger(quantity) && quantity > 0` → `VALIDATION_ERROR` |
| Authority | `donationPreconditions` reads `actingAs`/`operator`/`operatorId`; requires `ORG_OWNER_ID` (`'W-owner'`, `delegation.ts`) or `canSupervise(state, actingAs)` (employed foreman) → `NO_AUTHORITY` with `enablingTool: 'delegate_work_order'` |
| Rollback | Every refusal returns the original `state` reference (pre-mutation checks order: resolve → preconditions → disposal → capacity → safety → settlement guard → mutate) |
| Alias normalisation | `normalizeToolArgKeys` maps `neighbour_id→neighbourId`, `lot_id→lotId`, `amount_cents→amountCents`, `product_id→productId`; handler reads `neighbourId/neighbour_id/recipient` and `lotId/lot_id` — but reads only `product`, so `product_id` is lost (FB-M1) |
| Schema | `fallbackInputSchema` + `canonicalizeProviderSchema`; `REQUIRED_TOOL_ARGS.donate = [['neighbourId','neighbour_id','recipient']]`; validation via `validateToolArgs` (`runner/tool-validation.ts`) |
| No sale-handler routing | `trade_with_neighbour` allowlist `TRADE_COUNTERPARTY_KINDS` excludes `food_bank`; `sell_spot`/`settle_elevator`/`deliver_to_coop` operate on lots, not neighbour ids; `donate` is a distinct registry entry |

## Evidence matrix

| Claim | Class |
|---|---|
| Validation precedes any state mutation | source-verified |
| Rejected donation leaves inventory and standing unchanged | source-verified |
| Owner or foreman authority required | source-verified |
| `neighbour_id` alias normalises and is accepted | source-verified |
| `product_id` alias is schema-admitted but ignored by the handler | source-verified (FB-M1) |
| Food bank cannot be traded with through the sale tool | source-verified |
| Runtime dispatch validation | not re-probed |

## Findings

FB-M1 (product alias), FB-M4 (lot/product label mismatch), FB-L3 (test drift).
