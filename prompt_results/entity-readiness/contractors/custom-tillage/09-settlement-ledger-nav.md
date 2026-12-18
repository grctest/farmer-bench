# Stage 9 — Settlement and ledger/NAV

**Verdict: Partial.** The posting mechanics are sound (one debit, one credit, no second charge), but the cross-year booking-id defect (CT-08) breaks year-boundary settlement durability for a repeated booking.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 9.1 | `contractor_expense` is a real expense account in the chart of accounts | source-verified | `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` L95 |
| 9.2 | Immediate settlement posts one entry: debit `contractor_expense` (or `structures` for tiling), credit `cash`, amount `round(ratePerAcre × acres)` | source-verified | `hire-contractor.ts` L1211–1226 |
| 9.3 | Booked settlement posts the same entry once from the persisted `amountCents` and then deletes the booking | source-verified | `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` L1414–1454 |
| 9.4 | The completed contractor work order does not trigger a second charge: no settlement consumer prices completed `till` orders, and the only cash writes are the two above | source-verified | `hire-contractor.ts` L1232–1271 (order appended after the ledger); `coop-system.ts` L1414–1437 |
| 9.5 | NAV counts the expense through cash and counts a live booking as an outstanding obligation until Night removes it, so booking → settlement is NAV-neutral except for the field effect | source-verified | `src/farmbench/engine/scoring.ts#outstandingObligationsCents` L1549–1585; `#scoreFarmRun` L1291–1367 |
| 9.6 | The only field-state channels that price into NAV are soil-quality (compaction, deep compaction, stone, N/P/K) and structure/standing-style buckets; residue and organic matter are not NAV buckets | source-verified | `scoring.ts#environmentalQualityBreakdown` L569–755, `SOIL_QUALITY_CENTS_PER_ACRE` L406 |
| 9.7 | Honouring a booking applies +2 standing once; the immediate path applies +2 once per hire | source-verified | `coop-system.ts` L1427–1454; `hire-contractor.ts` L1262–1276 |
| 9.8 | Booking, field effect, expense and reputation are persisted in `state.scheduled`, `state.fields`, `state.ledger`/`finance` and `state.reputation`, and are carried across the year boundary via `dueYearIndex` | source-verified | `record-state.ts#ScheduledItemState` L64–119; `coop-system.ts` L1144–1151; `hire-contractor.ts` L614, L641–644 |
| 9.9 | Invariants validate the persisted booking and the ledger balance after each tick | source-verified | `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` L754–774; `src/farmbench/engine/tick.ts#runTick` L105–119 |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor`; settlement at Night.
- **Registration and availability predicate.** As Stage 1.
- **Handler.** `hireContractorToolEntry.tool.invoke`; `settleDueContractorBookings`.
- **Engine mutation.** Ledger + cash; booking removal; reputation.
- **Scheduler/Night caller.** `runNightDomainPasses` → `settleDueContractorBookings` (`labor-system.ts` L550–555).
- **Persisted state and invariants.** Ledger entries, cash, scheduled items, reputation; validated each tick.
- **Observation/alert.** `CONTRACTOR_BOOKING_SETTLED` notice; ledger and cash readable in finance views.
- **Ledger/NAV.** One debit/credit pair per job; booking liability until settled.
- **Exact source symbol.** `postLedgerEntry`, `accountBalanceCents`, `settleDueContractorBookings`.
- **Evidence class.** source-verified.

## Findings

- **CT-08 (Medium)** cross-year booking-id reuse can strand a booking permanently (detailed in Stage 7).

## Assessment

The double-charge worry is closed: the immediate path posts at hire, the booked path posts at Night, and no other consumer prices a completed contractor till order. NAV is coherent (`cash` falls by the cost, the booking liability disappears), and the booking survives ticks and the year boundary through `dueYearIndex`. The only durability defect is the id/notice collision in CT-08, which belongs to the settlement failure path.
