# 06 — Sale and profit

## Scope

`sell_direct`, `sell_spot` where unit-eligible, `sign_specialty_contract`/`settle_specialty_contract`, and `sign_marketing_contract`; verify channel acceptance, standing/capacity, certification or identity gates, delivery windows, receivables, and whether a fixed-seed 365-day cycle repays structure/line capital and energy; repeat a second crop/postharvest cycle and verify invariants and NAV.

## Verdict

**Partially functional** (source-verified). Every outlet is single-registered, state-derived and refuses caller price/grade labels; graded lots are gated and priced; specialty programmes cover the relevant protected crops (`fresh_pumpkin`, `ware_potato`, `food_grade_dry_bean`, `florist_recurring`). The remaining problems are economic: the fixed-seed 365-day protected-cultivation margin is unproven (GRH-01, High) and the graded-lot premium ceiling differs between outlets (GRH-10, Low). A second-cycle runtime repeat was not performed.

## Evidence matrix

| Gate | Result | Source evidence |
|---|---|---|
| Exposed | yes | `sell_direct` (market-channels.ts 499), `sign_specialty_contract` (markets-specialty.ts 379), `settle_specialty_contract` (828), `sell_spot` (markets-tool-sell-spot.ts 123), `sign_marketing_contract` (markets.ts 862) |
| Reachable | yes | no prereq; `sell_direct` resolves real catalog channels and their `crop_ids`, certification, daily capacity and standing; specialty programme discovery via `get_specialty_terms` |
| Executed | yes | handlers call `settledLotPriceCents`, `sellSpotLot`, `contractSettlementCents`, `consumeInventoryQuantity`, ledger settlement; all reject caller price marks into `ignoredArgs` |
| Effective | partial | grade, moisture, DON, bruise, root-storage and storage caps are state-derived; identity gates (`specialtyIdentityGates`) are persisted; but graded-lot packhouse premium is fully priced only through `sell_direct` (GRH-10) |
| Observable / recoverable | yes | refusals carry specific codes and `enablingTool`; named deadlines in `observe-alerts.ts#namedDeadlines`; `get_specialty_terms` exposes documents/premium/delivery day |
| Settled / durable | yes | `cash`/`crop_sales` posted through `postLedgerEntry`; inventory consumed; receivables only for deferred paths; NAV includes remaining inventory at lot value and `structures` at condition-adjusted basis |
| Repeatable | **unproven** (GRH-01) | second crop/postharvest cycle is source-plausible (shelf life, line reuse, market channel daily resets) but no fixed-seed 365-day run was executed |

## Complete trace

| Public tool / action | Schema & registration | Availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| `sell_direct` (`channel`, `crop`, `quantity`, optional `lotId`) | `market-channels.ts` order 78, `M/A/E`; alias table adds `crop/quantity/qty/lotId` | phase `M/A/E`; channel must be `direct`/`contract` and accept crop | `sell_direct` handler | finds candidate lot by crop/unit; grade eligibility; `gradedLotSaleGate`; lien; `settledLotPriceCents` with `bookValueIsCostBasisOnly` for graded/ premium channels; channel quantity conversion; daily capacity; standing; `sellSpotLot`; labour debit | tasks/channel counters; no Night caller for the sale itself | `directSales` day keyed; `counterpartyStanding`; `marketSalePaths.directSalesDay/Year`; buyer record | returns `priceCentsPerUnit`, `grade`, `revenueCents`, `remainingCapacity`, `ignoredArgs`; `postharvestAlerts` shelf-life sell hint | `cash` debit / `crop_sales` credit; direct labour `labor`/`cash`; `recordBuyerSale` | `src/farmbench/tools/registry/market-channels.ts:499-1510`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` 645 | source-verified |
| `sell_spot` (crop, quantity, optional lotId) | `markets-tool-sell-spot.ts` order 22, `M/A/E` | phase `M/A/E`; elevator delivery path gates | `sell_spot` handler | lot consumption guard (holds/quarantine/lien); `settledLotPriceCents` with `basePriceCentsPerUnit`; moisture/ dry-down; buyer standing; advice signal cap; `sellSpotLot` | no Night caller for the sale itself | lot consumed; `buyerSales`/standing; `state.market` unchanged | sale receipt; `get_observation` sales slices; `namedDeadlines` | `cash` / `crop_sales`, optional drying fee; elevator handling | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:600-790` | source-verified |
| `sign_specialty_contract` (`programmeId`, `deliveryDay`, `quantity`, optional `deliverySlot`) | `markets-specialty.ts` order 31.5, `M/A/E` | phase `M/A/E` | sign handler | resolves published programme; rejects unknown/forged programme; validates slot/day; stores signed contract with documents list and committed qty | none | `extendedSystems.signedSpecialtyContracts.contracts` | `get_specialty_terms`; `namedDeadlines` includes delivery date | no cash at signing | `src/farmbench/tools/registry/markets-specialty.ts:379`; `src/farmbench/engine/specialty-contracts.ts` | source-verified |
| `file_specialty_document` | `markets-specialty.ts` 567 | `M/A/E` | handler | records programme document on contract | none | contract documents array | `MISSING_DOCUMENT` lists the next document + `file_specialty_document` | none | `markets-specialty.ts:567` | source-verified |
| `settle_specialty_contract` (`lotId`, `contractId`, `quantity`, …) | `markets-specialty.ts` order 33, `M/A/E`; `schemaWithExtraArgs` adds price/feed/malting keys | phase `M/A/E` | settle handler | lot existence/saleable; lien; `lotSettlementGuard`; graded/finished-good gates; flower cooling; reservation checks; contract status/docs; `deliveryDay` gate; identity gates; `settledLotPriceCents`; IP premium; `contractSettlementCents`; shortage | none | `signedSpecialtyContracts` settled ids; inventory consumed; `lot.specialtyIdentity` | `settlementCents`, `grade`, `ignoredArgs`, `identityGates`, `enablingTool` on each refusal | `cash` debit / `crop_sales` credit; certification premium | `src/farmbench/tools/registry/markets-specialty.ts:828-1885` | source-verified |
| `sign_marketing_contract` | `markets.ts` order 37, `M/A/E` | phase `M/A/E` | forward/HTA/basis handler | clamps caller floors/basis to published bands; stores contract; optional `signalRef` | `settleDueCollections` / Night maturity | `state.market.contracts`; liens check at delivery | `namedDeadlines`; `contractRollOutcome` | `cash`/receivable at settlement; shortfall penalty | `src/farmbench/engine/marketing-contracts.ts#signForwardContract`, `#settleDueCollections` | source-verified |
| Channel/standing/certification gates | catalog `markets.json`; `direct-channels.ts`; `certifications.ts` | catalog + state | `directSalePriceCents`, `directCapacityRemaining`, `resolveCertificationSale`, `certificationOutletMatches` | standing deltas clamp, certification premium applied or withheld, capacity hard-refused | `advanceDirectSalesNight` resets? (counters keyed by day/year) | `counterpartyStanding` 0..100; active certifications | `CERTIFICATION_REQUIRED`, `CAPACITY_EXCEEDED`, `UNACCEPTABLE_GRADE`, `NO_SUCH_LOT`, `UNIT_MISMATCH` | premium in settlement | `src/farmbench/engine/direct-channels.ts`; `src/farmbench/engine/certifications.ts` | source-verified |

