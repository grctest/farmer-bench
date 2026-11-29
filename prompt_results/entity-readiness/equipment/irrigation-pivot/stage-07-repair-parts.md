# Stage 07 — Repair and parts — Irrigation pivot

**Stage verdict: Fully functional (source-verified).** Burst pipe is a persisted, repairable consequence.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 2/4 d + parts 0/5/2; −1 express, −1 yard, floor 1 | `machinery.ts:824,810` | source-verified |
| Express 1.5×; yard half-cash, skill ≥0.5 / 4 crew-h | `machinery.ts:855`; `machinery-repair.ts` | source-verified |
| NAV debits true cost once | `machinery.ts#repairNetNavCents:912` | source-verified |
| Burst pipe repair posts engine bill once (`burstCostPosted`) | `infrastructure.ts:547-633`; `water-rights.ts:28-31` | source-verified |

## Complete trace
- **Public tool/action:** `repair_machine`, `repair_burst_pipe`.
- **Registration/availability:** single entries; burst repair requires persisted burst stamp.
- **Handler:** quote from resale basis; burst bill from engine authority; rejects without debit.
- **Engine mutation:** condition restored, `burstUntilDay` cleared, one ledger post.
- **Scheduler/Night:** downtime advances at Night.
- **Persisted state/invariants:** `burstCostPosted` prevents double charge.
- **Observation/alert:** enabling tool `winterise_irrigation` on burst refusal.
- **Ledger/NAV:** cash↔repairs once.
- **Evidence class:** source-verified.
