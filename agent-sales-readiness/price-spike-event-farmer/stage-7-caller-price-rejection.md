# Stage 7 — Caller-price rejection

A price-spike agent is tempted to pass the observed bumped price into the sale tool. The engine correctly refuses caller-supplied prices and derives the quote from state, so the spike cannot be forged — but the published fallback schema advertises the very argument the handler rejects, which can waste a round on a `INVALID_SALE`.

## What works

- `sell_spot` explicitly rejects any caller `priceCents`: `if (input['priceCents'] !== undefined) return { code: 'INVALID_SALE', data: { field: 'priceCents', reason: 'spot price is engine-controlled' } }` (`src/farmbench/tools/registry/markets.ts:185-194`). The tool description likewise says "engine-controlled elevator spot quote" (`:164-165`).
- The actual price is `counterpartySalePriceCents(state, COUNTERPARTY.elevator, marketCrop)` (`:201-205`), which starts from `marketPrice(state.market, crop)` and applies a bounded reputation multiplier (`src/farmbench/engine/market-system.ts:820-833`, `src/farmbench/engine/reputation.ts:61-64`). No caller mark enters this price.
- The state-derived `settledLotPriceCents` path documents the same trust rule: "Neither input can be set by a sale caller, so no caller mark can mint money through this path" (`src/farmbench/engine/market-sale-paths.ts:101-107`), and it clamps lot settlement against the grade-adjusted market quote (`:152-180`). The sale tool feeds it only lot-derived fields (`src/farmbench/tools/registry/markets.ts:440-473`). [[lat.md/marketing-channels]]
- The same rejection pattern is applied across sale surfaces in prior remediation (e.g. negotiated, insurance, co-op), consistent with [[lat.md/agent-readiness]].

## What is broken or missing for an AI agent

- **F-04 — schema/handler contradiction.** `TOOL_ARG_KEYS_BY_NAME['sell_spot']` in `src/farmbench/tools/input-schema-fallbacks.json` lists `priceCents`; `COMMON_TOOL_ARG_KEYS` adds it again (`src/farmbench/tools/input-schema-fallbacks.ts:115,193`); `fallbackArgKeysFor` merges it (`:250-258`) and `registry.ts#fallbackInputSchema` publishes it as a closed allowed property (`src/farmbench/tools/registry.ts:233-247`). A schema-conformant agent can therefore legitimately send `priceCents` and be rejected by the handler. [[lat.md/tool-domains#Schema fallbacks]]
- The rejection data names the offending field and reason but not the allowed argument set, so a tool-call model has no in-band recovery hint beyond the prose description.
- `sell_spot` has no hand-written `inputSchema` in `marketsToolEntries` (a search of the tool definition finds none), so it relies entirely on the contradictory generated schema.

## How to fix

1. Remove `priceCents` from the `sell_spot` entry in `tools/input-schema-fallbacks.json` and add a hand-written closed `inputSchema` for `sell_spot` listing only `crop`, `lotId`, `quantity`/`qty` and delivery options.
2. Return `allowedArgs` / `enablingHint` in the `INVALID_SALE` data so the model can recover in one round.
3. Add a regression test asserting that (a) a caller `priceCents` is rejected and (b) the exported provider schema for `sell_spot` does not advertise it.

## Evidence

Source-verified: `tools/registry/markets.ts:160-210,440-473`; `engine/market-system.ts:820-833`; `engine/reputation.ts:61-64`; `engine/market-sale-paths.ts:101-107,152-180`; `tools/input-schema-fallbacks.json` (`tools.sell_spot`); `tools/input-schema-fallbacks.ts:115,193,250-258`; `tools/registry.ts:233-247`. Runtime probe unavailable (F-10).
