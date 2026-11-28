# Stage 5 — Repair cost

**Verdict: works.** The burst bill is really posted and cash debited through the canonical ledger. **[source-verified]**

**Design intent.** `lat.md/crop-operations.md#Agronomy charge settlement`: burst records are priced at end-of-tick with `postLedgerEntry` debiting `repairs` and crediting `cash`; `lat.md/land-water.md` keeps the 6,000-cent close-out below the 65,000-cent repair.

**Current source trace.**
- `agronomy-charges.ts#settleAgronomyCharges` (11-89) maps each `BurstRepairRecord` to a failed `burstPipeOutcome` (synthesising `winterised:false, overdue:true, coldSnap:true` when the cost is absent), sums via `totalBurstRepairCostCents` (`water-rights.ts:731-738`) and posts a balanced `repairs`/`cash` entry when the list is non-empty; `agronomy.ts` folds `totalChargeCents` into finance/cash.
- `labour-management.ts:301` also references `BURST_PIPE_REPAIR_COST_CENTS` for a `burst_pipe` service kind.
- `tools/registry/infrastructure.ts#repair_burst_pipe` (542-636) re-derives the cost from `burstPipeOutcome` and, when Night already posted (`burstCostPosted === true`), skips the second posting; `settledFrom` reports `'night:burstRepairs'` vs `'burstPipeOutcome.repairCostCents'`.

**Runtime probe.** `BURST_PIPE_REPAIR_COST_CENTS = 65000` read directly; `burstPipeOutcome` returned exactly 65,000 cents (stage 4). **[runtime-probed]**

**What works / gaps.** Single cost authority; no double charge. There is no solvency gate on the Night posting — `postLedgerEntry` can drive cash negative — consistent with other Night charges. **[source-verified]**

**Fix.** None required for agentic readiness. If negative cash must be prevented, route burst settlement through a shared cash-guard helper.
