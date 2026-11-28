# Stage 6 — Channel separation — mixed flower + oilseed farmer

Verdict: **Partially functional**. Evidence: **source-verified** / **committed-artifact**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | flower channel | `tools/registry/market-channels.ts#marketChannelsToolEntries`, `florist_direct` | crop scope `cut_flowers`/`sunflower_flowers`, `bunch` unit | committed-artifact |
| Exposed | oilseed channels | `tools/registry/markets-specialty.ts#specialtyMarketToolEntries`, `oil_crush`, `engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete` | lb oilseed sale and IP gates | source-verified |
| Reachable | standing gate | `market-channels.ts:359` `buyerStandingBlock`, `engine/buyer-standing.ts#buyerStandingBlock` | blacklisted buyer blocked — **now fixed (AUD-03)** | source-verified |
| Effective | caller-price rejection | `engine/market-sale-paths.ts#settledLotPriceCents` | state-derived prices | source-verified |
| Effective | cross-enterprise rejection | `engine/markets.ts#sellSpotLot`, `engine/direct-channels.ts#isCullChannel` | bushel-only paths reject bunches; oil_crush rejects non-`sunflower` | source-verified |

## Trace

- **Exposed / reachable:** each channel enforces crop scope and unit; caller price ignored.
- **Executed / effective:** a bunch cannot enter `oil_crush` by alias; a sunflower oilseed lot cannot enter `florist_direct`.
- **Settled:** single cash post per outlet.
- **Repeatable:** no runtime replay.

## Gaps / now-fixed

- **Now-fixed AUD-03:** standing block live in `sell_direct`.
- MX-06 (High): no `flower_cull` outlet; cull bunches unsellable.

## Verdict rationale

Cross-enterprise channel gates are sound; the cull tail and unprobed runtime keep this partial.
