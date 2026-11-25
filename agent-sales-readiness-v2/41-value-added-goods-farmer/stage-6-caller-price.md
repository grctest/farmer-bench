# Stage 6 — Caller price

The persona must be unable to mint cash by supplying its own price. Both public routes collect caller price keys into `ignoredArgs` and settle from the engine register price.

## What works

- `FINISHED_GOOD_PRICE_ARGS` (`src/farmbench/tools/registry/markets.ts:62-70`) names `price`, `priceCents`, `price_cents`, `priceCentsPerKg`, `pricePerKg` and `unitPriceCents`.
- `sell_product` filters input keys through that set at `markets.ts:559-561` and reports them in `ignoredArgs` (`:571`); the sale itself uses `sold.priceCentsPerKg` from `finishedGoodPriceCentsPerKg` (`:91,550-555`).
- `sell_direct` does the same at `src/farmbench/tools/registry/market-channels.ts:389-391` and only echoes the list in its finished-good result (`:679`); settlement uses `finishedPrice` as the base (`:545-585`), not a caller mark.
- The description of both tools explicitly warns that caller-supplied prices are ignored (`markets.ts:533-534`, `market-channels.ts:250-251`). [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- The ignore list is name-based. A caller using an unlisted alias (for example `offeredPrice`) would not be reported as ignored, though it still would not affect settlement because the helper never reads it. The reporting is therefore best-effort, not exhaustive.
- `sell_direct` applies `settledLotPriceCents` on top of the register price (`market-sale-paths.ts:109-194`), so the final unit price can differ from the advertised `salePriceCentsPerKg`; an agent may misread `ignoredArgs` as "the published price was paid exactly".
- Caller price keys are accepted (no domain rejection) and merely reported; the brief's "reject" is implemented as "ignore and disclose", not `VALIDATION_ERROR`.

## How to fix

- Normalise aliases via `TOOL_ARG_ALIASES`/`normalizeToolArgKeys` before filtering so all price-like keys are reported.
- Return both `publishedPriceCentsPerKg` and `settledPriceCentsPerUnit` in the result data, with an explicit `priceSource` field.
- Optionally reject price keys with a domain `VALIDATION_ERROR` and `ignoredArgs` once aliases are complete, so the contract is fail-closed.

## Evidence

- `src/farmbench/tools/registry/markets.ts:62-70,544-573`; `src/farmbench/tools/registry/market-channels.ts:389-391,545-585,679`; `src/farmbench/engine/market-sale-paths.ts:109-194`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`. [[lat.md/tool-domains#Argument normalization]]
- Probe availability: `--seed 1` blocked by EIO; caller-price rejection is source-verified only in this audit (v1 observed it under a different mount state).
