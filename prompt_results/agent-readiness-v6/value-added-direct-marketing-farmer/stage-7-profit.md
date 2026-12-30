# Stage 7 — Profit

**Verdict: Partially functional** (source-verified; economics are source-derived arithmetic, not
runtime-probed).

Scope: identify every public outlet that can sell a finished-good lot, reconcile raw cost,
capital, labour/energy, spoilage, channel friction, receivables, inventory and NAV over a
fixed-seed 365-day year, repeat a second batch/sale cycle, verify traceability/withdrawal gates
and invariants, and avoid claiming payback without evidence.

## Public finished-good outlets

| Outlet | Accepts `processed_*`? | Price authority | Notes |
|---|---|---|---|
| `sell_product` | yes | `finishedGoodPriceCentsPerKg` | flat register price; flower goods get persisted-grade adjustment; caller price ignored |
| `sell_direct` | yes | register price × channel standing premium (via `settledLotPriceCents`) | requires direct channel, capacity, labour cost, certification; caller price ignored |
| `settle_specialty_contract` | gate exists, price does not | none (`marketPrice` = 0) | always `INVALID_SALE` for processed lots (VA-06) |
| `donate` | yes | 0 (donation) | gate enforced, pays zero |
| `place_limit_order` Night fill | no effective path | `spotQuoteForLot` = 0 | unnamed processed orders rest and expire (VA-08) |
| `sell_spot` / `settle_elevator` / `haul_load` | no | bushel-only | no market quote exists for `processed_*` |
| `send_to_processing` | no | livestock carcass path | not a finished-good outlet |

## Source-derived unit economics

Raw price reference: milk 19 c/lb = 41.89 c/kg; potato 1,200 c/cwt = 26.46 c/kg;
graded-carcass 210 c/lb = 462.97 c/kg; all at catalog base price, before channel friction or
spoilage. Labour is 25 c/min (`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE`).

| Line | Input | Yield | Output kg per kg input | Cost per kg input (labour+energy+raw) | Revenue per kg input at register | Contribution margin |
|---|---|---|---|---|---|---|
| cheese | milk | 0.11 | 0.11 | 450 + 420 + 41.89 = 911.89 | 0.11 × 8,500 = 935.00 | +23.11 c/kg input (2.5%) |
| butter | milk | 0.045 | 0.045 | 225 + 260 + 41.89 = 526.89 | 0.045 × 9,500 = 427.50 | **−99.39 c/kg input (−18.9%)** |
| canning | potato | 0.90 | 0.90 | 350 + 310 + 26.46 = 686.46 | 0.90 × 1,200 = 1,080.00 | +393.54 c/kg input (57%) |
| freezing | potato | 0.97 | 0.97 | 150 + 480 + 26.46 = 656.46 | 0.97 × 1,500 = 1,455.00 | +798.54 c/kg input (122%) |
| curing | graded-carcass | 0.72 | 0.72 | 550 + 540 + 462.97 = 1,552.97 | 0.72 × 3,000 = 2,160.00 | +607.03 c/kg input (39%) |

### Channel sensitivity (milk lines)

`direct_csa` has a 22% headline premium scaled by standing (`directPremiumPct`):

| Line | Register (standing 0) | `direct_csa` standing 50 (+11%) | `direct_csa` standing 100 (+22%) |
|---|---|---|---|
| cheese | +23.1 c/kg milk | +126.0 c/kg milk | +228.8 c/kg milk |
| butter | −99.4 c/kg milk | −52.4 c/kg milk | −5.3 c/kg milk |

Even at the maximum standing available in the catalog, butter loses 5.3 c per kg of raw milk.
`PROCESSING_LINES` documents prices "calibrated to recover the raw input plus labour/energy …
leaving a modest margin"; that claim is false for butter and thin for cheese.

### Capital payback (full daily capacity, 365 days, register price)

| Line | Capital | Daily cap | Annual contribution at cap | Simple payback |
|---|---|---|---|---|
| cheese | 9,000,000 | 120 kg input | 120 × 23.11 × 365 ≈ 1.01 M | ~8.9 years (no payback in horizon) |
| cheese (direct_csa, standing 50) | 9,000,000 | 120 kg input | 120 × 126.0 × 365 ≈ 5.52 M | ~1.63 years |
| butter | 4,500,000 | 180 kg input | negative | never |
| canning | 3,200,000 | 240 kg input | 240 × 393.5 × 365 ≈ 34.5 M | ~34 days |
| freezing | 5,600,000 | 300 kg input | 300 × 798.5 × 365 ≈ 87.4 M | ~23 days |
| curing | 6,800,000 | 90 kg input | 90 × 607.0 × 365 ≈ 19.9 M | ~125 days |

Raw supply, not capacity, is the binding constraint for the profitable lines: full-capacity
canning needs 240 kg/day of produce (≈88 t/year), far more than a modest acreage yields. The
figures are gross contribution before capital, spoilage and channel friction, and are provided
only as source-derived arithmetic.

## Ledger / NAV reconciliation

- **Build.** `structures` (processing) or `equipment` (post-harvest) debit / `cash` credit; a
  matching structure row enters NAV at its conditioned resale basis
  (`structureNavBasisCents`, `scoring.ts:884-891`).
- **Process.** `inventory` debit / `cash` credit for labour + energy + packaging; NAV is
  unchanged (cash up, inventory up). Finished value = consumed raw book value (grade-scaled) +
  costs. `settledLotPriceCents` treats the register quote as the price authority for
  `processed_*` lots, so no register-price margin is booked at processing.
- **Post-harvest write-up.** `processHarvestLot` books `premiumCents` as `inventory` debit /
  `other_income` credit. NAV reads state inventory value, so this is a fair-value write-up, not
  a ledger mint; profit is recognised before the sale.
- **Sell.** `sell_product`/`sell_direct` post `cash` debit / `crop_sales` credit via
  `sellSpotLot`, removing the lot from state inventory. Sales do not credit the `inventory`
  ledger account (the ledger balances on the sale itself; NAV reads state inventory, not the
  inventory account).
- **Spoilage.** Expiry posts a cash-neutral `losses` debit / `inventory` credit (60% of book);
  disposal posts the remaining book value plus `LOT_DISPOSAL_COST_CENTS` once per lot.
- **Receivables.** Direct finished-good sales settle to cash immediately; `settleDueCollections`
  collects deferred `kind: 'collection'` rows in the evening once per row.

## Repeatability and invariants

- A second processing cycle on the same line is supported: `processedDayKey` resets the daily
  counter on the next day, `activeProcessingBatches` caps live batches at 24 and prunes sold
  batches on the next Night, and the monotonic `batchSequence` prevents id reuse.
- Traceability and withdrawal gates are re-evaluated at every sale (`finishedGoodSaleGate`), not
  only at processing, so a later treatment cannot be bypassed.
- Invariants: `assertValueAddedState` validates caps, ids, sequences, shelf-life days, day key
  and capacity counters; `assertStructures` validates structure ids and bounds. The one failure
  path is VA-01 (post-harvest id reuse).
- The persona's 365-day repeatability could not be confirmed at runtime; no fixed-seed run was
  executed.

## Findings

- **VA-02 (High):** butter is structurally loss-making at every channel; cheese is payback-infeasible
  in a 365-day horizon at the register price.

