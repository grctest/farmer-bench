# Stage 07 — Repair and parts — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts:824,810` | source-verified |
| Express 1.5×; yard half-cash, skill ≥0.5 / 4 crew-h | `machinery.ts:855`; `machinery-repair.ts` | source-verified |
| Paid once; rejected repair debits nothing; no mixing during downtime | `machinery-repair.ts`; `machine-capability.ts` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine`.
- **Registration/availability:** single entry; delivered machine.
- **Handler:** quote from resale basis, cash/crew checks, rejects without debit.
- **Engine mutation:** condition restored, downtime stamp, one ledger post.
- **Scheduler/Night:** downtime advances at Night; mixing blocked.
- **Persisted state/invariants:** one charge per repair.
- **Observation/alert:** specific codes + enabling tools.
- **Ledger/NAV:** cash↔repairs; `repairNetNavCents`.
- **Evidence class:** source-verified.
