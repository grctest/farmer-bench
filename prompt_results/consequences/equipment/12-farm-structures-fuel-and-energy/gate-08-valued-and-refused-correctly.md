# Gate 8 — Valued and refused correctly

**Verdict: Partial (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `sell_structure`, diesel sale/burn/collateral/hire/feed/insurance, stored-product sale |
| Handler | `sell_structure` (`structures.ts:137`), `fuelLotOutletGate` (`fuel-pricing.ts:166`), `failedStorageSpoilageFactor` (`infrastructure-assets.ts:1172`) |
| Engine mutation | structure removed; diesel lot refused if contaminated; lot quality drives price |
| Scheduler / Night caller | n/a |
| Persisted state | structures list; lot quality |
| Observation | `ignoredArgs`; gate `code`/`detail` |
| Recovery action | `get_inventory` disposal |
| Buyer / disposal gate | `fuelLotExitGate` across `FUEL_LOT_EXIT_OUTLETS`; collateral value 0 for contaminated (`:127`) |
| Ledger / NAV | proceeds net of 3% commission + transport (`auctionSettlement`, `structures.ts:196`); diesel disposal cost only |
| Exact source symbol | `fuelLotOutletGate`, `structuresToolEntries` |
| Evidence class | source-verified |

Diesel is refused at every outlet and caller grade/price/buyer labels are ignored and echoed (`ignoredLotOutletArgs`). Structure sale ignores caller prices. Gap: a damaged protected structure still grants full yield/frost benefit before sale (F12-1), so its economic service is not valued from the same condition truth.
