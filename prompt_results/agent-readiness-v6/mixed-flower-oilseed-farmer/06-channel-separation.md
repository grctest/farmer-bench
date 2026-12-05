# 95 Stage 6 — Channel separation

| Gate | Evidence |
|---|---|
| Channels | `florist_direct` (flowers, bunch, florist_a/b/c, morning) + `flower_cull` (cull only, afternoon) vs `oil_crush` (`sunflower` only, lb) (`markets.json:101-149`); MX-06 confirmed (`flower_cull`/`oil_crush` disjoint crop+unit). |
| sell_direct | Rejects crop not in channel `crop_ids` (`market-channels.ts:477-492`), unit mismatch on named lot (`:567-579`, `UNIT_MISMATCH`), buyer standing (`:427-438`), certification when required (`:495-516`). |
| Specialty | Flower lot outside `florist_recurring` → `SPECIALTY_PROGRAMME_REQUIRED`; wrong unit/crop → `UNIT_MISMATCH`; cull → `UNACCEPTED_GRADE` (`markets-specialty.ts:1112-1174`). Oilseed lb lot under florist programme fails unit check (bunch expected). |
| Spot/elevator | `bushelOnlyLotBlock` at spot/limit/futures/drying/insurance (`markets-tool-sell-spot.ts:135,145`; `markets.ts:349,936`; `quotes.ts:124,160`). |
| Pricing | `settledLotPriceCents` (`market-sale-paths.ts:396+`): lot value can only reduce payable, never exceed engine quote; caller prices ignored (also `markets-specialty.ts:1352-1365`). IP oilseed premium converts per-lb-equivalent (`:1373-1384`), never per-lb-as-bu. |
| Settlement | `identityPreservedSettlementCents`+`cleanoutComplete` (`specialty-contracts.ts`) consumed at `markets-specialty.ts:1400-1430`; cash posts once via shared sale path. |

**Stage verdict: Functional (source)** — each channel rejects the other enterprise's lot in source.
