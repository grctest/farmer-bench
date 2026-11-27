# Stage 5 — No regrading by caller

A forged `grade` or `premiumCents` on the sale tool must be rejected, with the engine deriving both from state. Grade is state-derived; the rejection is silent rather than named.

## What works

- `sell_spot` builds its quote in `spotQuoteForLot` (`markets.ts:598-660`) from the resolved lot id, `marketPrice`, `effectiveGradeForLot(lot)` and reputation; no caller price or grade reaches it. `sellSpotLot` (`markets.ts:663` onward) re-derives the grade at `:716`.
- `sell_direct` computes `directEffectiveGrade` from lot state (`market-channels.ts:510-516`) and passes it to `settledLotPriceCents` at `:769`; caller price aliases are collected into `FINISHED_GOOD_PRICE_ARGS` at `:546-548`.
- `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) includes `premiumCents`, `premiumCentsPerUnit`, `markCents` and `markValueCents`, and those keys are kept expressible-but-non-authoritative by `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`).
- `settledLotPriceCents` caps booked value by the graded quote (`market-sale-paths.ts:184-198`), so no caller book value can exceed an engine quote.

## What is broken or missing for an AI agent

- `grade` is **not** in `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) or `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:95-100`), so a caller `grade` alias is neither rejected nor reported.
- `sell_direct` omits `ignoredArgs` on the ordinary crop branch (`market-channels.ts:889`), so a forged `premiumCents` is silently dropped rather than named.
- The honey sale handler explicitly reports rejected caller grade args (`lat.md/agent-readiness-v2` honey audit, `registry-livestock-sales.ts#rejectedCallerGradeArgs`); the spot/direct crop paths do not have that parity.
- With no flower lot, the persona's specific `florist_c → florist_a` forgery probe cannot be executed at all.

## How to fix

1. Add `grade`, `gradeId`, `qualityGrade` and `premiumCents` to `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`).
2. Echo `ignoredArgs` on every sale result, including early rejections and ordinary direct sales (`market-channels.ts:889`).
3. Add a named `IGNORED_CALLER_GRADE` data field with the engine-derived grade for transparency.

## Evidence

- `src/farmbench/engine/markets.ts:105-117,598-663`; `tools/registry/markets.ts:95-100`; `tools/registry/market-channels.ts:510-516,546-548,769,889`; `engine/market-sale-paths.ts:184-198`; `tools/input-schema-fallbacks.ts:251-259`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_spot', { lotId: '<lot>', quantity: 10, grade: 'florist_a', premiumCents: 99999 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: engine quote and lot grade used at `markets.ts:632-649`, no `ignoredArgs` returned. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