## Graded / specialty pricing detail (defect GRH-10)

- `sell_direct` sets `bookValueIsCostBasisOnly` for graded lots and uses `marketPriceCentsPerUnit = Math.max(channelPrice, gradedRegisterPrice)`. The packhouse premium is therefore paid on top of the channel quote.
- `settle_specialty_contract` does not pass `bookValueIsCostBasisOnly` and prices `Math.min(lot value, grade-adjusted market quote)`. A graded lot therefore loses the packhouse premium at the specialty outlet (and could be paid more by reselecting `sell_direct`).
- `sell_spot` similarly relies on `Math.min(book value, grade-adjusted quote)` without the graded register floor.
- **Fix:** pass `bookValueIsCostBasisOnly` and `marketPriceCentsPerUnit: Math.max(marketQuote, gradedLotPriceCentsPerKg(lot) ?? 0)` consistently in `settledLotPriceCents` call sites (or make `settledLotPriceCents` detect graded IDs centrally), so the graded grade table means the same thing at every outlet.
- **Positive regression:** process an A-grade lot, then settle through each of `sell_direct`, `sell_spot`, `settle_specialty_contract`; all three pay the same graded-register floor.
- **Negative regression:** an expired or withdrawn graded lot is refused with `EXPIRED_PRODUCT` / `WITHDRAWAL_ACTIVE` at all three outlets.

## Economics (source-derived, not a runtime result)

- Fixed-seed 365-day margin is unproven (GRH-01). The protected structure and postharvest line remain in NAV at condition-adjusted resale; the operating burden is ~6%/yr structure wear (0.5 pts/30 days) plus Night energy (greenhouse 900¢/night flat, or climate 400/2,400/800¢ mode-scaled) plus postharvest labour/utilities.
- Best-case protected yield uplift from stage 2 is ≈$27.3k on one covered acre of cut flowers (≈$38k with 18% direct channel premium and 18% wash/pack) versus $60k greenhouse capital; every other shipped transplant crop is far lower. A fixed-seed dispatcher run is required to settle whether channel premiums, repeated cycles or frost-avoidance close the gap.

## Second cycle / invariants

- Second cycle is source-plausible: `processedKg` is day-keyed and pruned to 3 keys (`pruneProcessedDays`), graded shelf life is 7 days with a once-keyed spoilage write-down, and `sell_direct` counters reset by `directSalesDay/Year`.
- No invariant path was observed that would reject a normal second cycle; however, `assertGreenhouseState` and the postharvest invariants only ran at tick boundaries in source reading, not in a live run.

## Evidence class

`source-verified` only. No runtime probe was run.
