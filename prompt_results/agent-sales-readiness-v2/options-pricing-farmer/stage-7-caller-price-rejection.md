# Stage 7 — Caller-price rejection

The engine price is authoritative for premium, mark and settlement: caller price aliases are centrally enumerated and either ignored-with-report or rejected outright. v1 F-08 is only partly closed because a caller-supplied boolean `exercise` is still honoured verbatim.

## What works

- `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-102`) lists `priceCents`, `price`, `priceCentsPerUnit`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`, `markCents` and `markValueCents`.
- `open_option` filters those aliases into `ignoredArgs` (`src/farmbench/tools/registry/advanced-systems.ts:612-615,740-743`) and derives the underlying from `marketPrice` (`:586-590`), reporting `priceSource: 'engine_close'`.
- `settle_option` reads `underlyingPriceCents` only to report it as ignored (`numberArg(..., NaN)` at `:778`; `ignoredArgs` at `:866-869`); settlement uses `marketPrice` (`:779-781`).
- `sell_spot` rejects any caller price alias with `INVALID_SALE / CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:98-100,132-143`), so the option and spot surfaces share one anti-mint vocabulary. [[lat.md/tool-domains#Result codes]]

## What is broken or missing for an AI agent

- **F-04:** `settle_option` honours `input['exercise']` when it is a boolean (`src/farmbench/tools/registry/advanced-systems.ts:781-782`) instead of always using `shouldExerciseOption` (`src/farmbench/engine/options.ts:347-355`). A caller can therefore force an early or adverse realization; the cash math stays bounded, so this is an authority/observability defect rather than a mint, but it defeats the "engine quote is authoritative" guardrail for exercise timing.
- Caller-supplied `strikeCentsPerUnit` is a legitimate economic choice validated against catalog bands (`options.ts:494-507`), but with no discovery tool (F-02) the agent cannot see the band it is choosing inside.

## How to fix

- Ignore `exercise` from callers (or restrict it to an explicitly documented override with a published band) and always derive exercise from `shouldExerciseOption` at the engine close; report any override attempt in `ignoredArgs`.
- Reject any caller `positionId` that already exists, as in stage 6.

## Evidence

Source-verified: `markets.ts:91-102`; `advanced-systems.ts:586-615,740-743,772-790,866-869`; `markets-tool-sell-spot.ts:98-100,132-143`; `options.ts:347-355,494-507`. Runtime probe unavailable (EIO), see folder README.
