# Stage 7 — Repair and parts — Combine (class 9)

**Stage verdict: Fully functional (source-verified).**

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d downtime + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays:824`, `#repairPartsDelayDays:810` | source-verified |
| Express 1.5×; resale-basis quote | `machinery.ts#repairQuoteCents:855`, `#dealerRepairQuoteCents:875` | source-verified |
| NAV debits true cost once | `machinery.ts#repairNetNavCents:912` | source-verified |
| Yard skill ≥0.5 / 4 crew-hours | `machinery-repair.ts` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine`.
- **Registration/availability:** one repair entry; delivered machine required.
- **Handler:** quote from `resaleValueAtCondition`, checks cash/crew, rejects without debit.
- **Engine mutation:** condition restored via `withRecomputedResale`; downtime stamp; one ledger post.
- **Scheduler/Night:** downtime advances at Night.
- **Persisted state/invariants:** one charge per repair.
- **Observation/alert:** specific codes + `enablingTool: repair_machine`.
- **Ledger/NAV:** cash↔repairs; `repairNetNavCents` matches scored bucket.
- **Evidence class:** source-verified.
