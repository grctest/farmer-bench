# Stage 7 — Profit

**Question:** can the variety-matching edge be reconciled through seed premium, deposit/refund,
refusal/short fill, establishment, class/stone/compaction, yield, grade, and market settlement,
and can an order-to-harvest path repeat and cross a year boundary?

**Verdict:** **partially functional / economic viability not verifiable.** The accounting path
is single-writer and state-derived, and a repeated cycle is structurally supported. But the
variety premium (the price of the edge) is silently dropped on per-seed SKUs (VS-03), and no
fixed-seed 365-day run was executed, so no profitability claim is made.

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| Seed price set at order from catalog base × variety premium | source-verified | `inputs.ts#order_input` L243-262; `catalog/varieties.ts#applyPremiumMultiplier` L162-170 |
| Premium rounded to whole cents **per unit** (drops on 1c units) | source-verified | `applyPremiumMultiplier` L169; `catalog/data/products/seed.json` (corn/soybean/sorghum/sunflower/dry_bean/sugar_beet = 1c/unit) |
| Deposit 10% non-refundable; cancellation refunds amount less restocking fee | source-verified | `input-market.ts#seedOrderDepositCents` L314-321; `#cancelInputOrder` L396-511 |
| Refusal/short fill: strike, rationing, caps, partial fill, COD | source-verified | `input-market.ts#placeInputOrder` L676-816; `inputs.ts` L419-471 |
| Seed charged once via inventory at binding; `seed` account debit / `inventory` credit | source-verified | `registry-work-order-planting.ts#postPlantingSeedExpense` L587-606 |
| Establishment folds germination/vigor/purity/storage/age and soil class into stand | source-verified | `crop-completion.ts` L869-884, L1051-1072 |
| Yield = potential × soil class × variety factor × cumulative quality; stone/compaction/lime at harvest | source-verified | `crop-completion.ts` L1051-1072; `crop-completion-harvest.ts` L918-952 |
| Grade/moisture and engine-authoritative payable price | source-verified | `engine/harvest.ts#harvestGrade/#moistureDiscountCents`; `engine/market-sale-paths.ts#settledLotPriceCents`; `lat.md/enterprise-economics.md` L39-41 (committed-artifact) |
| Ledger/NAV/invariant authorities have live callers | source-verified | `engine/ledger.ts#postLedgerEntry` L150; `engine/scoring.ts#computeNav` L1032; `engine/state/invariants.ts#assertStateInvariants` L127 |
| Harvest summary persists one row per field/crop-year and survives rollover | source-verified | `engine/harvest-summary.ts#upsertHarvestSummary`; `lat.md/crops.md` L64-70 (committed-artifact) |

## Complete trace

- **Exposed.** Profit-relevant reads are `get_market_offers` (stage 1), `get_field_status`,
  `get_soil_report`, `get_nav_breakdown` (observability.ts L6.6), and the specialty settlement tool
  (stage 5). All are single registrations with live handlers (source-verified).
- **Reachable.** The agent can order seed, plant, harvest (`createHarvestWorkOrder`) and sell via
  `sell_spot` / `settle_specialty_contract` / elevator paths; no hidden enabling tool is needed
  beyond those named in alerts (source-verified; marketing docs committed-artifact).
- **Executed.** Order → `placeInputOrder` → morning `deliverDueInputOrders` → `plant_field` →
  scheduler `applyCropWorkOrderCompletion` → `applyPlantCompletion` (stand with variety) →
  agronomy GDD/quality → harvest completion (`applyHarvestCompletion` → lot + harvest summary) →
  sale path (`settledLotPriceCents`) (source-verified chain across stages 3-6).
- **Effective (accounting).**
  - Cash: debited once at order (prepaid → inventory → `seed` expense at planting); no cash
    debit at planting or delivery (source-verified).
  - Seed premium: intended `premiumPct − earlyDiscountPct` applied to the unit price. For a
    1c/unit seed SKU, `Math.round(1 × 1.06) = 1`, so the full +6% catalog premium (or +12% engine
    premium for `corn-115rm`) is **not charged** (source-verified arithmetic; VS-03).
  - Yield: `corn-115rm` factor 1.06 vs baseline 1.0 is a +6% ceiling, and drought/disease traits
    reweight stress (crop-completion.ts L1077-1099) — a live structural edge if the premium is
    correctly priced (source-verified arithmetic; not a runtime result).
  - Class/stone/compaction/lime: see stage 6; applied once to yield/grade (source-verified).
  - Settlement: payable price is engine-derived and caller prices are ignored/echoed
    (`lat.md/enterprise-economics.md` L39-41; `markets-specialty.ts` L1360-1374) (source-verified
    + committed-artifact).
- **Observable and recoverable.** `get_nav_breakdown`, harvest summary `status`, notices
  (`SEED_REFUGE_SHORTFALL`, `INPUT_ETA_REVISED`, `INPUT_DELIVERY_LATE`) and `ignoredArgs`
  disclose each step; recovery tools are `cancel_input_order`, `relicense_seed`, `order_input`
  (source-verified).
- **Settled and durable.** Ledger postings are once-keyed; `assertStateInvariants` and the
  harvest-summary invariant run on state checks; NAV reads persisted cash/inventory/stands
  (source-verified). One harvest-summary row per field/crop-year aggregates repeats rather than
  duplicating (`lat.md/crops.md` L64-70, committed-artifact).
- **Repeatable and economical.** A second order-to-harvest path is structurally supported by
  new order ids, `ALREADY_CONSUMED` guards and year-bound stamps (source-verified). Crossing a
  year boundary: `remainingSeasonGddForDay`/`maturityDay` wrap on 365, deep compaction carries by
  absolute ordinal, and harvest summaries retain four years (source-verified). **No runtime
  seeded 365-day path was executed**, so "reaches terminal state without harness faults" and
  "is profitable under seed 1" are both **not verifiable** in this audit.

## Finding pointers

- **VS-03 (High)** — the price of the variety edge is not charged on per-seed SKUs; the agent can
  obtain the higher-yield genetics at the base price.
- **VS-01 (Medium)** — no destination-aware ranking and no persisted decision, so the persona's
  "right genetics on the right acres for the destination" is a manual join, not a tool-supported
  decision record.
- **VS-04 (Medium)** — late-season variety sell-out is unreachable, removing a real ordering
  constraint.

## Separation of technical support and economic viability

- **Technical support:** the loop is wired end-to-end; four open findings are localized
  (one economic, two mechanic/decision, one helper drift). No Critical defect, state corruption,
  harness crash or money mint was found by static analysis.
- **Economic viability:** **not established**. Source arithmetic shows a positive structural
  edge (+6% yield at retained price once VS-03 is fixed), but this is not a profit figure. No
  seed-1 run, no generic reference-year result, and no dispatcher probe were used. A future
  runtime audit must run the fixed-seed public dispatcher over 365 days with a clean outcome
  before any profitability verdict is claimed.
