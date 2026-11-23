# Stage 7 — Settlement

Settlement must post real cash or a receivable at the agreed price, consume the graded lot, and update buyer standing. All of that works: `settle_negotiated_sale` calls `sellSpotLot` with `settlementAccount: 'cash'`, which debits cash, credits `crop_sales`, consumes the lot and rewrites `finance.cashCents`, then `recordSaleReputation` raises the counterparty score. A `note: 'settled'` marker blocks double settlement. The only caveat is that the negotiated path always uses cash; it never creates a receivable even though the underlying helper supports one.

## What works

- `settle_negotiated_sale` is registered (`advanced-systems.ts:452,1733`) and guarded end to end: session exists, `subjectKind === 'output'`, accepted with a non-null agreed price, not already settled, valid lot with positive quantity, quantity ≤ lot quantity, and price inside the band (`advanced-systems.ts:458-527`). Failure codes are specific (`UNKNOWN_SESSION`, `VALIDATION_ERROR`, `PRECONDITION_FAILED`, `ALREADY_SETTLED`, `UNKNOWN_LOT`, `INVENTORY_SHORT`). [[lat.md/tool-catalog#Markets and logistics]]
- It pays at the agreed price through `sellSpotLot(..., 'cash')` (`advanced-systems.ts:529-540`). `sellSpotLot` asserts amounts, verifies the lot, computes `grossRevenueCents = paidQuantity × priceCentsPerUnit`, debits `cash`, credits `crop_sales`, reduces lot quantity and value, posts a balanced ledger entry and returns the new state (`src/farmbench/engine/markets.ts:376-501`). The graded lot is consumed by id, so grade/drying/inventory math cannot split across lots. [[lat.md/events-markets#Markets and prices]]
- Buyer standing is a real mutation: `recordSaleReputation(sale.state, session.counterpartyId, sale.revenueCents)` adds +2 for revenue ≥ 50,000 cents else +1 (`advanced-systems.ts:541-545`; `src/farmbench/engine/reputation.ts:154-161`). The session is marked `note: 'settled'`, and a second settle call returns `ALREADY_SETTLED` (`advanced-systems.ts:546-557`; `tests/unit/tools/wave-c-coop.test.ts:112-115`).
- The Wave C regression verifies the full posting: cash grows by `agreed × 10`, `finance.cashCents` matches the ledger cash balance, lot quantity drops 100 → 90, buyer score exceeds 50, and the ledger is balanced (`tests/unit/tools/wave-c-coop.test.ts:90-110`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- **No receivable path.** `sellSpotLot` supports `settlementAccount: 'receivables'` (`markets.ts:386,424-428,445`), but the negotiated tool hard-codes `'cash'` (`advanced-systems.ts:539`). A deferred-pay negotiated sale cannot land in receivables through this tool, so the persona cannot observe that branch.
- **No grade/premium channel at settlement.** The price is the agreed price directly (`advanced-systems.ts:534`); `qualityAdjustedPriceCents` / the extended grade table used by other sale paths (`src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`, [[lat.md/enterprise-economics#Chains and sale paths]]) is not applied. A graded premium therefore reaches cash only if it was already reflected in the market mark or the agreed price — not through a documented grade mapper.
- Reputation flows one way: settlement *raises* the buyer score, but that score never feeds back into a later negotiated quote (stage 1), so "buyer standing" is observable but does not change the agent's terms within this tech tree.

## How to fix

- Add an optional `settlementAccount: 'cash' | 'receivables'` argument to `settle_negotiated_sale` (`advanced-systems.ts:452-540`), default `cash`, pass it through to `sellSpotLot`, and add a fallback-schema entry so native callers can express it (`input-schema-fallbacks.json` / `TOOL_ARG_KEYS_BY_NAME`).
- If differentiated grades are in scope for negotiated sales, apply `qualityAdjustedPriceCents` as the engine mark (`advanced-systems.ts:512-515`) rather than raw `marketPrice`, and echo the settled value factor in result data.
- Wire `recordSaleReputation` into negotiation opening via `getReputationScore` (stage 1 fix) so improved standing produces observable future term changes.

## Evidence

Source-verified: `advanced-systems.ts:452-540,541-557,546-572,1733`; `markets.ts:376-502`; `reputation.ts:154-161`; `market-sale-paths.ts#qualityAdjustedPriceCents`; `tests/unit/tools/wave-c-coop.test.ts:56-116`. [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/events-markets#Markets and prices]]. Probe note: no runtime settlement was observed; the single fixed-seed probe ran the noop driver (folder README).
