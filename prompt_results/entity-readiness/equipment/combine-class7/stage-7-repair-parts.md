# Stage 7 — Repair and parts — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Quotes, downtime, parts delay, express/yard and NAV charge are caller-proof.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Downtime 2/4 d + parts 0 in stock / 5 peak / 2 otherwise; −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays:824`, `#repairPartsDelayDays:810` | source-verified |
| Express 1.5×; quote from persisted resale | `machinery.ts#repairQuoteCents:855`, `REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| NAV debits true cost once | `machinery.ts#repairNetNavCents:912`; `postLedgerEntry` | source-verified |
| Yard repair needs spare-parts lot + skill ≥0.5 / 4 crew-hours | `tools/registry/machinery-repair.ts` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine` (machineId, conditionGain, express, vendor).
- **Registration/availability:** one repair entry; requires delivered machine.
- **Handler:** computes quote from `resaleValueAtCondition`; checks cash and crew skill; rejects without debit.
- **Engine mutation:** `withRecomputedResale` restores condition; `outOfService`/ready stamp; balanced ledger post.
- **Scheduler/Night:** downtime advances at Night; bound orders paused.
- **Persisted state/invariants:** one charge per repair; condition and NAV recompute together.
- **Observation/alert:** specific rejection codes; `enablingTool: repair_machine`.
- **Ledger/NAV:** cash debit ↔ repairs; `repairNetNavCents` matches scored bucket.
- **Evidence class:** source-verified.
