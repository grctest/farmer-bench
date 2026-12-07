# Stage 5 — Night reconciliation

Trace the batched finance settlement and confirm cash still equals the ledger
sum at day close.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Finance Night system runs | Yes | `CANONICAL_SYSTEM_ORDER` includes `finance` (`tick.ts:33-50`) |
| Receivables settle at Night | Yes | `finance/transfers-night.ts:256`; `market-system.ts:1000-1032` |
| Each posting re-balanced | Yes | `postLedgerEntry` calls `assertLedgerBalanced(next)` (`ledger.ts:255`) |
| Hub runs at Night close | Yes | `facade.ts:333-338` |
| Cash equality asserted at day close | Yes | `invariants.ts:1131-1133` |

## Per-stage trace

- **Tool/schema:** `end_phase`/`end_day`.
- **Registration/availability:** always.
- **Handler:** `endPhase`.
- **Engine mutation:** finance system posts settlements.
- **Scheduler/Night caller:** Night settlement batch.
- **Persisted state/invariants:** full hub after the batch.
- **Observation/alert:** day result / notices.
- **Ledger/NAV:** cash and receivables.
- **Source symbol:** `src/farmbench/engine/facade.ts#endPhase`;
  `src/farmbench/engine/finance/transfers-night.ts`.
- **Evidence class:** source-verified.

## What works

Night settlement cannot leave an unbalanced posting (each post checks) and the
whole state is hub-checked at day close, including cash equality.

## What is broken or missing

Nothing for cash equality. The receivables-vs-contract check is absent (F-LC-01).

## How to fix

See F-LC-01.
