# Stage 4 — Settlement

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; no runtime probe.

**Stage verdict: Partially functional.** `settle_elevator` is a well-built, reconciled, replay-safe settlement path; the settlement-outlet parity check fails on the `sell_spot` delivery gate (EM-01) and the settlement-side premium lookup can silently drop basis/premium (EM-05). Everything else in the ticket chain checks out in source.

## Complete trace: `settle_elevator`

| Link | Symbol | Evidence class |
|---|---|---|
| Availability | `logistics.ts#logisticsToolEntries` (`settle_elevator`, order 54, domain `logistics`, phase `M/A/E`); generated schema admits `lot_id`, `quantity`, `quantity_bu`, `ticketId`, `inspect`, `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu`, `dest`, `enforceDelivery` and domain aliases | source-verified |
| No-lot calculator | If no `lotId`/`ticketId`, returns `PREVIEW_ONLY` with `calculator: true`, `previewOnly: true`, no cash/ledger/inventory mutation | source-verified |
| Replay guard | `workOrderId` derived from `L-<order>-ELEV`; `elevatorSettlementTicketId({lotId, yearIndex, day, workOrderId})`; replay matches a persisted `state.elevator.settlements[].ticketId` by derived id **or** echoed `ticketId` → `ALREADY_SETTLED` before any lookup or ledger write | source-verified |
| Lot / gate | `UNKNOWN_LOT`; `assertLotSaleable` (severe moisture → `ELEVATOR_REJECTED` with `enablingTool: manage_storage`, `action: dry_batch`, `targetMoisturePct`; ornamental → bushel-only block); `lienSaleStatusForLot` (pledged lot → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: pay_off_lien`/`release_lien`); `lot.storageStructureId !== 'elevator'` → `NOT_AT_ELEVATOR` (with pending haul order / queue position); `gradedLotSettlementBlock` (shelf life / withdrawal); `lotSettlementGuard` (food-safety hold/quarantine/byproduct) | source-verified |
| Buyer / standing | `dest` = explicit `dest` → lot `buyerId` (set at haul) → `storageStructureId`; `getBuyerStanding(state, dest)`; `buyerStandingBlock` → `BUYER_SUSPENDED` with `enablingTool` | source-verified |
| Price authority | `marketPrice` (state quote) → `rankHaulDestinations` → `destinationRealizedPriceCents` (adds buyer premium + basis) → `settledLotPriceCents({basePriceCentsPerUnit: marketPriceCents, marketPriceCentsPerUnit: marketPriceCents, grade: effectiveGrade, counterpartyScore: buyerScore, deliveryMissPenaltyCents, ...lotQualityPricingInputs})`. Applies grade haircut (`GRADE_DISCOUNTS` / `gradeDiscountFromPriceCents`), crop refusal matrix, barley/dry-bean moisture dock, reputation price multiplier once, storage cap. Caller `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` are never used and are echoed in `ignoredArgs`. | source-verified |
| Grade & defects | `effectiveGradeForLot` → `binGradeAfterMixing(moistureSpreadPts)` → `inspectionDefectReveal` (seeded, runs on every settlement; a revealed defect steps one rung down `BIN_GRADE_LADDER`; `inspect` only surfaces detail and is echoed as ignored); `crackedGrainDockageCents`; `mycotoxinRiskIndex` / `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; `maltingContractClaimStatus` + `maltingBarleySettlementCents` for malting/feed barley; `resolveCertificationSale` premium/fraud gate | source-verified |
| Wet grain | `wetLotSettlementAdjustment` uses catalog `elevator_drying_gate_pct`, drying fee midpoint and `elevator_shrink_pct_per_moisture_point` midpoint; credits `lot.dryingFeePaidCents` once; an outlet without a drying service posts 0 (no invented 8c). Shrink reduces paid bushels. | source-verified |
| Cash posting | `sellSpotLot(state, lot.id, crop, quantity, price, clock, dryingFeeCents, paidQuantity, memo, 'cash', false, priceIsStateDerived=true)` → debit `cash` / credit `crop_sales`, consume lot quantity, then `adjustment = min(extraDockageCents, sale.revenueCents)` (cracked + inspection) posted debit `marketing` / credit `cash`; `recordBuyerSale(state, dest, finalRevenue)`; queue idle cost posted debit `marketing` / credit `cash` | source-verified |
| Ticket reconciliation | `buildSettlementTicket({quantityBu: paidQty, priceCentsPerBu: ticketPrice, certificationPremiumCents, dryingFeeCents, gradeDiscountCents, crackedDockageCents, inspectionDockageCents, queueCostCents})`; `settlementCashReconciliation(ticket, cashPosted)`; any variance returns `SETTLEMENT_RECONCILIATION_FAILED` with **unchanged state** | source-verified |
| Persistence / invariant | `persistElevatorSettlement` writes `state.elevator.settlements[]` (one row per ticket); `state/invariants.ts#assertElevatorSettlements` rejects duplicate ticket ids and invalid dates/amounts; `ticketId` printed to the agent so an echo is an `ALREADY_SETTLED` rejection | source-verified |
| Observation | Notice `INSPECTION_DEFECT` on reveal; `marketRealizedLossObservation` excludes settlement; `settle_elevator` returns full ticket lines and `settlementCents`; settlement receipts appear in `buildSalesObservationSlices` (`settlementReceiptsCents`) | source-verified |
| NAV | `cash` changes via ledger; inventory lot value removed via `consumeInventoryQuantity`; `computeNav` values remaining inventory at `lot.valueCents` (book). No NAV-specific settlement branch. | source-verified |

## Complete trace: `sell_spot` (the spot path)

`sell_spot` (phase `E`) shares `settledLotPriceCents`, wet-lot adjustment, `sellSpotLot`, certification and `recordBuyerSale`. It also applies:
- `bushelOnlyCropBlock` / `bushelOnlyLotBlock`, buyer standing block, lien guard, `lotConsumptionBlock`, `lotSettlementGuard`;
- `spotSaleFrictionCents` (debit `marketing` / credit `cash`) and queue idle cost;
- advice price multiplier inside the published cap (`adviceSalePriceMultiplier`, `ADVICE_SALE_PRICE_CAP_BPS`), with `signalRef` validated and crop-matched before settlement;
- `attemptedSpotPriceArgs`/`attemptedSpotOverrideArgs` — a caller price returns `INVALID_SALE` with `rejectionCode: CALLER_PRICING_IGNORED` and `ignoredArgs`.

### Gate parity findings

- **EM-01 (High).** `sell_spot` computes `enforceDelivery` with its own `hasDeliveryInfrastructure(state)` helper, which does **not** include the `state.configId === 'standard'` arm that `deliveryEnforcementEnabled` (`market-system.ts`) has. At opening `state.elevator` is `undefined` and nothing sets a delivery-enforcement flag, so in the canonical `standard` run `sell_spot` sets `enforceDelivery = false` unless the caller passes `enforceDelivery: true`. A farm-stored lot can then settle with no booking and no haul, and `recordBuyerSale(state, deliveryDest, ...)` writes reputation against `deliveryDest = preflightLot.storageStructureId` (a bin id) or `elevator`. `haul_load`/`settle_elevator` in the same run report `deliveryEnforcementEnabled: true`, so the two crop outlets disagree on the delivery gate.
- **EM-05 (Medium).** settlement recomputes the ranked offer list and drops the destination's premium/basis if the destination is no longer in the filtered list.
- **EM-09 (Low).** the `sell_spot` missed-window branch is dead: `dueDay = state.clock.day`, then `deliveryWindowMissed(dueDay, yearIndex, state.clock.day, yearIndex)` compares a day with itself and is always `false`. Nothing can set `deliveryWindowMissed` to true in `sell_spot`.
- **EM-11 (Low).** `deliveryMissPenaltyCents` returned by `getBuyerStanding` is hard-coded to 0 (`buyer-standing.ts`), so the `settle_elevator` data field `deliveryMissPenaltyCents` is always 0 (the real penalty is a separate Night cash loss plus a standing move).

## Outlet parity matrix (all crop-sale outlets call the shared guards)

| Outlet | `bushelOnly*` | lien (`lienSaleStatusForLot`/`lienSaleGuard`) | graded shelf-life | `lotSettlementGuard` | `settledLotPriceCents` (engine price) | caller price ignored |
|---|---|---|---|---|---|---|
| `settle_elevator` | Yes (`assertLotSaleable`) | Yes | Yes | Yes | Yes | Yes (`ignoredArgs`) |
| `sell_spot` | Yes | Yes (`lienSaleGuard`) | Yes (`lotSettlementGuard`) | Yes | Yes | Yes (`INVALID_SALE`) |
| `settle_specialty_contract` | via specialty gates | Yes | Yes | Yes | Yes | Yes (`ignoredArgs`) |
| `sell_direct` | by channel unit rules | Yes (`lienSaleStatusForLot`) | Yes | Yes | Yes | Yes (price args ignored) |
| `sell_product` (crop redirect) | redirect only | n/a (redirect) | n/a | n/a | n/a | n/a — returns `VALIDATION_ERROR` + `redirect` (`sell_spot`/`settle_elevator` for bushel lots) |
| `deliver_to_coop` | via out gate | Yes | Yes | Yes | Yes | yes |
| `sell_direct` processed finished goods | `finishedGoodSaleGate` | Yes | Yes | Yes | register price | Yes |

Crop redirection is advisory and executes no sale (`market-sale-redirect.ts#cropSaleRedirectFor`): it returns `['sell_spot','settle_elevator']` for bushel sets, `['sell_spot','sell_direct']` otherwise, `NO_SUCH_LOT` for a named missing lot, and `OK` with a redirect even when no lots exist.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | One `settle_elevator` entry, one `sell_spot` entry; schemas admit the handler keys (`quantity_bu`→`quantityBu` via `normalizeToolArgKeys`). |
| Reachable | Pass | `M/A/E`; `settle_elevator` refuses `NOT_AT_ELEVATOR` until a haul completes and names `haul_load`/`activate_work_order`. |
| Executed | Pass | Handler → engine → `sellSpotLot` → ledger; one inventory decrement; idempotent replay detection and settlement invariant. |
| Effective | Pass | Engine price, grade, moisture, shrink, drying, cracked, inspection, mycotoxin/sample, malting and certification all move cash and are reportable. |
| Observable/recoverable | Pass | Full ticket lines reconcile to cash; specific non-destructive rejection codes; `SETTLEMENT_RECONCILIATION_FAILED` rolls back the whole call. |
| Settled & durable | Pass | One ledger posting per settlement, persisted settlement record, duplicate-ticket invariant; survives tick/phase via `state.elevator` and ledger. |
| Repeatable | Pass | Second load / partial settlement produces a new ticket id (partial key includes bushels + per-day index). |

## Source-derived arithmetic check

For a whole-lot elevator settlement with paid bushels `B`, per-bushel check price `p` (after grade/reputation/malting/certification), such that:
`ticketPrice = p + gradeHaircut/B`, `gross = B × ticketPrice = B × p + gradeHaircut`,
`ticket.net = gross + certification − gradeHaircut − drying − cracked − inspection − queue = B × p + certification − drying − cracked − inspection − queue`.
`cashPosted = (B × p − drying) − (cracked + inspection) − queue = B × p − drying − cracked − inspection − queue`. If `certification > 0`, `p` already includes the certification premium (`price` was multiplied by `1 + premiumPct/100` and `certificationPremiumCents` is the delta), so the two agree. This is the reconciliation the handler enforces; a non-zero variance fails closed.

---

## Post-remediation status (2026-12-31)

**Stage verdict: Fully functional.** EM-01 (`sell_spot` shares the run-level delivery gate), EM-05 (booked destination terms survive), EM-09 (dead `sell_spot` miss branch removed) and EM-11 (stale zero penalty field removed) are implemented and unit-test-verified. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).
