# Stage 10 — Sale economics by quality grade

**Verdict: Partially functional.** `settledLotPriceCents`/`GRADE_DISCOUNTS` and the malting premium reach cash through several outlets, caller prices are ignored and freight/shrink/dockage are charged. Outlets do not agree on severe-moisture/mycotoxin gates (B-03), DON cannot reject the premium (B-02), and `CONTRACT_FALLBACK_FACTOR = 0.8` never applies to barley (B-04). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Feed reference 450¢/bu, malting +150¢/bu | `barley.json:64-68`; `MALTING_PREMIUM_CENTS_PER_BU = 150` `market-sale-paths.ts:185` | source-verified | Exposed/Effective |
| `GRADE_DISCOUNTS` malting 0 / feed 0.12 | `market-sale-paths.ts:22-37` | source-verified | Effective |
| `settledLotPriceCents` every outlet | callers: `markets.ts:623`, `markets-tool-sell-spot.ts:397`, `logistics.ts:1201`, `market-channels.ts:665`, `markets-specialty.ts:1041`, `lease-engine.ts:130`, `animal-enterprises.ts:768` | source-verified | Executed/Effective |
| `buildSettlementTicket` | `elevator.ts:755-798`; live `logistics.ts:561` and `elevator.ts:1036` | source-verified | Executed |
| Caller price ignored | caller marks pushed to `ignoredArgs` `markets-specialty.ts:1074-1076,1213-1226`, `logistics.ts:1438`, sell-spot/price ceiling `markets.ts:697-705` | source-verified | Effective |
| Freight/shrink/moisture dockage charged | `elevator.ts:490,755-798`; `markets-tool-sell-spot.ts:363-376,440-460` | source-verified | Effective |
| Feed/wet lot earns less than malting | grade discounts + lot-value floor (`market-sale-paths.ts:153-181`); malting premium sites `markets-specialty.ts:1231`, `logistics.ts:1263` | source-verified | Effective |
| `contractSettlementMode`/0.8 fallback | `timing-curves.ts:797-822`; barley **not** gated → `contractFactor = 1` `crop-completion.ts:952-955` | source-verified | Gap (B-04) |
| DON cannot be paid malting | absent (B-02) | source-verified | Gap |
| Outlet gate parity | sell_spot/elevator gate moisture+mycotoxin; market-channels does not | source-verified | Gap (B-03) |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`markets-tool-sell-spot.ts:82`, `markets` domain, accepts `crop`, `lotId`, `quantity`, optional `priceCentsPerUnit` ignored, `scheduleHaul`, `destination`), `settle_elevator` (`logistics.ts:936`), `sell_via_channel` (`market-channels.ts`), `settle_specialty_contract` (`markets-specialty.ts:762`, accepts `programmeId/contractKind`, `lotId`, ignored caller `feedPriceCentsPerBu`/`maltingPriceCentsPerBu`/`discountCents`), `sell_bulk_lot`. Dry-run wrapping applies to markets (`DRY_RUN_DOMAINS`).
- **Registration/availability predicate.** All are `markets` or `logistics` domain with `phase` windows; no barley/certification prerequisite excludes a normal barley farm; single registrations.
- **Handler.** `sell_spot.invoke` resolves the explicit graded lot, applies severe-moisture rejection, shrink/drying, mycotoxin downgrade, certification premium and `settledLotPriceCents`, then `sellSpotLot`; `settle_elevator.invoke` computes scale ticket, moisture spread, inspection reveal, mycotoxin/sample grade and malting premium; `settle_specialty_contract.invoke` validates spec via `maltingContractClaimStatus` and pays `maltingBarleySettlementCents`.
- **Engine mutation.** `sellSpotLot` consumes inventory quantity, updates cash/receivables and posts balanced ledger entries (`markets.ts:687-718`); `consumeInventoryQuantity` at specialty/logistics sites; buyer standing and delivery-miss penalties persisted.
- **Scheduler/Night caller.** `createMarketSystem` settles due forward contracts/delivery misses at Night (`market-system.ts:253-260`); night shrink reprices stored lots before sale.
- **Persisted state + invariants.** Sale quantity is safe integer (`assertSaleAmounts`, `markets.ts:674`); `settlementAccount` cash/receivables; `assertLedgerBalanced` and `assertStateInvariants` guard every check; no double sale (lot quantity consumed).
- **Observation/alert.** `get_market_prices`, `get_specialty_terms` (spec band + premium), `gradeDiscounts` in quotes, `get_inventory` grade, rejection codes with `enablingTool` (`manage_storage`/`dry_batch`), `ignoredArgs` echo for caller marks.
- **Ledger/NAV settlement.** Cash and receivables post through `postLedgerEntry`; `buildSettlementTicket` line-sum exact; NAV inventory/receivables buckets (`scoring.ts:452-509`); deferred sale clawback for receivables.
- **Exact source symbols.** `market-sale-paths.ts#GRADE_DISCOUNTS:22`, `#settledLotPriceCents:108`, `#MALTING_PREMIUM_CENTS_PER_BU:185`; `elevator.ts#buildSettlementTicket:755`; `markets.ts#sellSpotLot:654`; `markets-tool-sell-spot.ts:297-393`; `logistics.ts:1163-1269`; `markets-specialty.ts:1166-1250`; `timing-curves.ts#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`.
- **Evidence class.** `source-verified`. `committed-artifact`: reference-year profit flags, not barley-specific. `runtime-probed`: none.

## Gaps carried forward

B-02, B-03, B-04. Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md).
