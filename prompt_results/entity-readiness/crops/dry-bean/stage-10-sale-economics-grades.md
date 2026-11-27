# Stage 10 — Sale economics by quality grade

Every implemented outlet pays the same settled, caller-independent grade price; the advertised 0.8 no-buyer fallback does not apply to dry beans and the co-op channel does not list them.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Spot 35¢/lb; channels `spot_elevator`, `direct_csa`, `food_hub` include dry bean | committed-artifact | PASS | `dry_bean.json:64-68`; `markets.json:5-30,54-75,77-100` |
| `GRADE_DISCOUNTS`, `settledLotPriceCents`, `buildSettlementTicket` apply to every outlet | source-verified | PASS | `market-sale-paths.ts:22-37,108-182`; `elevator.ts#buildSettlementTicket`; `sell-spot:397-432`; `market-channels.ts:665-674`; `logistics.ts:1201-1235`; `markets-specialty.ts:1041-1073` |
| Caller price ignored; freight/shrink/moisture dockage charged | source-verified | PASS | `markets-specialty.ts:1030,1074-1084`; `sell-spot:130` `ignoredPriceArgs`; `logistics.ts:561-580`; `elevator.ts` |
| Lower grade / wetter lot earns less cash | source-verified | PASS | `market-sale-paths.ts#qualityAdjustedPriceCents#settledLotPriceCents`; `GRADE_DISCOUNTS` |
| Co-op contract channel for dry bean | committed-artifact | **FAIL (DB-12)** | `markets.json:32-40` crop_ids exclude `dry_bean` |
| `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR=0.8` for no signed buyer | source-verified | **FAIL (DB-07)** | `timing-curves.ts:797-822` (potato/sugar_beet/pumpkin only); `crop-completion.ts:953-955` |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (markets) and `sell_direct` (market-channels), `settle_elevator`/`haul_load` (logistics), `settle_specialty_contract` (specialty) accept `crop`, `lotId`/`lot_id`, `quantity`, `destination`/`channel`, freight and inspection flags; caller `priceCentsPerUnit`/`priceCentsPerBu` are admitted but echoed in `ignoredArgs` (`markets-tool-sell-spot.ts:130`; `markets-specialty.ts:1030-1084`; `logistics.ts:1435-1438`).
- **Registration/availability predicate.** Single registrations; `sell_direct` checks channel type, crop acceptance, buyer standing, lien release, certification and capacity (`market-channels.ts:277-390`); no livestock gate for crop tools.
- **Handler.** All outlets resolve a lot by id, compute `settledLotPriceCents({grade: lot.grade, marketPriceCentsPerUnit: engine price, ...})`, then call `sellSpotLot` which decrements that same lot and posts cash/receivables (`sell-spot:474-497`; `market-channels.ts:665-699`; `logistics.ts:1201-1306`; `markets-specialty.ts:1041-1264`). Mycotoxin suspicion forces `grade: 'sample'` at `sell_spot` (`sell-spot:381-432`).
- **Engine mutation.** `state.inventory` lot decremented, `ledger` cash/crop_sales posted, buyer standing and direct-sales counters updated (`market-channels.ts:700-756`).
- **Scheduler/Night caller.** `settleDueForwardContracts`, `applyDeliveryWindowMisses`, Night severe-moisture gate run in `market-system.ts:253-260,1061-1067`; settlement on demand for direct/spot sales.
- **Persisted state + invariants.** Receivables and cash balances, buyer standing and lot quantities survive ticks; `assertLedgerBalanced` and `assertStateInvariants` validate postings and quantities (`ledger.ts`; `invariants.ts:89,975`).
- **Observation/alert.** `get_market_standing`, `get_elevator_matrix` and `get_profit_levers` expose destinations and enabling tools; complaint/standing notices are published.
- **Ledger/NAV settlement.** `postLedgerEntry` posts cash/crop_sales/receivables (`ledger.ts:132`); NAV reads inventory and receivables (`scoring.ts:452-454,488`).
- **Exact source symbols.** `engine/market-sale-paths.ts#GRADE_DISCOUNTS#gradeDiscountFromPriceCents#qualityAdjustedPriceCents#settledLotPriceCents`, `engine/elevator.ts#buildSettlementTicket#elevatorSettlementCents#elevatorMoistureDisposition`, `engine/market-system.ts#applySaleGates`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/market-channels.ts#sellDirect`, `tools/registry/logistics.ts#settle_elevator`.
- **Evidence class.** Pricing wiring: source-verified. Channel membership and base price: committed-artifact. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective/Settled/Repeatable PASS for implemented outlets; Observable PASS; fallback gap DB-07 and channel gap DB-12 are advertised-capability defects.

## Stage verdict

**Partially functional.** Settled truth reaches cash across all live outlets with no caller price mint; the dry-bean no-buyer fallback and co-op channel are not implemented.
