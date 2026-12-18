# Stage 12 — Economics, invariants and repeatability

**Gate:** reconcile a fixed-seed 365-day run through handling, dockage, shrink, grade haircuts, freight and standing effects into `postLedgerEntry`, `scoreFarmRun` and `assertStateInvariants`; repeat a second sale cycle to prove standing, slots and ticket state are durable; prove guard paths fail safely. Report technical support and economic viability separately.

**Assessment: Source-supported; runtime not probed.**

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Handling → ledger | 3¢/bu at haul completion (`crop-haul.ts:555`, debit `storage`/credit `cash`) | source-verified |
| Dockage/shrink/grade → ledger | all ticket lines summed and the net reconciled to posted cash before persisting (`logistics.ts:1890–2026`) | source-verified |
| Freight → ledger | `haul_load` posts debit `marketing`/credit `cash` once (`:1230–1246`) | source-verified |
| Standing price effect → ledger | `applyReputationTermsToSettlement` scales the floored price before `sellSpotLot` (`:1811–1814`) | source-verified |
| `postLedgerEntry` balance/once | `ledger.ts:150` (balance `:187`, monotonic `POST-` id `:250`, once-key dedupe `:477`) | source-verified |
| `scoreFarmRun`/NAV | `scoring.ts#computeNav:1032`, cash/inventory/receivables folds (`:771–811`, `:892–960`), `scoreFarmRun:1291` | source-verified |
| `assertStateInvariants` | `invariants.ts:127`, `assertElevatorSettlements` called at `:169` | source-verified |
| Second-cycle durability | replay key + persisted settlement seam; standing persists in reputation; slots survive refresh via `withFarmSlotReservation`; no code path resets standing on retry | source-verified |
| Guard paths fail safely | stage 11 matrix | source-verified |
| Fixed-seed 365-day terminal run | not executed | not verified (no probe) |
| Entity profitability | not inferred from scripted reference or one seed | not verified |

## Complete trace

- **Public tool/action + schema:** `schedule_delivery`, `haul_load`, `settle_elevator`, `get_elevator_matrix`, `get_nav_breakdown`, `get_reputation`, `get_observation`.
- **Registration / availability predicate:** sale/transport `M/A/E`; reads `*`; horizon enforced by the phase clock (365 days × 4 phases) and dispatcher round budget, not by these tools.
- **Handler:** the sale handler is the single economic choke point; each sale posts once behind the replay guard and reconciles its ticket to cash; no handler writes NAV directly.
- **Engine mutation:** inventory, ledger, finance.cashCents, reputation, `state.elevator.settlements`, scheduled bookings and NPC slot mirrors.
- **Scheduler/Night caller:** `createCompetitorSystem` (slots), `applyHaulWorkOrder` (haul completion/handling), Night finance (receivables/NAV read path); no second sale writer.
- **Persisted state & invariants:** ledger balance, settlement uniqueness, haul receipt uniqueness, reputation bounds, slot id `SLOT-<year>-<day>`.
- **Observation/alert:** matrix preview, receipt echo, NAV breakdown, full-slot and queued-haul alerts.
- **Ledger/NAV settlement:** fully staged above; `scoreFarmRun` reads the posted balances in both holding and liquidation bases.
- **Exact source symbols:** `postLedgerEntry`, `accountBalanceCents`, `sellSpotLot`, `scoreFarmRun`, `computeNav`, `assertStateInvariants`, `elevatorSettlementTicketId`, `persistElevatorSettlement`.

## Technical support vs economic viability

- **Technical support:** source-verified as complete for the elevator sale loop (all seven gates, one posting, reconciliation, idempotency, durable seams). A second cycle is supported by persisted standing/slots/ticket state; guard paths fail safely. Not proven at runtime.
- **Economic viability:** **not verifiable** in a source-only audit. Handling, freight, dockage, shrink, grade haircuts and standing effects are all priced and reach NAV, but no profitability floor for the elevator buyer is computed here and no seed result is claimed. The committed scripted reference and any single seed are excluded as proof.

## Verdict

Source supports repeatable, single-posting settlement and durable standing/slots/tickets; the 365-day terminal run and buyer profitability remain **not verified**. No new finding; ELEV-M2/ELEV-L3 affect preview honesty only and do not corrupt this loop.
