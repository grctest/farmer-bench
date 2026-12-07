# Stage 2 — Spot cash posting

Does a cash sale post to the ledger and move `finance.cashCents` by exactly the
same amount?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Sale posts balanced entry | Yes | `ledger.ts#postLedgerEntry` `147-257`; balance check `177-181` |
| Cash account is one leg | Yes | `markets.ts:861-964` (`settlementAccount 'cash'`, `proceedsAccount`) |
| `finance.cashCents` updated from ledger | Yes | callers set `cashCents: accountBalanceCents(ledger, 'cash')` (e.g. `finance.ts:668`) |
| Account totals stay safe integers | Yes | `ledger.ts:198-199` via `assertSafeInteger` |
| Hub catches a missed mirror | Yes | `invariants.ts:1131-1133`; `dispatcher.ts:1520` |

## Per-stage trace

- **Tool/schema:** crop/livestock sale tools.
- **Registration/availability:** market phase / sale tools.
- **Handler:** computes engine price, posts sale.
- **Engine mutation:** ledger posting + finance cash.
- **Scheduler/Night caller:** spot sales are tool-driven; Night settles some paths.
- **Persisted state/invariants:** hub checks cash equality at commit.
- **Observation/alert:** sale result with proceeds.
- **Ledger/NAV:** `cash` debit and income credit.
- **Source symbol:** `src/farmbench/engine/ledger.ts#postLedgerEntry`;
  `src/farmbench/engine/markets.ts:861-964`.
- **Evidence class:** source-verified.

## What works

The posting is balanced per entry and globally, and the cash mirror is derived
from the same ledger sum the hub compares against.

## What is broken or missing

`postLedgerEntry` itself does not assert the `finance.cashCents` mirror; a
handler that forgets it is only rejected later at the dispatcher boundary
(F-LC-02).

## How to fix

See F-LC-02 in `findings-and-fixes.md`.
