# Stage 7 — Profit (early/late/short/cancelled/compliant orders through harvest, sale, cash and NAV)

**Run context:** source-only re-audit; seed/rulesetId/opening scenario = N/A (no run), horizon = 365 days. Runtime behavior **not re-probed**. All claims **source-verified** unless labelled otherwise.

**Stage verdict: Partially functional; economic viability Not verifiable for this persona from source alone.** The settlement chain is wired: prepaid → inventory → planted stand → harvest → crop-sale gates → cash/NAV, with NAV buckets carrying prepaid and inventory at par. Source-derived arithmetic shows the path is not impossible and that deposits/refunds settle once. But persona profitability cannot be claimed: no run was executed, the 0.9 standing fill changes effective seed cost, and no shock/strike path exists for seed (SS-05). Generic reference profitability is not evidence for this persona.

## Evidence matrix

| Claim | Class | Source evidence | Gate |
|---|---|---|---|
| Early vs late delivery: forward `deliveryDay` and lead days honoured | source-verified | `placeInputOrder:655-906`; forward day rolled into next year when not later than today (`:892-897`); `etaTick` computed (`:996-997`); `deliverDueInputOrders` catches late arrivals with `INPUT_DELIVERY_LATE` (`:1117-1131`) | Executed |
| Short fill: charged only for fulfilled units | source-verified | `grossCostCents = unitPriceCents × fulfillable` (`placeInputOrder:813`), `costCents` (`:830-838`), `PARTIAL_FILL` code (`:977`), `fulfilledQuantity`/`requestedQuantity` (`:1018-1019`) | Effective |
| Cancelled: refund less 10% deposit, standing docked once | source-verified | `cancelInputOrder:396-511`; refund = amount − fee, fee = 10% of amount (`:422-423`, `specialty-contracts.ts:436-445`); `input_supplier_cancelled:<id>` marker (`:454-475`) | Effective / Durable |
| Compliant order: named lot + identity persists to harvest settlement | source-verified | `specialtyIdentity` on scheduled row/ lot (`:867-877, 919, 1110-1112`); `markets-specialty.ts#deriveIdentityRecord` reads `chain.seedLot?.specialtyIdentity` (`:303-354`); `specialtyIdentityGates` (`:1241-1252`) | Effective (advisory for refuge — stage 3) |
| Prepaid and inventory value enter NAV at par | source-verified | `scoring.ts#computeNav` (`:1032-`), `prepaidExpenses` bucket from ledger `prepaid_expenses` + `prepaid_taxes` (`:812-814`), haircut `prepaid:1` (`:1064`), `sums` applied (`:902-984`); inventory bucket from lot values | Settled / Durable |
| Cash/ledger agree after each posting | source-verified | every mutation sets `finance.cashCents = accountBalanceCents(ledger,'cash')` (`placeInputOrder:952/971`, `cancelInputOrder:482`, `deliverDueInputOrders` via ledger, `relicense_seed:585`, `postStewardshipFine:655`); `invariants.ts:250, 1646` checks cash safe-int | Settled |
| One-time seed consumption; no double charge at planting | source-verified | `consumeSeedInventoryForPlantOrder:1489-1548` with `ALREADY_CONSUMED` guard (`:1497`), called once at binding (`registry-work-order-planting.ts:1673`) and scheduler (`:scheduler/index.ts:1448`) | Effective — SS-01 resolved |
| Crop sale gates consume persisted truth | source-verified | `lat.md/tool-catalog.md:80-82`: raw crop lots must use crop-sale channels; `sell_product` pays catalog-derived prices and ignores caller price keys; `settle_elevator` ignores caller price/basis/premium. (Out of persona scope except that a sale must eventually settle.) | Effective (stage boundary) |
| Source arithmetic: seed cost is small relative to opening capital | source-verified | corn seed base 1 cent/seed (`catalog/data/products/seed.json`); ~30,000 seeds/ac → ~30,000c/ac; standard opening cash 10,000,000c (`runner/difficulty.ts` / `run-config.ts` per `lat.md/runner-scripts.md:57`); grain sale returns per-bushel prices. Order of magnitude, not a run. | Not impossible |
| **Gap:** 0.9 standing fill changes effective seed economics | source-verified | to receive N seed units, order N/0.9; unfulfilled units are not charged but also not delivered; quote/order do not publish the factor — SS-08 | Economic caveat |
| **Gap:** no seed shock/strike, so "surviving shocks" has no profit effect | source-verified | SS-05; only the mislabelled standing-driven ETA notice exists | Economic caveat |
| **Not verifiable:** persona profitability over 365 days | source-only | No fixed-seed dispatcher probe authorized; no runtime claim. `README.md:23` scoring is NAV at end of year with holding + liquidation marks; `scoring.ts#scoreFarmRun` computes it, but no run was executed here | **Not verifiable** |

