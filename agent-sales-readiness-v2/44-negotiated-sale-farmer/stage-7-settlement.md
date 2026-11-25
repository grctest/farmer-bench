# Stage 7 — Settlement

`settle_negotiated_sale` must post real cash or a receivable at the agreed price. It posts balanced cash, consumes the lot and raises buyer reputation, with a settled marker blocking double settlement.

## What works

- Registration: `src/farmbench/tools/registry/advanced-systems.ts:440-448` (`name:'settle_negotiated_sale'`, phase `*`), assembled into `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:184`.
- Preconditions: unknown session (`:453-456`), non-output subject (`:457-466`), no accepted offer (`:467-475`), `note === 'settled'` (`:476-482`), missing/empty lot (`:483-487`), quantity beyond lot (`:488-502`) and band guard (`:503-518`) all return unchanged state with a code.
- Real settlement: `sellSpotLot` (`:520-531`) consumes the lot and posts a balanced `cash`/`crop_sales` entry; `recordSaleReputation` (`:532-536`) raises standing; the session is marked `note:'settled'` (`:537-548`); result includes revenue, price, ignored caller price and counterparty (`:550-562`). [[lat.md/finance#Ledger]] [[lat.md/community-welfare#Counterparty reputation]]

## What is broken or missing for an AI agent

- Settlement hard-codes `'cash'` (`:530`) although `sellSpotLot` supports `'receivables'`; a deferred-pay negotiated sale is not expressible.
- `settle_negotiated_sale` has no explicit entry in `src/farmbench/tools/input-schema-fallbacks.json`; reachability survives only via `COMMON_TOOL_ARG_KEYS` (`sessionId`, `lotId`, `quantity`, `priceCents`) merged by `fallbackArgKeysFor`. [[lat.md/tool-domains#Schema fallbacks]]
- `qualityAdjustedPriceCents`/`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts`) are bypassed, so grade/IP premiums on the negotiated lot do not reach cash through this path.

## How to fix

- Add an explicit `settle_negotiated_sale` fallback-schema entry and an optional `settlementAccount` argument passed to `sellSpotLot`.
- Use the engine settled-value/grade helper as the engine mark when grades apply, and echo grade and reputations in the result.

## Evidence

- `src/farmbench/tools/registry/advanced-systems.ts:440-565`; `src/farmbench/tools/registry.ts:184`; `src/farmbench/tools/input-schema-fallbacks.json` (no `settle_negotiated_sale` key); `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`. [[lat.md/tool-domains#Schema fallbacks]]
- Probe availability: `--seed 1` blocked by EIO; settlement is source-verified and covered by `tests/unit/tools/wave-c-coop.test.ts:56-116`.
