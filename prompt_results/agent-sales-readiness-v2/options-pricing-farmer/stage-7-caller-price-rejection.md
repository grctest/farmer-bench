# Stage 7 — Caller-price rejection — options-pricing farmer

**Status: WORKS at the handlers; one Low allowlist nit.**

## What works
- `open_option` derives `underlyingPriceCents` from `marketPrice` and echoes `IGNORED_SALE_PRICE_ARGS` matches in `ignoredArgs` (`advanced-systems.ts:704-722`). (**source-verified**)
- `settle_option` ignores caller `underlyingPriceCents` and `exercise`, deriving both from engine state, and reports them in `ignoredArgs` (`:883-897`). (**source-verified**)
- `IGNORED_SALE_PRICE_ARGS` includes `underlyingPriceCents`, `markCents`, `premiumCentsPerUnit` (`engine/markets.ts:118-130`). (**source-verified**)

## Broken / missing
- `PRICE_ARGS_USED_BY_TOOL` (`tools/input-schema-fallbacks.ts:270-281`) still lists `underlyingPriceCents` for `open_option` and `settle_option`, so the provider-facing schema advertises a value the handlers always discard. (**source-verified**)

## Fix
- Remove those two allowlist entries (or mark them compatibility-only with a clear description) and regenerate the JSON with a parity gate.

## Evidence
- `tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL` vs `tools/registry/advanced-systems.ts#settleOptionTool` ignoredArgs; `engine/markets.ts#IGNORED_SALE_PRICE_ARGS`.