## Complete trace

- **Public tool/action + exact schema.** `order_input` (stage 2), `cancel_input_order`, `plant_field`, `get_nav_breakdown`, `get_balance_sheet`/`get_cash_flow_statement` (`lat.md/tool-catalog.md:52`), `get_observation`/`get_inventory`. All closed schemas validated by `tool-validation.ts#validateToolArgs`.
- **Registration/availability.** Covered in stages 1–6; no additional gate for the settlement reads. `get_nav_breakdown` is phase `*` (`observability.ts`, `lat.md/tool-catalog.md:15`).
- **Handler.** `placeInputOrder`/`cancelInputOrder`/`deliverDueInputOrders`/`consumeSeedInventoryForPlantOrder` mutate state; planting proceeds through `createPlantingWorkOrder` → `maybeActivateCropWorkOrder` (stage 2). Harvest/sale handlers are out of scope except as terminal settlement of the planted crop.
- **Engine mutation.** Prepaid debit at order, inventory debit at delivery, inventory reduction at plant binding, stand development through agronomy, harvest lots, then sale settlement. All single-writer via markers/ids (`PO-` ids from ledger postings length, `input_supplier_cancelled:` marker, `inputMarketSeedConsumption.workOrderIds`).
- **Scheduler/Night caller.** `deliverDueInputOrders` via `market-system.ts:987` (morning); scheduler dispatch at `scheduler/index.ts:1448`; Night finance settles prepaid/inventory/receivables into the NAV basis (`finance.ts`/`scoring.ts`). No runtime probe.
- **Persisted state/invariants.** Ledger postings unique (`invariants.ts:1242`), scheduled ids unique (`:1399`), safe-int cash (`:250, 1646`), inventory values safe/non-negative (`:263`), prepaid/inventory buckets in `scoreFarmRun` (`scoring.ts:1305-1313, 1392`). Snapshot/seal chains are provenance, not re-derived here (out of scope).
- **Observation/alert.** `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_observation` (pendingInputs caveat SS-06), `get_input_market` (shock/ETA caveat SS-05/SS-08).
- **Ledger/NAV settlement.** As in the matrix; `scoring.ts#scoreFarmRun` folds `computeNav` at opening and terminal, holding and forced-liquidation marks (`lat.md/architecture.md:41`); `bankruptcyReason` authoritative. Prepaid/inventory at par means prepaid seed cash is not lost merely by being in transit.
- **Exact source symbols.** `input-market.ts#placeInputOrder`, `#cancelInputOrder`, `#deliverDueInputOrders`, `#consumeSeedInventoryForPlantOrder`, `#seedOrderDepositCents`; `specialty-contracts.ts#seedOrderCancellationFeeCents`, `#SAVED_SEED_PRICE_SHARE` (in input-market), `#SAVED_TRAIT_SEED_FINE_CENTS`; `scoring.ts#computeNav`, `#scoreFarmRun`, `#forcedLiquidationBreakdown`; `ledger.ts#postLedgerEntry`.

## Guard paths and recovery

- Insufficient cash at order → `INSUFFICIENT_FUNDS`/`COD_REQUIRED`; at relicense → `INSUFFICIENT_FUNDS` with `borrow_operating_line`.
- Seed shortage at planting → `INSUFFICIENT_INVENTORY` with `enablingTool: order_input` (`input-market.ts:1462-1469`); recover by ordering and waiting to `etaTick`.
- Cancellation before delivery restores 90% of the prepaid total; the 10% deposit is forfeited by design, not a harness fault.
- No claim of "seed 1 profitability" is made; a fixed-seed 365-day run can reach terminal state in the engine design (`README.md:11-13`), but this audit did not run it.

## Finding pointers

SS-08 (Medium), SS-05 (High), SS-06 (Medium) — see [findings-and-fixes.md](findings-and-fixes.md).
