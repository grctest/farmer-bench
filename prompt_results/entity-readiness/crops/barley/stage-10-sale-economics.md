# Stage 10 — Sale economics by quality grade

Result: **partially functional**. Evidence class: `source-verified`.

Feed bid 450¢/bu with a 150¢/bu malting premium. `settledLotPriceCents` is the
shared price authority used by every outlet; caller prices are ignored. One
outlet — `settle_elevator` — bypasses the persisted-grade/gate parity and can
pay the malting premium on a feed-graded lot (BAR-H1).

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `sell_spot`, `sell_direct`, `sell_specialty_contract`, `settle_elevator`, forward/basis/HTA tools; `get_market_offers`, `get_elevator_matrix`. |
| Reachable | pass | Lot id required; unit-aware channels; buyer capacity and lien gates. |
| Executed | pass | Each outlet calls `settledLotPriceCents` and consumes one inventory lot with once-keys. |
| Effective | pass | Grade, moisture dock, freight, shrink and standing move cash; feed/wet lots earn less. |
| Observable | pass | Settlement previews, elevator ticket lines, lot quality readouts. |
| Settled / durable | pass | Ledger postings, receivables and NAV survive ticks. |
| Repeatable / economical | partial | Gate parity diverges between elevator and specialty/spot (BAR-H1). |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Shared price authority | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (476) | Engine market quote authoritative; lot value is a cost basis that can only reduce price; caller grade label overridden by persisted DON/germination/bruise/severe-moisture. | source-verified |
| Callers (all outlets) | `tools/registry/markets-tool-sell-spot.ts:632`, `registry/markets.ts:807`, `registry/markets-specialty.ts:1266`, `registry/market-channels.ts:1204`, `registry/logistics.ts:1757`, `livestock/registry-livestock-sales.ts:678`, `engine/animal-enterprises.ts:1616`, `engine/flower-enterprise.ts:560`, `engine/lease-engine.ts:157`, `engine/markets.ts:874` | Ten call sites; no outlet re-derives price independently. | source-verified |
| Grade discounts | `grade-discounts.ts#CANONICAL_GRADE_DISCOUNTS`, `market-sale-paths.ts#GRADE_DISCOUNTS` (367), `#gradeDiscountFromPriceCents` (384), `#DEFAULT_GRADE_DISCOUNT` | Grade haircuts applied by every outlet through the shared call. | source-verified |
| Malting premium | `market-sale-paths.ts#MALTING_PREMIUM_CENTS_PER_BU = 150`, `#MALTING_FEED_DISCOUNT_CENTS_PER_BU = 40`; `specialty-contracts.ts#maltingBarleySettlementCents` | In-spec malting pays +150¢; failed spec pays feed −40¢. | source-verified |
| Contract parity | `markets-specialty.ts:1455–1548` — `specsMet` requires `claim.specsMet === true && harvestedGrade === 'malting' && qualityMet && (!usesPersistedGates || passedSpec)` | Gate parity correct at the specialty outlet. | source-verified |
| Elevator bypass | `tools/registry/logistics.ts:1826–1864` — if `cropId==='barley' && (lot.grade==='malting' || lot.grade==='feed')`, `specsMet` from `maltingContractClaimStatus` alone, then `price = maltingBarleySettlementCents(...).revenue / qty` | **BAR-H1:** no persisted-grade requirement, no `cumulativeQuality`, no `holdingDays`/overheat germination decay; feed-graded or long-held lots can still earn the premium at this outlet only. | source-verified |
| Freight / shrink / dock | `elevator.ts#ScaleTicket`, `#PROVISIONAL_FREIGHT_CENTS_PER_KM`, `#ELEVATOR_HANDLING_CENTS_PER_BU`, `#buildSettlementTicket`, `market-sale-paths.ts#barleyMoistureDockCentsPerBu` | Charged by the elevator/spot paths; caller price keys echoed in `ignoredArgs`. | source-verified |
| Contract fallback | `timing-curves.ts#CONTRACT_FALLBACK_FACTOR = 0.8`, `market-sale-paths.ts#contractFallbackPriceCents`, `#contractSettlementMode` | No buyer → 0.8× spot/feed fallback; no money minted. | source-verified |
| Lien / refusal | `lender.ts#lienSaleGuard`, `#lienSaleStatusForLot`, `market-sale-paths.ts#refusedSaleDisposal` | Pledged/refused lots cannot be sold; specific recovery codes. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `settledLotPriceCents` + `GRADE_DISCOUNTS` applied by every outlet | ten call sites listed above | source-verified | pass |
| Buyer cannot set price | `settledLotPriceCents`, `ignoredArgs` policy | source-verified | pass |
| Freight/shrink/moisture charged by every outlet | `elevator.ts`, `market-sale-paths.ts` | source-verified | pass (elevator gate parity fails — BAR-H1) |
| Feed/wet lot earns less than malting | `valueFactor` 0.7 vs 1.0–1.08, grade discounts, moisture dock | source-verified | pass at spot/contract; elevator can invert |
| Rejected malting lot / DON cannot be paid malting | `cropQualityRefusal`, `maltingBarleyQuality`, specialty `specsMet` | source-verified | pass except elevator bypass |

## Findings

- **BAR-H1 (High)** — elevator malting-premium bypass; outlet gate parity
  broken and uncontracted lots can earn the premium.
