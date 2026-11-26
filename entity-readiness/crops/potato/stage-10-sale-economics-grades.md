# Stage 10 — Sale economics by quality grade

Every outlet settles through one caller-independent graded price path and no caller price can mint cash; the contract gate and 0.8 fallback are applied once at harvest, and there is no potato-specific specialty premium programme.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| `GRADE_DISCOUNTS` covers US No.1/No.2/sample | source-verified | PASS | `market-sale-paths.ts#GRADE_DISCOUNTS:22-37` (0 / 0.02 / 0.15) |
| `settledLotPriceCents` applied by every outlet | source-verified | PASS | callers: `markets.ts:623`, `markets-tool-sell-spot.ts:397`, `markets-specialty.ts:1041`, `market-channels.ts:665`, `logistics.ts:1201`, `lease-engine.ts:130`, `animal-enterprises.ts:768` |
| `buildSettlementTicket` applied at elevator/logistics | source-verified | PASS | `elevator.ts#buildSettlementTicket:755`; `logistics.ts:561`; live grade discount is `market-sale-paths.ts#gradeDiscountFromPriceCents` (elevator `GRADE_DISCOUNTS` table is legacy lookup per `marketing-channels.md`) |
| Buyer cannot use caller-supplied price | source-verified | PASS | `markets-tool-sell-spot.ts:118-134` rejects caller price with `CALLER_PRICING_IGNORED`; `markets-specialty.ts:1030,1210` ignores price marks; `settledLotPriceCents:153-181` caps payable at graded market quote |
| US No.2/sample earns less than US No.1 | source-verified | PASS | `qualityAdjustedPriceCents:61-69` × `GRADE_DISCOUNTS`; settled price uses lower of book value and graded quote |
| Contract gate enforced with `contractSettlementMode`, `CONTRACT_FALLBACK_FACTOR`, `CONTRACT_GATED_CROPS` | source-verified | PARTIAL | `crop-completion.ts:952-955,1141` applies 0.8 at harvest only; no sale-time re-check; gate satisfied by generic forward contract `markets.ts#sign_marketing_contract:288-397` |
| Contract estimate 1,200¢/cwt is the authority | source-verified + committed-artifact | PASS | `potato.json:64-68`; used as `basePriceCentsPerUnit` in contract (`markets.ts:388`) and harvest lot value (`crop-completion.ts:1183`) |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`lotId`, `productId`/`crop`, `quantity`/`qty`, `deliveryDay`, optional `scheduleHaul`; `markets`, M/A/E); `settle_elevator`/`haul_load`; `sell_direct`/`sell_to_channel`; `sign_marketing_contract` (`crop`, `buyer`, `qty`, `deliveryDay`, `type`; price args rejected `markets.ts:363-373`); `settle_specialty_contract`. Schemas via `registry.ts` + `input-schema-fallbacks.ts`.
- **Registration/availability predicate.** Unique registrations; dry-run wrapping for markets domain (`registry.ts:385-391`); `sell_spot` requires a valid engine quote and either a specified existing lot or a matching lot (`markets-tool-sell-spot.ts:152-171`).
- **Handler.** `sellSpot` → `sellSpotLot:654`; channel/specialty/logistics handlers call `settledLotPriceCents`; `buildSettlementTicket` prices elevator loads; ledger posted at `markets.ts:749-754`.
- **Engine mutation.** Lot quantity decremented/removed; cash/receivable posted (`crop_sales` account `markets.ts:749`), standing/delivery penalties applied via `settledLotPriceCents` counterparty terms (`:122-136`).
- **Scheduler/Night caller.** Market Night pass (`market-system.ts#createMarketSystem`) applies delivery-window misses and shrink; `settleDueCollectionsNight` (`marketing-contracts.ts`) collects receivables.
- **Persisted state + invariants.** `state.inventory` lot state, `ledger` postings, `market.contracts` status/delivered/shortfall; invariants validate unique lot ids, non-negative quantities, contract status (`state/invariants.ts:1085-1148`), balanced ledger.
- **Observation/alert.** `observe-views.ts` publishes lot grade/moisture and enabling tools (`sell_spot`, `settle_specialty_contract` at `:406,660`); `get_market_standing` reports counterparty terms.
- **Ledger/NAV settlement.** `postLedgerEntry:132` / `markets.ts:754` posts cash+crop_sales; `scoreFarmRun:813`/`computeNav` counts cash and inventory; `settledLotPriceCents` is single-source truth.
- **Exact source symbols.** `engine/market-sale-paths.ts#GRADE_DISCOUNTS#qualityAdjustedPriceCents#settledLotPriceCents#gradeDiscountFromPriceCents`, `engine/elevator.ts#buildSettlementTicket#elevatorSettlementCents`, `engine/markets.ts#sellSpotLot`, `tools/registry/markets-tool-sell-spot.ts#sellSpotTool`, `tools/registry/markets-specialty.ts`, `tools/registry/market-channels.ts`, `engine/timing-curves.ts#CONTRACT_GATED_CROPS#contractSettlementMode#CONTRACT_FALLBACK_FACTOR`.
- **Evidence class.** Source-verified; 1,200¢/cwt committed-artifact; runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Effective/Settled PASS. Observable PASS. Repeatable PARTIAL (contract gate baked at harvest only). F-01 (High).

## Stage verdict

**Fully functional (pricing integrity), with a contract-programme gap.** Grade/settlement integrity holds across outlets; the potato specialty contract is generic rather than a real programme.
