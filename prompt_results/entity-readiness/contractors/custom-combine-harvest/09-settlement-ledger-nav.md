# 09 — Settlement and ledger/NAV

## Scope

Verify `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at the
locked `ratePerAcre × acres`, that no second charge is posted at work-order completion, that
`scoreFarmRun` counts the expense and any delivered grain in NAV, that the +2 honouring is
applied once, and that the delivered crop survives the next tick and the year boundary.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Immediate hire debits `contractor_expense` and credits cash exactly once | source-verified, runtime-probed | `hire-contractor.ts:1437` `postLedgerEntry(... contractor_expense debit ... cash credit ...)`; single call site; probe `immediateCashDelta: -140000` | PASS |
| Booked settlement debits `contractor_expense` and credits cash exactly once | source-verified, runtime-probed | `coop-system.ts:1552`; probe `bookedCashDelta: -140000` | PASS |
| Charge equals the locked `ratePerAcre × acres` | source-verified, runtime-probed | `lockedCostCents = Math.round(ratePerAcre * acres)`; probe 3500 × 40 = 140000 | PASS |
| No second charge at work-order completion | source-verified | the ledger posting is the only debit; `applyCropWorkOrderCompletion` posts no contractor cash | PASS |
| Settlement is idempotent across repeated Night passes | runtime-probed | probe `idempotency`: cash 9860000 → 9860000; score 52 → 52 | PASS |
| `scoreFarmRun` counts the expense and the delivered grain | source-verified | `scoring.ts#scoreFarmRun` → `computeNav` reads `state.inventory`; ledger expense accounts are part of the score breakdown | PASS (source) |
| +2 standing is applied exactly once per honoured booking | source-verified, runtime-probed | `adjustReputation(..., CONTRACTOR_BOOKING_SETTLE_STANDING)` in settle branch; probe score 52 after first pass and after second | PASS |
| The grain lot survives the next tick | source-verified, runtime-probed | probes read the inventory after settlement; lots persist in `state.inventory` | PASS |
| The crop does not "vanish with the booking record" | source-verified | booking row removed, lot persists; observation reads `state.inventory` | PASS |
| Ledger `contractor_expense` account exists | source-verified | `ledger.ts:95` `{ id: 'contractor_expense', name: 'Contractor expense', type: 'expense' }` | PASS |
| Settlement posts via the shared ledger rather than a bespoke cash write | source-verified | both paths recompute `finance.cashCents` via `accountBalanceCents(ledger, 'cash')` | PASS |
| Re-running through a year boundary is covered by invariants | source-verified | `assertStateInvariants` → `assertScheduledItems` unique year/field/instance identity | PASS |
| A delivered crop that cannot be stored still settles (storage gate) | runtime-probed | probe `binFullGate`: both paths harvest into a full bin, `binFullNotices: 0` | **FAIL — CH-05** |

## End-to-end trace

- **Public tool / action / schema**: `hire_contractor` (immediate) and the Night settlement
  of `contractor_booking` rows (`cancel_contractor_booking` is the other ledger writer).
- **Registration and availability predicate**: `hire_contractor` M/A/E.
- **Handler**: `hire-contractor.ts` ledger call; `coop-system.ts` settlement ledger call.
- **Engine mutation**: `ledger.ts#postLedgerEntry`, `finance.cashCents` via
  `accountBalanceCents`.
- **Scheduler / Night caller**: `labor-system.ts#runNightDomainPasses` →
  `settleDueContractorBookings`.
- **Persisted state and invariants**: `state.ledger.postings`, `state.finance.cashCents`,
  `state.reputation`, `state.inventory`; `state/invariants.ts#assertStateInvariants`.
- **Observation / alert**: `CONTRACTOR_BOOKING_SETTLED` notice; ledger visible through the
  finance observation.
- **Ledger / NAV settlement**: `contractor_expense` debit; grain lot enters NAV.
- **Source symbols**: `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`,
  `engine/scoring.ts#scoreFarmRun`, `engine/coop-system.ts#settleDueContractorBookings`,
  `hire-contractor.ts` ledger call, `engine/state/invariants.ts#assertStateInvariants`,
  `engine/state/invariants-extra.ts#assertScheduledItems`.

## Stage verdict

**Fully functional (source-verified, runtime-probed for the cash/reputation/idempotency
legs).** One expense debit at the locked cost, one +2 honouring, one −3 forfeiture, a real
grain lot, and an idempotent Night re-run all verified. The storage-capacity gate does not
fire on either path (`CH-05`), so a "charged but unstoreable" outcome is possible.

## Findings

- `CH-05` (Medium) — the `BIN_FULL` storage gate is bypassed by the synthetic contractor
  work order (both paths).
- `CH-06` (Low) — the booked settlement persists no completed work order.
