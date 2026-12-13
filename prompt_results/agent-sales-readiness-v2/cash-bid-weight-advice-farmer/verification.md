# Verification - cash-bid-weight-advice farmer

## Fixed evidence setup

- Seed: `42` (the prompt suggests `--seed 1`; `42` is used for batch consistency)
- Ruleset: `realism_v1`
- Opening scenario: canonical standard opening
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model provider or test suite was run.

## Verified (source-verified)

- `manage_markets` is a single public M/A/E tool entry with enable/calendar/bid/weight actions and a real dispatcher switch; unknown actions are rejected - `tools/registry/market-rhythm.ts:44-271`.
- `cashBidCents` is a seeded ±2% noisy read of the persisted close (or authoritative lot quote), with no settlement consumer - `engine/market-rhythm.ts:268-291`.
- `weightClassAdvice` is a genuine three-class threshold function per species with no price/eligibility channel - `engine/market-rhythm.ts:294-309`.
- The bid tool for a named lot returns the canonical quote, bid, spread and `sell_spot` enabling tool - `tools/registry/market-rhythm.ts:121-171`.
- `place_limit_order` records a scheduled intent and `settleLimitOrdersNight` executes it at Night at the authoritative spot quote - `market-system.ts:559,1685+`.
- Spot and elevator settlement reject caller prices and settle at the engine quote - `markets-tool-sell-spot.ts:249-260`; `markets.ts#sellSpotLot:1015-1038`.
- Open items: the bid has no execution path (F03-1), weight advice has no economic channel (F03-2), read routes lack an executability flag (F03-3), the bid/report draws omit the year (F03-4); F03-5 is a premise correction (the limit executor exists).

## Not verified

- Realized seed-42 proceeds from bid- or advice-driven decisions over 365 days.
- Whether an agent in a live session interprets the signals as intended.

## Queries used

- grep: `settleLimitOrdersNight`, `place_limit_order`, `cashBidCents`, `weightClassAdvice` across `src/farmbench`.
- Direct reads: `engine/market-rhythm.ts` (full), `tools/registry/market-rhythm.ts` (40-275), `market-system.ts` (1685-1830, 1735-1760), `markets-tool-sell-spot.ts` (sale path), `input-schema-fallbacks.ts` (price args).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior run's finding ids were read and every disposition re-derived from current source (all four confirmed, F03-5 confirmed as a premise correction, F03-4 scope corrected).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional**. Economic result: **Not verifiable** from source alone.
