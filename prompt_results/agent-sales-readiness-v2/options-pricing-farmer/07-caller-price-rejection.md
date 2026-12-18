# Stage 7 — Caller-price rejection

Question: is a caller-supplied premium or mark rejected in favour of the engine-derived quote?

## What the docs say

- `lat.md/marketing-channels.md`: every path prices from engine state; caller values are echoed as `ignoredArgs` rather than silently dropped.
- `lat.md/enterprise-economics.md`: caller marks never enter `quoteOptionPremiumCents`.
- `lat.md/validity-evidence.md` (Engine exploit evidence): `engine_option_caller_mark` sends an absurd `underlyingPriceCents` of 1,000,000,000 and checks settlement pays no more than the engine's own market mark.

## What the code does

- `src/farmbench/engine/markets.ts#IGNORED_SALE_PRICE_ARGS` covers `priceCents`, `priceCentsPerUnit`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents`, `markValueCents`, `salePriceCents`, `valueCents` and variants.
- `open_option` (`advanced-systems.ts#openOptionTool`) computes the underlying from `marketPrice` only; `ignoredArgs` is `IGNORED_SALE_PRICE_ARGS` plus `floorPriceCentsPerUnit`, `volatilityPct` and `exercise`, filtered to supplied keys. It also echoes a requested `expiresYearIndex`/`expiresDay` when the engine capped it to the listed series.
- `settle_option` (`#settleOptionTool`) reads `underlyingPriceCents` only into `callerMark` to echo it, derives exercise from `optionInTheMoney`, and passes neither to `settleOptionPosition`. The exchange fee is on the engine mark.
- `src/farmbench/validity/engine-exploits.ts#engine_option_caller_mark` is the committed fixed-seed dispatcher probe: it opens a long call, settles with `underlyingPriceCents: 1_000_000_000, exercise: true`, and fails if `settlementCashDeltaCents > max(0, marketCents − 500) × 1000`. Because `collectEngineExploitEvidence` runs it on the `validity-engine-exploits` seed through `createRun`/`createSession`/`invokeTool`, it is a real rejection test, not an arithmetic one.
- Caller-chosen `strikeCentsPerUnit` is a legitimate contract term and is validated against the catalog min/max by `options.ts#validateStrike`; a caller-chosen expiry may only *shorten* the listed series (`openOptionPosition` caps with `Math.min(requestedOrdinal, seriesOrdinal)`).

## Assessment

- **Pass**: no caller premium, mark, underlying price, volatility, floor or exercise flag reaches the ledger. The only caller terms that survive are strike (validated) and a shortened expiry (bounded).
- **Note**: `get_option_contracts` accepts caller `strikeCentsPerUnit`/`daysRemaining` for its read-only *preview*; that is not a settlement authority and, per stage 1, is not even reachable through the provider schema.
- **Note**: `src/farmbench/tools/input-schema-fallbacks.ts#PRICE_ARGS_USED_BY_TOOL` lists `underlyingPriceCents` for `open_option`, described as a key the handler genuinely reads; the handler only echoes it. Keeping the key expressible is honest because it is returned in `ignoredArgs`, but the declaration's wording overstates it.
