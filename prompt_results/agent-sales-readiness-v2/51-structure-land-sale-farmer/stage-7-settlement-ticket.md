# Stage 7 — Settlement ticket

Both sale handlers now post balanced ledger entries from engine-derived prices rather than caller assertions. `sell_land` ignores caller price/basis with an explicit `callerPricing` status; `sell_structure` collects ignored price keys and settles through the same auction-settlement helper used by machinery. One low-severity seam remains: a non-schema `transportCents` argument reduces structure proceeds.

## What works

- `sell_land` posts `cash` debit = `parcelSaleNetCashCents`, `professional_fees` debit = closing costs, `land` credit = book basis and conditional `other_income` credit = helper gain, then recomputes `finance.cashCents` from the ledger (`src/farmbench/tools/registry/leases.ts:461-499`). Caller-supplied `salePriceCents`/`costBasisCents` are reported as `ignoredArgs` with `callerPricing.status` (`:374-382,519-523`).
- `sell_structure` posts `cash`/`structures`/`other_income` or `losses` entries, recomputes cash, and removes the asset (`src/farmbench/tools/registry/structures.ts:117-176`). Price-like args are ignored and echoed (`:9-19,102-104,189`). [[lat.md/events-markets#Markets and prices]]
- `auctionSettlement` (`src/farmbench/engine/machinery.ts`) applies the engine 3% commission and flat transport, so the structure quote is not a raw caller number.
- Ledger balancing is asserted by the scenario harness (`assertLedgerBalanced` at `src/farmbench/runner/scripted.ts:1259-1264`) and the committed `structure_land_sale` scenario records `ledgerBalanced: true`.

## What is broken or missing for an AI agent

- **F-07:** `numberArg(input, 'transportCents', 0)` feeds `auctionSettlement` (`structures.ts:106-109`) and lowers `netCents`, but `transportCents` is absent from the generated `sell_structure` schema (`src/farmbench/tools/input-schema-fallbacks.json` + `COMMON_TOOL_ARG_KEYS`). A direct dispatcher caller can silently reduce its own proceeds; this is not a strict one-source settlement.
- There is no shared settlement-ticket object or quote id echoed in either sale result; the agent reconstructs price provenance from `priceSource: 'engine_quote'` (land) and the `ignoredArgs` array (structure).
- Neither sale tool updates buyer/neighbour standing, so successful realization has no reputation effect for this persona.

## How to fix

1. Remove `transportCents` from the handler or add it to `IGNORED_STRUCTURE_PRICE_ARGS` and echo it; if legitimate, publish it in the schema.
2. Emit a common settlement ticket (`quoteCents`, `source`, `fees`, `netCents`, `ledgerPostingId`) from both sale tools.
3. Decide whether land/structure sales should move standing; if so, call `adjustReputation` on the relevant counterparty.

## Evidence

`src/farmbench/tools/registry/leases.ts:374-382,461-526`; `src/farmbench/tools/registry/structures.ts:9-19,102-190`; `src/farmbench/engine/machinery.ts#auctionSettlement`; `src/farmbench/runner/scripted.ts:1251-1264`; `src/farmbench/tools/input-schema-fallbacks.json` (`tools.sell_structure`). [[lat.md/tool-domains#Schema fallbacks]] Probe unavailable (EIO), see F-10.
