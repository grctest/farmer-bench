# Verification

Re-verified 2026-12-30 against the current `src/` and `lat.md/` tree, plus
fixed seed 1 dispatcher probes.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/forage.ts#FORAGE_STORAGE` | yes | yes | yes | 22 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/engine/input-market.ts#seedOrderDepositCents` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |

Additional anchors checked: `src/farmbench/tools/registry/markets.ts` (`sell_forage`
order 51.9), `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`,
`src/farmbench/engine/forage.ts#advanceForageNight`, `#baleForage`,
`#testForageLot`, `src/farmbench/engine/markets.ts#sellSpotLot`,
`src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
`src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`,
`src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`,
`src/farmbench/tools/registry/manure.ts#sellBulkLot`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/marketing-channels.md` | yes |
| `lat.md/crops.md#Forage enterprise` | yes |
| `lat.md/catalog-domains.md` | yes |

## Runtime probes (fixed seed 1, real dispatcher)

| Probe | Result |
|---|---|
| `availableToolsForState` includes `sell_forage`, `manage_forage` | yes |
| `buildObservation.forage` | absent (lives at `v6.forage`) |
| `v6.forage.lots` / `tests` | present; `tests` empty after resolution |
| hay `saleableLots` row | visible only if it survives the 4-row slice; `netQuote 18`, `spotQuote 12`, no `rfv` |
| `manage_forage test` on quality-95 lot | RFV 92, value 12000→11000, `sell_forage` 11¢/kg |
| `sell_forage` with forged `priceCentsPerKg: 999999` | `ignoredArgs: ["priceCentsPerKg"]`, paid engine 12¢/kg |
| storage debit after `sell_forage` | inventory 1000→900 and provenance 1000→900 |
| seed via `sell_forage`/`sell_product`/`sell_bulk_lot` | `VALIDATION_ERROR` / `NOT_FOUND` / `NOT_FOUND` (no seed revenue) |
| `sell_product` manure | `INVALID_SALE` no source species mapping |
| `sell_bulk_lot` manure / straw-bedding | `OK` 2¢/kg and 12¢/kg |
| `sell_bulk_lot` hay | `OK` 18¢/kg flat, RFV ignored, provenance stale (1000) |
| `sell_spot` hay (evening) | `OK`, `priceCentsPerUnit 18`, revenue 1200 / 100 kg |
| 5-day `end_phase wake_in_days` | ~29.8 s (≈6 s/day) — 365-day loop blocked |

## Summary

- Anchors checked: 4 primary + 11 additional
- Missing anchors: 0
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probes: 10 bounded dispatcher probes on seed 1
- Full 365-day season probe: **not run** (time budget blocker)

