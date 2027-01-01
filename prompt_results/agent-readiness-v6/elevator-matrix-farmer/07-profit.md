# Stage 7 — Profit, NAV and repeatability

> **Run context:** seed not run; `rulesetId realism_v1`; opening scenario `farm-year-1y` (`configId: standard`); horizon 365 days. Evidence class: `source-verified`; **economic verdict: not re-probed.**

**Stage verdict: Not verifiable (economics).** Technical support is traced and sound enough to support an economy; but no fixed-seed 365-day dispatcher run was performed, so this audit makes **no** claim that the persona turns a profit. Source arithmetic can prove that incentives exist and can flag a defect or impossibility, not that a run ends profitable.

## What the recorded year actually rewards and punishes

| Lever | Mechanism | Direction | Evidence |
|---|---|---|---|
| Net-of-haul destination choice | `rankHaulDestinations` ranks `gross + basis + premium − drying − transport − queueIdle`; `destinationRealizedPriceCents` folds premium/basis into the settled price | Higher net buyer pays more; longer haul costs more | `logistics.ts`, `engine/elevator.ts` |
| Freight (truck-load linear) | `haul_load` debits `marketing` / credits `cash` before the work order completes; `PROVISIONAL_FREIGHT_CENTS_PER_KM × truckLoads` | Cost is real and irreversible on a rejected activation? — no, activation failure returns before the post | `logistics.ts`, `freight.ts`, `crop-haul.ts` |
| Handling | `applyHaulWorkOrder` posts 3 c/bu `storage`/`cash` at completion | Cost | `crop-haul.ts#haulHandlingFeeCents` |
| Drying & shrink | `wetLotSettlementAdjustment` charges catalog midpoint fee and shrinks paid bushels at settlement; `dry_batch` prepaid fees are credited once | Wet grain is worse; pre-drying is neutral-to-better if drydown cost < fee | `market-sale-paths.ts`, `logistics.ts`, `drying.ts` |
| Grade / defects | `effectiveGradeForLot` → `binGradeAfterMixing` → `inspectionDefectReveal` (seeded) → `settledLotPriceCents` grade haircut; cracked/inspection dockage | Lower grade and hidden defects reduce cash | `market-sale-paths.ts` (`GRADE_DISCOUNTS`, `gradeDiscountFromPriceCents`), `elevator.ts` |
| Queue / delay | `elevatorQueueThroughput` (500 bu/h × 10 h) → `queueIdleCostCents` ($45/h) at settlement; a deferred load is refused | Delay is priced | `elevator.ts`, `logistics.ts` |
| Missed window | Night `applyDeliveryWindowMisses` posts 8 c/bu to `losses` and docks standing by 6–15 points | Delay is punished | `market-system.ts`, `direct-channels.ts` |
| Reputation | `getBuyerStanding` score folds sales (+) and misses (−); `reputationPriceMultiplier` moves price ±5% and basis moves 2 c/bu per point | Reliable delivery pays more | `buyer-standing.ts`, `reputation.ts`, `market-sale-paths.ts` |
| Marker / malting / certification | Barley malting/feed settlement; certification premium (fraud-caught withholds); IP premium capped 500 c/bu via specialty path | Quality and compliance pay | `logistics.ts`, `specialty-contracts.ts`, `market-sale-paths.ts` |

## Accounting / NAV trace

- Sale: `sellSpotLot` debits `cash` and credits `crop_sales`; inventory quantity and book value are consumed (`consumeInventoryQuantity`); good will is not capitalised.
- Settlement records: `state.elevator.settlements[]` one row per ticket; `assertElevatorSettlements` enforces unique ids and safe integers.
- End-of-year: `computeNav` sums `state.inventory` at `lot.valueCents` (book) + cash + other buckets, subtracts liabilities; `scoreFarmRun` uses NAV and the forced-liquidation basis; `SCORING_POLICY_HASH` binds the policy. A hauled, unsold lot keeps its carried `valueCents` and therefore its NAV, so the elevator leg does not erase book value; the economic gain or loss is realised on the sale.
- There is no `elevator`-specific NAV exclusion: elevator-held lots are ordinary inventory with `storageStructureId: 'elevator'`.

## Repeatability in source

- `nextDeliveryId` uses `nextMonotonicSequence('DELIVERY-', ...)` and re-scans for collision, so consumed bookings never recycle ids.
- `allocateWorkOrderId(state.workOrders, state.workOrderIdSequence)` is monotonic, so a second haul gets a new order id; `haulReceiptLotId(order.id)` is unique per order.
- `elevatorSettlementTicketId` keys on work order, year, day and lot id; the partial-settlement key appends `-Q<bushels>-N<priorSameDay+1>`, so a second partial of the same size gets a fresh key while a true retry is refused.
- `persistElevatorSettlement` skips an existing ticket id; the invariant rejects duplicate ids.
- A second load to the same buyer is structurally supported: after the first settlement the buyer standing rises, matrix basis rises, the quote is re-read from `state.market`, and a new booking/haul/settle cycle can run.

## Why the persona economics are not verifiable here

1. **No seed run.** The prompt's required 365-day fixed-seed probe was not authorised, so no terminal ledger, inventory, NAV or outcome exists in this audit.
2. **No profit claim from reference artifacts.** `README.md` states scores are per-run seeded attempts; the scenario library's `farm-year-1y` is a regression script, not a profit benchmark for this persona.
3. **Source arithmetic establishes incentives, not outcomes.** Whether a matrix-guided elevator strategy beats the reference depends on seeded prices, weather, moisture and NPC occupancy — all runtime variables.
4. **Open High/Medium defects change the loop materially.** EM-01 lets `sell_spot` skip delivery in the default config, and EM-04 can leave a > 5,000-bu load deferred after freight is paid, so any economic measurement must be made after fixing those.

## Gate checklist

| Gate | Result | Evidence |
|---|---|---|
| Technical support | Partial | The engine posts the intended costs and rewards for every referenced lever; defects EM-01..EM-07 prevent a clean "all gates pass" claim. |
| Terminal ledger/inventory/NAV/invariants | Source-verified | `computeNav`/`scoreFarmRun`, `assertStateInvariants` (`elevator settlements`, inventory, ledger balance); not re-run. |
| Economic viability | Not verifiable | No fixed-seed dispatcher probe; no terminal ledger to read. |
| Repeatable | Source-verified | Monotonic ids, replay key, per-day partial key; second load path exists. |

---

## Post-remediation status (2026-12-31)

All technical defects affecting the loop (EM-01..EM-12) are fixed and unit-test-verified, so technical support is now **fully functional**. Persona economics remain **not verifiable** (no 365-day fixed-seed run).
