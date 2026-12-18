# Stage 10 — Sale economics by quality grade (`sugar_beet`)

**Result: partially functional.** Gates E R X F O S pass; P partial. Evidence: source-verified (no runtime probe).
Findings: `SB26-01` (High), `SB26-02` (High), `SB26-03` (High), `SB26-05` (Medium).

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Coop contract 4,800¢/t, coop-only crop | `sugar_beet.json#base_price` (4800, `cooperative_contract`); `markets.json#channels[coop_contract]`; `CONTRACT_GATED_CROPS`/`SPECIALTY_CROP_IDS` | committed-artifact + source-verified |
| `GRADE_DISCOUNTS` / `settledLotPriceCents` / `buildSettlementTicket` applied at outlets | `grade-discounts.ts#GRADE_DISCOUNTS` (US No.1 0, US No.2 0.02, sample 0.15); `market-sale-paths.ts#settledLotPriceCents` (#476); `elevator.ts#buildSettlementTicket` (#922); callers in `markets-tool-sell-spot.ts#632`, `markets-specialty.ts#1266`, `market-channels.ts#1204`, `logistics.ts#1757`, `markets.ts#807/#874` | source-verified |
| Buyer cannot use a caller price | `settledLotPriceCents` ignores caller price (engine quote authoritative); `markets-specialty.ts#1252-1321` echoes caller price in `ignoredArgs`; `community.ts#561-566` ignores standing/premium/price args | source-verified |
| Freight, tare, shrink charged where applicable | `buildSettlementTicket` line items (#941-961); `market-sale-paths.ts#applyDock`; root lots have no bushel shrink (`grain-handling.json` sugar_beet null gates) | source-verified |
| US No.2 / sample earn less than US No.1 | `grade-discounts.ts#GRADE_DISCOUNTS`; `worstGrade` (#93) | source-verified |
| 0.8 fallback for no signed coop buyer | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR` (#1111), `#contractSettlementMode` (#1102), `market-sale-paths.ts#contractFallbackPriceCents` (#346); harvest factor at `crop-completion-harvest.ts#955-961` | source-verified |
| **Coop channel unreachable for tonne lots** | `market-channels.ts#526-538` rejects `channel_type: 'coop'`; `community.ts#530-536` requires `unit === 'bu'`; `markets.ts#1418+` is livestock-only | source-verified (`SB26-01`) |
| **Above-1 value factor never reaches cash** | `market-sale-paths.ts#689-698` needs `stateDerivedValueFactor && settledValueFactor`; outlets gate on `lot.settledValueFactor` (#645/#1279/#1770/#882); no writer in `harvest.ts#912-965` | source-verified (`SB26-02`) |
| **`settle_specialty_contract` underprices tonne lots** | `markets-specialty.ts#1243-1245` uses generic `marketPrice` (600¢ for sugar_beet, `markets.ts#400-404`) with no catalog-unit scaling | source-verified (`SB26-03`) |

## Complete trace

| Element | Current reality |
|---|---|
| Public tool / action + schema | `sell_spot` (`markets-tool-sell-spot.ts#128`), `sell_to_channel` (`market-channels.ts`), `settle_specialty_contract` (`markets-specialty.ts#807`), `deliver_to_coop` (`community.ts#511`), `sell_product` (livestock/value-added), `sign_marketing_contract` (`markets.ts#437`), `get_coop_equity`. Closed schemas via `registry.ts#844-905`. |
| Registration / availability | Single entries; `LIVESTOCK_ONLY_TOOLS` filter (#1041) keeps `sell_product`/`send_to_processing` out of owner-only farms; `availableToolsForState` (#1054) gates by phase/state. |
| Handler → mutation | All live sale handlers call `settledLotPriceCents` and consume a real lot; `sellSpotLot` posts cash/crop-sales once per lot and stamps `incomePostedStamp`; refusal paths return zero with `refusedSaleDisposal`. |
| Scheduler / Night caller | Sales are synchronous tool calls; Night market system stamps co-stored risk and settles receivables; contract pickup days scheduled through the delivery seam. |
| Persisted state / invariant | `InventoryLotState` quantity decremented, `incomePostedStamp`/`refusalReason` stamps, `ledger` postings, `marketSalePaths` standing; invariants reject double-sale/oversell and non-finite cash. |
| Observation / alert | `get_coop_equity`, `get_market_report`, `get_specialty_terms`, `quote` readouts; field status `contractSettlement` mode with a (broken) enabling hint — `SB26-05`. |
| Ledger / NAV | `postLedgerEntry` (`ledger.ts#150`) debits cash/credits crop sales; `scoreFarmRun` (#1291) counts cash, receivables, inventory at haircut weights. |
| Evidence class | source-verified. |

## Grade-by-grade outcome (source-derived, not runtime-probed)

- US No.1 (≥16% sugar, ≤10% tare): factor ≈1.0–1.06, discount 0 → contract 4,800¢/t is the
  grade-adjusted quote. The >1 premium is currently clipped (`SB26-02`).
- US No.2 (≥14% sugar, ≤14% tare): 2% grade haircut plus sub-1 value factor via `valueCents`.
- Sample: 15% grade haircut plus a low value factor; a persisted refusal reason pays zero and
  routes to `refusedSaleDisposal`.
- Unsigned coop buyer: harvest factor 0.8 via `CONTRACT_FALLBACK_FACTOR`; no hard no-sale gate
  for sugar beet (`contractSaleMode` returns `spot_fallback`).

## Why P is partial

The price/settlement authority is correctly centralized and no caller price is honoured, but
the cooperative-only crop's advertised cooperative channel has no tonne-lot outlet
(`SB26-01`), the premium half of the value factor is dead (`SB26-02`), and one generic
outlet prices the tonne lot at the wrong base (`SB26-03`). Technical support for *a* sale
exists; support for the *cooperative* grade-based sale loop does not fully.
