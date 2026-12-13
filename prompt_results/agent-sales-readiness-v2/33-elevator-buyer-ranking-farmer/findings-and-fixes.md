# Findings and fixes - 33 elevator buyer ranking farmer

Severity-ranked, source-verified findings. **No runtime probe was run in this batch.** See [verification.md](verification.md).

Counts: **0 High, 4 Medium, 3 Low, 0 Critical.**

---

## Medium

### N33-01 - Ranked net revenue is not the settlement amount

- **Evidence class:** source-verified (live-caller chain plus arithmetic).
- **Evidence:** `ElevatorBuyerOffer.netRevenueCents = gross(market) + basis + premium − catalog-midpoint drying − transport − queue idle` (`src/farmbench/engine/elevator.ts:644-692`). Settlement uses `settledLotPriceCents` on the grade (bin mixing, inspection), capped by lot value (`src/farmbench/tools/registry/logistics.ts:1738-1791`; `src/farmbench/engine/market-sale-paths.ts:674-709`), then a reputation price multiplier (`market-sale-paths.ts:614-628`), a second terms multiplier (`logistics.ts:1808-1811`), hardcoded 8 c/bu/point drying (`:1655`), shrink (`:1661-1678`), cracked/inspection dockage (`:1812-1816`, `:1871`), and malting/certification stages (`:1821-1870`). The queue idle cost in the offer cannot be charged (deferred gate, `:1618-1632`).
- **Why it matters:** the agent optimizes a number it will never be paid; the ranking can prefer a buyer whose premium is absent from a fresh ranking at settlement (`:1567-1580`).
- **Exact fix:** share one pricing pipeline between `rankHaulDestinations` and `settle_elevator`, or label the ranked figure as a pre-grade estimate and return the realized figure beside it.
- **Positive regression:** matrix `settlementCents` equals the settled cash for the same lot/day and neutral standing.
- **Negative regression:** a caller basis still cannot change the settlement.

### N33-02 - Competitor occupancy is a static catalog share, not a live crowding signal

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `elevatorSlots` sets every slot's `bookedUnits` from `competitorBookedUnits(definition)` = catalog `contractor_capacity_pct` of 5,000, capped at 5,000 (`src/farmbench/engine/competitor-arena.ts:23-31`, `:103-150`). `advanceCompetitorArenaState` updates rival NAV/cash and re-stamps the same slots each day (`:265-334`). Only `ownerId` rotates per slot (`:135-147`). The share is read by `schedule_delivery` (`logistics.ts:1355`) and by the ranking (`:480`, `:495-528`).
- **Why it matters:** a rival "filling capacity" is never an event; the occupancy is constant for the whole season, and per-owner readouts are an artifact of index rotation.
- **Exact fix:** either model competitor elevator bookings as evolving state (consume/release per day) or document the fixed provisional share and stop presenting per-owner booked rows as if they varied.
- **Positive regression:** a competitor gaining activity changes the booked units seen by the gate and the ranking.
- **Negative regression:** the arena's NAV/cash advance stays deterministic.

### N33-03 - Capacity readouts disagree; the ranking can name an unbookable buyer

- **Evidence class:** source-verified (four code paths).
- **Evidence:** `remainingReceivingBu` ignores NPC occupancy and farm reservations (`logistics.ts:154-169`); `get_elevator_slots` ignores farm reservations (`src/farmbench/tools/registry/foundation.ts:998-1011`); observation includes both (`src/farmbench/engine/observe-views.ts:1508-1521`); the gate uses farm + NPC (`logistics.ts:1354-1357`). The ranking filters on the first (`:481-489`).
- **Why it matters:** the top-ranked buyer can return `SLOT_FULL` on booking, so the ranking is not an actionable plan.
- **Exact fix:** one `remainingReceivingBu` authority used by all four, with one decision about whether NPC occupancy is per buyer or shared.
- **Positive regression:** the four readouts agree for one state and match the gate's allowance.
- **Negative regression:** an overbooked day still returns `SLOT_FULL`.

### N33-04 - Basis has three authorities and caller basis is only softly ignored

- **Evidence class:** source-verified (live-caller chain plus scan).
- **Evidence:** basis from raw `counterpartyStanding` (`logistics.ts:362-391`), blended score in `getBuyerStanding` (`src/farmbench/engine/buyer-standing.ts:104-155`) applied as a price multiplier (`market-sale-paths.ts:614-628`), then a terms multiplier (`logistics.ts:1808-1811`). `buyerTermsOverrides` is read (`logistics.ts:343-352`) but never written anywhere in `src/` (reference scan). Caller `basisCentsPerBu` is echoed in `ignoredArgs` (`:1589-1592`, `:2089-2094`) rather than refused with a code.
- **Why it matters:** the persona's "inject a caller basis, then rely on engine basis" test has no single engine basis to rely on, and the rejection is a soft echo.
- **Exact fix:** one standing/basis authority; delete or wire `buyerTermsOverrides`; return a structured ignored-basis code (or document `ignoredArgs` as the contract).
- **Positive regression:** one sale uses exactly one basis, from persisted state.
- **Negative regression:** caller basis never changes cash.

---

## Low

### N33-05 - `selectElevatorBuyer` has no caller

- **Evidence class:** source-verified (scan).
- **Evidence:** `selectElevatorBuyer` (`src/farmbench/engine/elevator.ts:702-717`) is referenced outside its definition only by a type-assertion import in `tests/unit/engine/physical-delivery-hauling.test.ts:133-165`; the sale paths inline their selection (`logistics.ts:865-867`, `:1075-1077`; `markets-tool-sell-spot.ts:321-324`).
- **Why it matters:** a published "select" authority that no path uses.
- **Exact fix:** delete it or route the callers through it.
- **Positive regression:** one function owns buyer selection.
- **Negative regression:** ranking order is unchanged.

### N33-06 - Matrix ticket uses a moisture discount as a grade line

- **Evidence class:** source-verified (live-caller chain).
- **Evidence:** `get_elevator_matrix` passes `gradeDiscountCents: chosen.discountCents` (`logistics.ts:882-890`), where `discountCents` is the moisture discount settlement explicitly does not charge (`src/farmbench/engine/elevator.ts:546-550`, `:636-639`, `:665-667`).
- **Why it matters:** the preview ticket is not comparable with the settlement ticket.
- **Exact fix:** drop the moisture discount line or label it `moisture_discount_preview` and exclude it from `settlementCents`.
- **Positive regression:** the matrix ticket lines match the settle ticket for a dry lot.
- **Negative regression:** the matrix stays read-only.

### N33-07 - No 365-day evidence for the ranking loop

- **Evidence class:** source-verified (checked-in artifact plus script source).
- **Evidence:** `docs/reference/scripted-year-baseline.json` (seed 1, 365 days) asserts no ranking/basis/occupancy behaviour; no mechanic scenario covers ranking; the scripted crop sale passes `scheduleHaul` in a run with no opening elevator (`src/farmbench/runner/scripted.ts:829-834`).
- **Why it matters:** the full-season claim is not regression-protected.
- **Exact fix:** add a scripted ranking scenario with a persisted artifact (rank -> book top buyer -> haul -> settle -> compare cash).
- **Positive regression:** the artifact records the ranked buyer, the delivered buyer and the cash.
- **Negative regression:** existing reference scenarios stay unchanged.
