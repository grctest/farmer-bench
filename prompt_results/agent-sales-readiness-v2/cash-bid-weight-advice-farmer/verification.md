# Verification — cash-bid-weight-advice farmer

## Fixed evidence setup

- Seed: `42`
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- Runtime: **not re-probed**

## What was verified (source-verified)

- `market-rhythm.ts:141-164` `cashBidCents` (close ±2%, seeded, read-only).
- `market-rhythm.ts:167-182` `weightClassAdvice` thresholds.
- `market-rhythm.ts:35-38` `WEIGHT_CLASSES`.
- `market-rhythm.ts:46-283` `manage_markets` (enable/calendar/bid/weight), single registration at line 50.
- `markets.ts:339-397` `place_limit_order` (intent-only).
- `market-system.ts:443`, `1548-1717` `settleLimitOrdersNight` (live executor).
- `market-system.ts:1373-1537` Night fill gates.
- `markets-tool-sell-spot.ts:247-259`, `266-270`, `745-749` rejection + settlement.
- `input-schema-fallbacks.ts:364-375` `PRICE_ARGS_USED_BY_TOOL` (`place_limit_order: ['priceCents']`).
- `events-markets.md:53-57` bid/advice documented as advisory, not settlement authorities.

## What could not be verified

- Actual seed-42 bids and any resulting sale proceeds (no runtime probe).
- Whether a herd's persisted `avgWeightKg` exists in the standard opening (state not opened in a run).

## Queries used

- `rg "advanceMarketRhythmNight|enableMarketRhythm|cashBidCents|weightClassAdvice|marketRhythmAlerts" src`
- `rg "name: 'manage_markets'" src/farmbench/tools` → only `market-rhythm.ts:50`
- reads of `market-rhythm.ts`, `markets.ts`, `market-system.ts`, `markets-tool-sell-spot.ts`, `input-schema-fallbacks.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Enhancement pass

Re-verified against current source on the same fixed setup (seed 42, current ruleset, "standard diversified farm", 365 days). No runtime probe was run (not authorized; runtime not re-probed).

- **Re-verified:** `cashBidCents` still takes only `state.clock.day` and is consumed only by the `manage_markets` readout (`engine/market-rhythm.ts:141-164`; `tools/registry/market-rhythm.ts:117, 158-163`); `weightClassAdvice` thresholds and outputs unchanged (`market-rhythm.ts:35-38, 167-182`); `settleLimitOrdersNight` still runs in the Night pass (`market-system.ts:443, 1548`).
- **Corrected in place:** F03-4 now also covers `reportStepBps` (`market-rhythm.ts:60-68`), which repeats the same day-of-year shock every year and moves the actual market close via `advanceMarketRhythmNight` (`:83-113`).
- **Could not verify:** actual seed-42 bids and any resulting sale proceeds (no runtime probe); whether a herd's persisted `avgWeightKg` exists in the standard opening (no run).
- **Queries used:** `cashBidCents|weightClassAdvice` across `src/farmbench`; `settleLimitOrdersNight` in `market-system.ts`; direct reads of `engine/market-rhythm.ts`, `tools/registry/market-rhythm.ts`, `market-system.ts`, `lat.md/events-markets.md`.
- **Evidence classes:** source-verified for every disposition; runtime-probed none; historical none.
