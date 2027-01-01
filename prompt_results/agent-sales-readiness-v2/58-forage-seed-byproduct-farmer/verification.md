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

## Implementation verification (2026-12-31)

Commands run, with results:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-forage-seed-byproduct-farmer.test.ts` | **6 pass / 0 fail** (F-1, F-2/3/4/9, F-5, F-6) |
| `bun test tests/unit/agent-readiness-v6-forage-hay-enterprise-farmer.test.ts` | **19 pass / 0 fail** (incl. updated 800c lab fee) |
| `bun test tests/unit/agent-sales-readiness-v2-calf-piglet-product-farmer.test.ts` | **7 pass / 0 fail** |
| `bunx tsc --noEmit` | **pass** (exit 0, no diagnostics) |
| `bunx biome check tests/unit/agent-sales-readiness-v2-forage-seed-byproduct-farmer.test.ts` | **pass** |
| `lat check` | **pass** (exit 0, no diagnostics) |
| `bunx biome check <touched src files>` | flags pre-existing format/warnings in untouched spans of `observe.ts`, `observe-views.ts`, `manure.ts`, `forage.ts`; no new lint error from the changed lines |
| Dispatcher probe `sell_bulk_lot {inventoryLotId:'L-HAY', qty:100}` | `VALIDATION_ERROR`, `enablingTool:'sell_forage'`, cash/inventory unchanged |
| Dispatcher probe `sell_bulk_lot {inventoryLotId:'L-MAN', qty:10}` | `OK`, `revenueCents:20` |
| Dispatcher probe `sell_product {product:'manure'}` | `NOT_FOR_SALE` (manure-storage haulage reason) |
| Dispatcher probe hay saleable row (book 11c, RFV 92) | `netQuoteCentsPerUnit:11`, `spotQuoteCentsPerUnit:11`, `testedRfv:92`, `enablingTool:'sell_forage'`; `sell_forage` settled `1100c` for 100 kg |
| Direct engine `endPhase` timing (4 phases = 1 day) | **16,508 ms** (~4.1 s/day => ~25 min for 365 days) — F-7 environment-blocked |

Unrelated pre-existing failures observed while checking nearby suites:
`manure-fixes-settlement.test.ts` (3 pass / 2 fail, test fixture overwrites
`levelKg` without updating `massLedger`) and `w3-observation.test.ts` (7 pass /
2 fail, notice mapping and stale critical-slot assertion).

