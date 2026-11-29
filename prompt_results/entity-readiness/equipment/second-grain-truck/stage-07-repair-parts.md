# Stage 07 — Repair and parts — Second grain truck

**Stage verdict: Fully functional (source-verified).** Correct unit charged once.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts:824,810` | source-verified |
| Express 1.5×; yard half-cash, skill ≥0.5 / 4 crew-h | `machinery.ts:855`; `machinery-repair.ts` | source-verified |
| NAV debits true cost once against correct truck | `machinery.ts#repairNetNavCents:912` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine` with second-truck ID.
- **Registration/availability:** single entry; delivered machine.
- **Handler:** quote from the named unit's resale basis; rejects without debit.
- **Engine mutation:** condition restored on that unit; downtime stamp; one ledger post.
- **Scheduler/Night:** downtime advances at Night; only its orders paused.
- **Persisted state/invariants:** one charge per repair on the correct ID.
- **Observation/alert:** specific codes + enabling tools.
- **Ledger/NAV:** cash↔repairs; `repairNetNavCents` matches scored bucket.
- **Evidence class:** source-verified.
