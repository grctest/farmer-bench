# Stage 9 — Settlement and ledger/NAV

Persona: seed `farmbench-audit-baling-2026`, `standard`, default opening, 365-day horizon. **Source-verified**; no runtime probe.

## Gate summary

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | booking creates a payable `scheduled` item |
| Reachable | Pass | Night settlement runs on all farms via the shared night pass |
| Executed | Pass (source) | `settleDueContractorBookings` posts once at due date |
| Effective | Pass | `contractor_expense` debit, `cash` credit, one charge |
| Observable + recoverable | Pass | settlement/expiry notices carry specific codes |
| Settled + durable | Partial | success posts once; fractional `amountCents` crashes Night (CB-01); expiry drops cost (CB-06) |
| Repeatable + economical | Pass (source) | no second charge at a work-order step |

## Evidence matrix

| Claim | Exact source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| `postLedgerEntry` debits `contractor_expense`, credits `cash` | `machinery.ts:1317-1329` (immediate); `coop-system.ts:480-492` (booked); `ledger.ts:59-113` (account 90) | source-verified | Pass |
| Exactly once at `ratePerAcre × acres` | immediate `costCents = ratePerAcre*acres` (`machinery.ts:1213`) posted at 1317; future `lockedCostCents` (`1130`) posted only at `coop-system.ts:480`; no second posting found by grep of `contractor_expense` | source-verified | Pass |
| No work-order step re-charges | appended work order is `complete` (`machinery.ts:1380`) and never re-processed; `scheduler/index.ts:1549-1550` only records orders it progressed | source-verified | Pass |
| `scoreFarmRun` counts expense + real feed in NAV | `scoring.ts:813-853` (`profitCents = terminal.total - opening.total`), `864-882` (`cash`, `inventory`); P&L derives from ledger (`ledger.ts:profitAndLossCents`) | source-verified | Pass |
| +2 honouring applied once | immediate path `machinery.ts:1392-1406`; **future settlement has no `adjustReputation`** (`coop-system.ts:402-515`) | source-verified | **Fail (CB-02)** |
| Recorded-only booking/expense/reputation survive next tick/year | `scheduled`, `ledger`, `reputation` are persisted state (`invariants.ts:831-832`, `reputation.ts:142-150`); `runTick` (`tick.ts:80-106`) runs Night then invariants | source-verified | Pass |
| Integer cents at posting | `ledger.ts:389-408` (`validateEntries` rejects non-safe-integer amounts at 402) | source-verified | **Fail for fractional acres (CB-01)** |

## Full trace

- **Public tool/action + schema:** `hire_contractor` (booking or immediate), `cancel_contractor_booking`, `end_phase` triggers Night settlement.
- **Registration/availability predicate:** `registry.ts:498-517`; phase `M/A/E` for mutation; Night settlement needs no tool call.
- **Handler:** `machinery.ts:1093-1189` (book), `1317-1329` (immediate ledger), `1451-1475` (cancel penalty); `coop-system.ts:402-515` (Night settle).
- **Engine mutation:** ledger posting + cash adjustment; `state.scheduled` item removed at settlement (`coop-system.ts:500`); notice appended (`501-511`).
- **Scheduler/Night caller:** `labor-system.ts:606-611` → `coop-system.ts:402-515`; `runTick` (`tick.ts:80-106`) then `assertStateInvariants` (no try/catch, so a throw from posting propagates — CB-01).
- **Persisted state + invariants:** `ledger.postings`, `finance.cashCents`, `scheduled`, `reputation` persisted; `invariants.ts` checks ledger balance globally (`assertLedgerBalanced`) and scheduled id uniqueness; no booking-amount integer invariant.
- **Observation/alert:** notice codes `CONTRACTOR_BOOKING_SETTLED` / `DEFERRED` / `EXPIRED` (`coop-system.ts:441,471,508`); `observe-views.ts:2372-2384` booking list.
- **Ledger/NAV settlement:** one balanced posting (`contractor_expense`↔`cash`), plus fuel posting for the owned-machine artifact (CB-03); NAV falls with no feed asset — recorded-only economics.
- **Exact source symbols:** as in the matrix. Evidence class **source-verified**; one-posting claim is source-derived from grep of all `contractor_expense` postings, not runtime-probed.

## Stage verdict

Settlement is **source-verified functional for integer-cost bookings**, with three defects: CB-01 (crash), CB-02 (no +2 on honour), CB-06 (expiry loses penalty).
