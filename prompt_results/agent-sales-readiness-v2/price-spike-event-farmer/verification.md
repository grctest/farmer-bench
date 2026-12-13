# Verification - price-spike-event farmer

## Fixed evidence setup

- Seed: `42` (the prompt suggests `--seed 1`; `42` is used for batch consistency)
- Ruleset: `realism_v1`
- Opening scenario: canonical standard opening
- Horizon: 365 days / 1,460 ticks
- Runtime: **not re-probed** - no dispatcher probe, model provider or test suite was run.

## Verified (source-verified)

- `price_spike` is a catalog event with annual probability 0.2 and `duration_ticks: 4` - `events.json:31-39`.
- The event system is canonical and rolls on the isolated `events` stream; `arm_disaster_campaign {eventId}` stages any catalog event deterministically on a future day - `events.ts:361-382`, `tools/registry/events.ts:243-294`.
- The multiplier is `1 + min(EVENT_MAGNITUDE_CEILING - 1, eventMagnitude('price_spike','low') * severityMagnitude)` = 1.32x for the catalog row - `market-system.ts:484-499`; `events-breadth.ts:15-77`; `events.ts:438-456`.
- The overlay is applied after the evening step to `pricesCents` while `basePricesCents` stays unshocked, and is stored in state - `market-system.ts:500-520`.
- Sales quote the persisted market, so the bump reaches settlement; caller price arguments are rejected - `markets.ts#spotQuoteForLot`, `#sellSpotLot:1015-1038`, `markets-tool-sell-spot.ts:249-260`.
- Start/end notices are phase-independent and keyed by event id - `market-system.ts:391-430`.
- F04-1 is resolved (four-tick duration covers the evening sale window); F04-4 is resolved (phase-independent notices).
- Open items: overlay outlives the event and mismatches the reported state (F04-2), unreachable ceiling/ignored severity (F04-3), overlaid close in history (F04-5), inaccurate end notice (PS-04).

## Not verified

- Realized seed-42 spike proceeds over 365 days and whether a seeded spike actually occurs in a default run (source shows probability, not the draw).
- Live dispatcher behaviour of the armed-event path.

## Queries used

- grep: `price_spike` in `events.json`, `events.ts`; `EVENT_MAGNITUDE_CEILING|EVENT_MAGNITUDES`; `eventSeverityMagnitude`; `armCatalogEvent|armDisasterCampaign`; `priceSpikeLifecycleNotices`.
- Direct reads: `events-breadth.ts` (1-90), `events.json` (20-60), `market-system.ts` (340-560), `events.ts` (360-480, 600-710), `tools/registry/events.ts` (240-300), `markets-tool-sell-spot.ts` (sale path), `marketing-plan.ts` (120-155).

## Evidence-class summary

- source-verified: all material claims.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: the prior run's finding ids were read and every disposition re-derived from current source (F04-1/F04-4 resolved, F04-2/F04-3/F04-5 confirmed, PS-04 new).

## Environment limitations

None encountered: the workspace mount was readable throughout (no EIO).

## Verdict

Technical support: **Partially functional**. Economic result: **Not verifiable** from source alone.
