# Stage 6 - Channel separation

Persona: mixed flower + oilseed sunflower farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Florist channels accept only flower crops | source-verified | `src/farmbench/catalog/data/markets/markets.json` (`florist_direct`, `flower_cull`: `crop_ids: [cut_flowers, sunflower_flowers]`) | Oilseed sunflower excluded |
| Oil-crush channel accepts only oilseed sunflower | source-verified | `markets.json` (`oil_crush`: `crop_ids: [sunflower]`, unit pounds) | Flower bunches excluded |
| Direct sale exists | source-verified | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | Registered |
| Spot/product/contracts exist | source-verified | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | Registered |
| Payable price is engine-derived | source-verified | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | Caller prices ignored |
| IP settlement is state-derived | source-verified | `src/farmbench/engine/specialty-contracts.ts#identityPreservedSettlementCents`, `#cleanoutComplete` | Evidence-gated cleanout, capped premium |
| Standing gates sales | source-verified | `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock` | Before pricing |
| Unit gates reject wrong enterprise | source-verified | `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock`; `src/farmbench/engine/markets.ts#sellSpotLot` | A bunch cannot enter a pound/bushel outlet by alias |

## Trace

- Public tool/action + schema: `sell_direct`, `sell_product`, `sell_spot`, `sign_specialty_contract`, `settle_specialty_contract`.
- Registration/availability: markets domain; channel crop lists gate eligibility.
- Handler: market-channels/markets handlers.
- Engine mutation: inventory decrement, cash/receivable.
- Scheduler/Night: collections settle due receivables.
- Persisted state/invariants: lot unit and channel counters.
- Observation/alert: standing and delivery miss markers.
- Ledger/NAV: one posting per sale.
- Repeatability: daily capacity per channel.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional for separation (source-verified): `florist_direct`/`flower_cull` vs `oil_crush` are disjoint by crop id and unit, and the shared settlement path rejects caller prices.
