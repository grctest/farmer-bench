# Stage 10 — Sale economics by quality grade

Verdict: **partially functional** (E/R/X/F pass, O partial, S pass). Evidence:
source-verified. Not runtime-probed.

## End-to-end trace

| Link | Current evidence |
|---|---|
| Public tool / schema | `sell_spot` (order in `registry/markets-tool-sell-spot.ts`), `sell_direct` (`registry/market-channels.ts`), `settle_specialty_contract` (`registry/markets-specialty.ts#settle_specialty_contract`), `sign_forward_contract`/`sign_specialty_contract`, `sell_product` (redirect, not raw potatoes), `get_elevator_matrix`, `get_sales_status`. Caller price keys are filtered from provider schemas and echoed as `ignoredArgs`. |
| Registration / availability | `markets` domain entries phase `M/A/E`; `sell_product` is livestock/value-added gated (`tools/registry.ts#availableToolsForState`), so raw potato lots are redirected (`registry/market-sale-redirect.ts#cropSaleRedirectFor`). |
| Handler → engine mutation | every outlet calls `market-sale-paths.ts#settledLotPriceCents`; specialty also `identityPreservedSettlementCents`/`contractSettlementCents`; elevator `buildSettlementTicket`/`elevatorSettlementCents`. Sale posts `cash`/`crop_sales`, consumes the lot, creates receivables where deferred. |
| Scheduler / Night caller | `market-system.ts#createMarketSystem` evening close, `settleDueCollections`, nightly grade aging. |
| Persisted state / invariants | lot `grade`, `valueCents`, `refusalReason`, `incomePostedStamp`; ledger once-keys; `state/invariants` balance checks. |
| Observation / alert | `get_observation` sales slice with quality haircuts; `contractFallback` alert cites 0.8× and `sign_marketing_contract`; refusal notices name `sign_forward_contract`; `cropQualitySaleOverlay` is explicitly `advisoryOnly: true`. |
| Ledger / NAV | sale is the cash authority; receivables/NAV from `ledger.ts#accountBalanceCents` + `scoring.ts#computeNav`. |

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Contract estimate 1,200¢/cwt; grade ladder | `catalog/data/crops/potato.json#base_price`; `grade-discounts.ts#GRADE_DISCOUNTS` (`US No. 1` 0, `US No. 2` 0.02, `sample` 0.15) | committed-artifact + source-verified | present; the grade ladder is shallow (2 % / 15 %) but monotonic |
| `settledLotPriceCents` used by every outlet | `market-sale-paths.ts#settledLotPriceCents`; callers in `markets.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `market-channels.ts`, `logistics.ts`, `lease-engine.ts`, `flower-enterprise.ts`, `animal-enterprises.ts` | source-verified | live; caller price never enters |
| `GRADE_DISCOUNTS` applied by every outlet | `market-sale-paths.ts#qualityAdjustedPriceCents`/`#gradeDiscountFromPriceCents` feeding `settledLotPriceCents` | source-verified | live |
| US No.2/sample earn less than US No.1 | `grade-discounts.ts#GRADE_DISCOUNTS`; `harvestQualityOverlay` value factor `0.75 + storability × 0.25` clamped 0.8–1 | source-verified | true but modest — see note below |
| Contract gate enforced before settlement | `timing-curves.ts#contractSaleMode`/`CONTRACT_GATED_CROPS`/`#CONTRACT_SALE_STRICT_CROPS` (potato is strict ⇒ `no_contract` without an open buyer); `settledLotPriceCents` lines 576–603 | source-verified | live; no caller override |
| `CONTRACT_FALLBACK_FACTOR = 0.8` | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR`; `crop-completion-harvest.ts` applies it to harvest lot value; `contractFallbackPriceCents` published | source-verified | live **at harvest book value**, but potato sale paths use the strict `no_contract` refusal rather than the 0.8 spot fallback — see POT-M3 |
| `buildSettlementTicket` and elevator path | `elevator.ts#buildSettlementTicket` grades moisture and ticket lines; potato lots are non-`bu` and are refused by `market-sale-paths.ts#bushelOnlyLotBlock` (`NON_BUSHEL_LOT`) | source-verified | live; redirect tool points root lots to spot/direct |
| `ware_potato` specialty programme | `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`ware_potato`, 25¢/cwt premium, cleanout/off-type/cure-holding log/grade certificate) | committed-artifact + source-verified | live in the register and specialty settlement |

## Findings

- **POT-H1 (High)** — a `sample` potato lot is not refused at any outlet.
  `POTATO_GRADE_OUTLET_ROWS` says `processor: sample → refuse`, but
  `cropQualitySaleOverlay` is `advisoryOnly: true` and `cropQualityRefusal` has no
  potato branch; `settledLotPriceCents` only applies the 15 % sample haircut. A
  blighted/bruised/rotted lot can therefore still earn cash at the specialty
  processor.
- **POT-C1 (Critical)** — the refusals the gate does emit (`NO_CONTRACT`,
  `UNSELLABLE_CROP`, `CROP_QUALITY_REFUSED`, `NON_BUSHEL_LOT`) are not registered
  tool result codes; the dispatcher classifies them as `HARNESS_ERROR`.
- **POT-M3 (Medium)** — harvest-side `contractSettlementMode` and the
  `CONTRACT_FALLBACK_APPLIED` alert tell the agent an uncontracted potato lot
  "falls back to feed/spot (no hard gate)" at 0.8× and point at
  `sign_marketing_contract`, while the sale hard-refuses with `NO_CONTRACT` and
  `sign_forward_contract`. Materially misleading recovery path.

No runtime price probe; the price figures are engine-authoritative source reads,
not measured cash.
