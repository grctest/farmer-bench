# Stage 2 — Tool exposure

**Status: exposed and reachable; schema is stale.**

`sell_spot` is a registered `OrderedToolDefinition` at `src/farmbench/tools/registry/markets-tool-sell-spot.ts:99-830` with `name:'sell_spot'` (`:103`), `domain:'markets'`, `action:'sell_spot'` and `phase:'E'` (`:104-106`). It is exported via `sellSpotToolEntries` (`:99`), spread into `marketsToolEntries` (`tools/registry/markets.ts:60,184`) and then into the global tool list (`tools/registry.ts:161`). The dispatcher reaches it by name through `invokeTool` (`runner/dispatcher.ts:832-915`). A fixed-seed run is therefore possible in principle; this audit did not obtain a live dispatcher result (see README method note).

**Finding (medium, source-verified):** the provider-facing fallback schema still advertises `priceCents` for `sell_spot` (tool entry `"sell_spot"` in `tools/input-schema-fallbacks` generated from `tools/input-schema-fallbacks.ts`; the rejected key is also listed by `REJECTED_PRICE_ARG_KEYS` at `:257-267`). An agent reading the published schema is invited to pass a field that the handler hard-rejects at `markets-tool-sell-spot.ts:187-199`. Fix: filter rejected price keys out of the generated `sell_spot` schema (the same filter already used for `REJECTED_PRICE_ARG_KEYS`), keeping only `lotId`, `crop`, `quantity`, `scheduleHaul`, `destination`, `deliveryDay` and the advice reference.

Live-caller chain: registry (`tools/registry.ts:161`) → `marketsToolEntries` (`markets.ts:60`) → `sellSpotToolEntries` (`markets-tool-sell-spot.ts:99`) → `invokeTool` (`dispatcher.ts:832`). Source-verified, not runtime-probed.
