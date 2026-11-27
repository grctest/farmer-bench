# Stage 5 — Repair cost

**Verdict: Works.** The burst bill is really posted and cash is debited through the canonical ledger.

**Design intent.** `lat.md/crop-operations.md#Agronomy charge settlement`: burst records are priced at end-of-tick with `postLedgerEntry` debiting `repairs` and crediting `cash`; `lat.md/land-water.md` keeps the 6,000-cent close-out below the 65,000-cent repair.

**Source-verified trace (S).**
- `agronomy-charges.ts#settleAgronomyCharges` (`:11-88`) maps each `BurstRepairRecord` to a failed `burstPipeOutcome` (synthesising `winterised:false, overdue:true, coldSnap:true` when a cost is missing), sums with `totalBurstRepairCostCents` (`water-rights.ts:731-738`), and posts a balanced `repairs`/`cash` entry when the list is non-empty. `agronomy.ts:1617-1622` calls it with the Night records and folds `totalChargeCents` into finance/cash.
- `runner/lifecycle-drivers-environmental.ts#...` and `labour-management.ts:301` also reference `BURST_PIPE_REPAIR_COST_CENTS` for a `burst_pipe` service kind.
- `tools/registry/infrastructure.ts#repair_burst_pipe` (`:542-636`) re-derives the cost from `burstPipeOutcome` and, when the Night already posted (`burstCostPosted === true`), skips the second ledger posting; `settledFrom` reports `'night:burstRepairs'` vs `'burstPipeOutcome.repairCostCents'`.

**Runtime probe (R).** `totalBurstRepairCostCents` not separately probed, but `burstPipeOutcome` returned exactly `65000` cents, and `BURST_PIPE_REPAIR_COST_CENTS = 65000`, `BURST_REPAIR_WINDOW_DAYS = 21` were read directly.

**What works / gaps.** Single cost authority; no double charge. Nuance: `chargeGreenhouseEnergy`-style cash checks are absent for the Night burst posting — `postLedgerEntry` can drive cash negative (balanced entry, no solvency gate). That is consistent with other Night charges but means an insolvent farm still inherits the bill.

**Fix.** None required for agentic readiness. If negative cash must be prevented, route burst settlement through a common cash-guard helper (Low: `agronomy-charges.ts#settleAgronomyCharges`).
