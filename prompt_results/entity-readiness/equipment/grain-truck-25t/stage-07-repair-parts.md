# Stage 07 — Repair and parts — Grain truck + trailer

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays:824`, `#repairPartsDelayDays:810` | source-verified |
| Express 1.5×; yard half-cash with skill ≥0.5 / 4 crew-h | `machinery.ts#repairQuoteCents:855`; `machinery-repair.ts` | source-verified |
| NAV debits true cost once | `machinery.ts#repairNetNavCents:912` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine`.
- **Registration/availability:** single entry; delivered machine required.
- **Handler:** quote from resale basis, cash/crew checks, rejects without debit.
- **Engine mutation:** condition restored, downtime stamp, one ledger post.
- **Scheduler/Night:** downtime advances at Night; bound hauls paused.
- **Persisted state/invariants:** one charge per repair.
- **Observation/alert:** specific codes + enabling tools.
- **Ledger/NAV:** cash↔repairs; `repairNetNavCents` matches scored bucket.
- **Evidence class:** source-verified.
