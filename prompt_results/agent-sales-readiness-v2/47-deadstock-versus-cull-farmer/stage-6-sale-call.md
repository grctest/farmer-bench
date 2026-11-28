# Stage 6 — Sale call

The cull sale call ignores caller prices and uses the engine quote; the deadstock rejection code is now a registered domain code.

**Verified `[SV][RP]`.** `DEADSTOCK_REJECTION_CODE` (`registry-livestock.ts:149-153`) resolves to `DEADSTOCK_NOT_SALEABLE` because that literal is registered in `tools/tool-codes.ts:210,695` — the stale v2 fallback to `VALIDATION_ERROR` is resolved. `liveHeadSaleGateBlock` maps the gate code at `:2097-2117` with `domainCode:'DEADSTOCK_NOT_SALEABLE'` and an enabling tool. The sale handler ignores `priceCentsPerHead`/`priceCentsPerKg` via `ignoredPriceArgs` (`:2164-2174`, echoed at `:2403`).

**Runtime `[RP]`.** Seed-1 cull sale echoed `ignoredArgs` and settled at the engine price; a forged price was not used.
