# Stage 6 — Ticket reconciliation

**Question:** does `buildSettlementTicket` deduct shrink weight and drying cents from the amount actually paid?

## What the source shows

- `src/farmbench/engine/elevator.ts#buildSettlementTicket` (L922–1036) emits named lines: `gross`, optional `certification_premium`, optional `reputation_adjustment`, then deductions `moisture_shrink = −round(shrinkBu × price)`, `drying_charge`, `grade_discount`, `cracked_grain_dockage`, `bin_mixing_dockage`, `mycotoxin_dockage`, `inspection_defect`, `queue_idle`, `handling_fee`, `freight`. `netCents = max(0, gross + deductions)`.
- `settle_elevator` builds the ticket from the raw quote (`ticketPriceCentsPerBu = max(marketPrice, priceBeforeCertification)`) with real `shrinkQuantityBu`, `dryingFeeCents`, `gradeDiscountCents`, dockages and queue cost (`logistics.ts` L1900–2001).
- It then reconciles the ticket net against the **cash actually posted** via `elevator.ts#settlementCashReconciliation` and returns `SETTLEMENT_RECONCILIATION_FAILED` with the unchanged state if they disagree (`logistics.ts` L2007–2026). This is a genuine fail-closed guard.
- The settlement record is persisted by `elevator.ts#persistElevatorSettlement` under the state-derived `elevatorSettlementTicketId`, and a retry returns `ALREADY_SETTLED` before any second ledger write (`logistics.ts` L1433–1465).

## Fixed-seed probes

**A. Real ticket reconciles.** Seed `1`, 1,000 bu corn at 20%: `settle_elevator` returned `OK` with `settlementCents: 337,663`, and cash moved exactly `+337,663` (10,000,000 → 10,337,663). Ticket lines: gross 460,000, moisture shrink −31,050, grade discount −51,288, drying −40,000 (sum with rounding = the posted net). The committed `grade_moisture_settlement` scenario reconciles independently: 100 bu corn at 16%, US No. 2, elevator → committed cash flow `43,691 c`, which is exactly `round(98.65 × 451) − 800`.

**B. The pre-sale matrix does not.** Seed `1`, same 1,000 bu / 20% lot: `get_elevator_matrix` returned `OK` with `settlementCents: 439,000` and lines `gross 469,000`, `drying_charge −30,000` for the top-ranked `coop_contract`. That is **101,337 c (23%) above** the actual elevator settlement. Three causes at `logistics.ts` L873–881:
1. no `shrinkQuantityBu` is passed, although settlement charges 67.5 bu;
2. `gradeDiscountCents` is set to `chosen.discountCents` — the *moisture* discount, not a grade haircut (and it is zero in practice because its seam has no writer), so the 12% high-moisture grade haircut is absent;
3. drying is priced at the catalog midpoint (6 c/bu/point) rather than the 8 charged by `settle_elevator`.

**C. Caller marks cannot move the ticket.** Seed `1`, `settle_elevator` with `priceCentsPerBu: 999,999`, `basisCentsPerBu: 12,345`, `premiumCentsPerBu: 7,777`, `discountCents: 5,555`, `dryingCents: 6,666`: the settlement was byte-identical (`337,663`, `priceCentsPerUnit: 405`) and `ignoredArgs` listed the first three. `discountCents` and `dryingCents` were neither honoured nor echoed on the lot path.

## Verdict

**Reconciles where it matters, misleads where it is read.** The authoritative `settle_elevator` ticket is honest and self-checking. The only pre-sale ticket an agent can read (`get_elevator_matrix`) is not built from the settlement inputs and omits the two largest wet-grain adjustments, so it can read a loss-making sale as profitable.

## Fix

- Replace the matrix ticket at `logistics.ts` L873–881 with a shared `elevatorTicketPreview(state, lot, dest, catalog)` that calls the same shrink/drying/grade resolution as `settle_elevator` (extract `logistics.ts` L1636–1913 into that helper), and delete the `gradeDiscountCents: chosen.discountCents` line.
- In `settle_elevator`, echo `discountCents`/`dryingCents` in `ignoredArgs` when a lot is supplied (or reject them), so the ignored-argument contract holds on every branch.
- Add a probe asserting `get_elevator_matrix.settlementCents` equals `settle_elevator.settlementCents` for the same lot and destination.

## Evidence

Source-verified: `engine/elevator.ts#buildSettlementTicket`, `#settlementCashReconciliation`, `#persistElevatorSettlement`, `#elevatorSettlementTicketId`; `tools/registry/logistics.ts` L873–881, L1433–1465, L1636–2026.
Runtime-probed: seed-1 `settle_elevator`, `get_elevator_matrix`, and the caller-mark probe above.
Committed-artifact: `docs/reference/scripted-year-baseline.json` → `mechanicScenarios[grade_moisture_settlement]` (`targetValueFlowCents: 43,691`).
