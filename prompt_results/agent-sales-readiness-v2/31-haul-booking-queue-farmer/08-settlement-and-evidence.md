# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

**Docs:** `lat.md/scoring.md#NAV and outcomes`, `lat.md/finance.md#Final finance parity pass`, `lat.md/marketing-channels.md#Elevator and freight`.

## What works

- **source-verified** `settle_elevator` settles the hauled lot at the engine quote: `settledLotPriceCents` (grade/quality/refusal gate) → `applyReputationTermsToSettlement` → malting and certification stages → `sellSpotLot(..., 'cash', ...)`. Caller `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` are echoed in `ignoredArgs` and never used.
- **source-verified** Cash really moves: `sellSpotLot` posts the crop sale, the grade-dockage and queue-idle adjustments post separately, and the settlement receipt is persisted by `persistElevatorSettlement` under the state-derived `elevatorSettlementTicketId` (lot + year/day + haul order), so a retry returns `ALREADY_SETTLED`. The handler reconciles the printed ticket against the cash actually posted and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` on a variance.
- **probe-verified (P3)** Seed 1 post-miss settlement: `OK`, 791 bu paid 328,265c, ticket `gross 364,651`, `grade_discount −36,386`, `queueCostCents 0`, receipt persisted.
- **probe-verified (P5)** Seed 1: `settle_elevator` with `priceCentsPerBu: 999999` returned `ignoredArgs: ['priceCentsPerBu']` and settled at the engine quote.
- **source-verified** The sale removes inventory and adds cash, so NAV moves by the realized margin; no receivable is created on this path (payment mode is `cash`).

## What is broken or missing

- **probe-verified (P5) / source-verified** Buyer provenance is not enforced at settlement. `settle_elevator` reads `dest = requestedDest || lot.buyerId || ...`; in P5 the lot had been hauled to `processor`, but settling with `dest: 'coop_contract'` succeeded, paid a 9c/bu co-op premium, and recorded the sale against `coop_contract`. The received lot's `buyerId` is only a default, not an authority. The haul work order and the settlement receipt can name different buyers.
- **committed-artifact / source-verified** There is no fixed-seed 365-day evidence for this lens. The only committed full-year artifact is the scripted reference year, whose three seeds are all unprofitable (−23,045,970 / −27,508,202 / −16,597,981 cents per `lat.md/validity-evidence.md`). The scripted driver never books or hauls: at opening `sell_spot` disables delivery enforcement because `hasDeliveryInfrastructure` is false, so `scheduleHaul: true` is a no-op and no `elevator` ticket ever exists; `src/farmbench/runner/scripted-day-loop.ts` has no `haul_load`/`schedule_delivery` call. The reference year therefore says nothing about hauled-grain value.
- **source-verified** The same elevator lot can settle through two different tools with different buyer and queue authorities: `settle_elevator` uses `lot.buyerId` and the unified NPC queue; `sell_spot` uses `rankedDestinations[0]` or `storageStructureId` and a booking-only queue. Neither is the whole truth.
- **source-verified** The `queue_idle` ticket line cannot be non-zero once a settlement succeeds (stage 4), so the ticket's queue evidence is cosmetic.
- **source-verified** A partial `settle_elevator` (`quantityBu` smaller than the lot) consumes the day's ticket id; the remainder cannot settle again on the same day because the replay guard matches the same derived ticket id.
- **not-run** A full 365-day agentic haul season was not executed under the audit's compute constraint. The probes cover a multi-phase booking/haul/completion/miss/settlement slice, not a year.

## Fix

1. Make `lot.buyerId` authoritative at settlement and refuse a `requestedDest` that differs (or require an explicit re-route tool that rewrites the lot's buyer with an audit record).
2. Route `sell_spot` on an elevator lot through the same destination/standing/queue resolver as `settle_elevator`.
3. Add a committed fixed-seed haul-year evidence artifact (or extend the reference year to exercise `schedule_delivery → haul_load → settle_elevator`) so the lens has 365-day proof rather than a one-load probe.
4. Include `quantity` in the settlement ticket id, or remove the partial-settlement argument, so a partial settlement cannot block its remainder.
