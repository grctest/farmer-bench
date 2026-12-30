# Stage 7 — Profit

Protocol/AI/transfer costs, gestation and calf crop, genetic value adjustments,
cull proceeds, inventory/head changes, cash, and NAV; whether genetic gain can
settle inside 365 days, and one-year versus multi-year economics.

## Verdict

- **Technical:** Partially functional. Every cost posts through
  `postLedgerEntry` and every sale/NAV path reads persisted state.
- **Economic:** **Not re-probed.** Source arithmetic makes a positive 365-day
  genetics return implausible, and the offspring-genetics gap (F-BG-02) means the
  quality signal cannot be reliably monetised anyway. Multi-year potential
  exists in the EPD-driven auction premium and dairy milk yield, but is blocked
  by the ET cap (F-BG-06).

## Cost and value map (source-verified)

| Item | Amount | Source |
|---|---|---|
| Purchase dairy cow | 200,000 c/head | `catalog/data/animals/animals.json` |
| Purchase beef cow | 150,000 c/head | same |
| Purchase sheep / swine | 25,000 / 30,000 c/head | same |
| Sync protocol | presynch 26,000 / ovsynch 32,000 / co_synch 38,000 c | `SYNC_PROTOCOLS` |
| AI service (via `breed method=ai`) | 1,500 / 3,500 / 6,000 c by semen SKU | `SEMEN_FEES_CENTS` |
| Embryo transfer | 250,000 c per attempt, 0.5 success | `EMBRYO_TRANSFER_COST_CENTS`, `EMBRYO_TRANSFER_SUCCESS` |
| Timed AI via sync protocol | no separate straw fee | `advanceReproductionNight` |
| Pregnancy check | 1,500 c | `pregnancyCheckLivestock` |
| Assisted birth | jack 3,000 / vet 12,000 / section 35,000 c | `ASSIST_FEES_CENTS` |
| Default cull value | weight × price × condition factor; cow 600 kg × 233 c/kg × 0.8 ≈ 111,840 c (before cull-class discount) | `cullValueCents`, `DEFAULT_CULL_WEIGHT_KG`, `DEFAULT_CULL_PRICE_CENTS_PER_KG` |
| Auction/processor genetics premium | up to +100% / discount up to 100% of base | `geneticsBookValueAdjustment` → `(1 + premium/100 − discount/100)` |
| Dairy milk EPD effect | ±10% on peak yield | `dairyPeakYieldKgForHerd`, `DAIRY_MILK_EPD_YIELD_CAP_SHARE` |
| Herd NAV after purchase | `head × defaultCullPriceCentsPerHead × health × maturity` (cull basis) | `zone-observability.ts#noOpeningHerdNavCents` |

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost settlement balanced | Pass | `veterinary` debit / `cash` credit via `postLedgerEntry`; `finance.cashCents` reconciled | source-verified |
| Gestation / calf crop | Partial | Night advancement adds head; offspring genetics lack parents (F-BG-02) | source-verified |
| Genetic value adjustment | Partial | applied at auction/processor/dairy; not at live sale/cull (F-BG-08) | source-verified |
| Cull proceeds / head changes | Pass | `removeHeadAndValue`, `livestockSaleBookValueEntries`; balanced ledger | source-verified |
| NAV settlement | Pass | `scoreFarmRun` → `computeNav` → `livestockNavValueCents` / `noOpeningHerdNavCents` | source-verified |
| 365-day genetic return | **Not established; source indicates negative** | ET 250,000 c vs ~112,000 c added NAV per surviving calf; 0.5 success; no mature-calf premium inside year | source-verified (+ arithmetic) |
| One-year vs multi-year | Partial | auction premium and milk EPD are multi-year; ET cap and broken Night genetics truncate | source-verified |
| Fixed-seed terminal run | not run | no operator authorization | — |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `manage_livestock` (`breed`, `pregnancy_check`, `parturition`, `sell`, `auction`, `processor_delivery`), `schedule_sync_protocol`, `transfer_embryo`, `send_to_processing`, `get_genetics`, `get_herd_status`, `get_advanced_reproduction_status`, `get_nav_breakdown` (NAV read) |
| Handler → engine | as traced in stages 2–6 |
| Night | `advanceHerdGestation`, `advanceReproductionNight`, `advanceProcessingNight` |
| Ledger | `postLedgerEntry`, `livestockSaleBookValueEntries`, `recordSale`, `auctionSale` |
| Scoring | `scoring.ts#scoreFarmRun`, `computeNav`, `zone-observability.ts#livestockNavValueCents` |
| Observation | `buildObservation`; `get_nav_breakdown` |
| Source symbols | `EMBRYO_TRANSFER_COST_CENTS`, `SEMEN_FEES_CENTS`, `SYNC_PROTOCOLS`, `cullValueCents`, `geneticsBookValueAdjustment`, `dairyPeakYieldKgForHerd`, `livestockNavValueCents`, `scoreFarmRun` |

## One-year arithmetic (explicit assumptions)

- Opening cash 10,000,000 c; the opening herd is layers only, so any breeding
  programme begins with a `buy_livestock` purchase (200,000 c for a dairy cow).
- A single ovsynch protocol (32,000 c) + timed AI at day ~10, a 283-day
  gestation, and a live-born calf by day ~293 leaves ~72 days to day 365.
- The calf cannot be marketed before year end; the model values it through
  `noOpeningHerdNavCents` at cull quote (~112,000 c at condition 3), while the
  ET route costs 250,000 c at 0.5 success (≈500,000 c per conception).
- Therefore an ET-based programme cannot recover its cost in year one from NAV
  alone. A natural-service / AI cow-calf route is much cheaper but yields no
  genetic premium until the offspring actually carry higher EPDs — which the
  Night path currently does not write (F-BG-02).
- Conclusion: **one-year profitability is not demonstrated and likely negative;
  multi-year potential depends on fixing offspring genetics, the ET cap and the
  advertised protocol id.**

No runtime probe was run; see [verification.md](verification.md).
