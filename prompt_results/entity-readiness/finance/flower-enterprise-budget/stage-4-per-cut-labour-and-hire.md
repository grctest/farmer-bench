# Stage 4 — Per-cut labour and cutter hire

**Stage verdict:** Partially functional. Per-cut crew hours, wage accrual and the owner cash fallback are live and reach the ledger once per cut; flower-cutter machine hire does not reach the budget (FBE-04), and the ledger reader is not year-scoped (FBE-02).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed.

## End-to-end trace

- **Public tool/action & schema:** the cut is a harvest work-order completion (`crop-completion.ts`, `crop-zone-commit.ts`); no dedicated "book flower labour" tool — the gate runs inside settlement. Relevant advisory tool: `get_flower_enterprise_budget`.
- **Registration/availability:** harvest work orders are phase-gated and require a mature stand inside a cut window (`flower-contract.ts#flowerHarvestReady`), a serviceable cooler (`flowerCoolingGate`), an employed worker or owner fallback, and `cut_gloves` PPE.
- **Handler:** `crop-completion.ts:1497` calls `labor.ts#postFlowerCutLabour`, which checks worker employment, PPE, published acre hours (`flowerCutHoursForAcres`) and shift cap, then calls `updateWorkerDay` and records a posting key `${cropId}:${yearIndex}:${cut}[:scope]` with `hours`/`payCents`. Zoned cuts use `crop-zone-commit.ts:709` with a `field:zone` scope.
- **Engine mutation:** employed-worker path accrues `payCents` (settled to wages-payable at Night by `settleWorkerPay`, withheld pay guarded by `assertWithholdingReconciled`); owner fallback posts one `Flower cut labour (${order.id}) ${cropId}` entry debiting `labor` / crediting `cash` (`crop-completion.ts:1688-1704`). `dailyLaborCycle`/`ownerLaborCostCents` exist as helpers (`ownerLaborCostCents` is intentionally 0 — unpriced owner work).
- **Scheduler/Night:** Night wage settlement (`labor.ts#settleWorkerPay`) clears accrued pay; `assertWithholdingReconciled` keeps escrow honest. `advanceFlowerEnterpriseNight` is called from `labor-system.ts#dailyLaborCycle` path (`labor-system.ts:534`).
- **Persisted state/invariants:** `extendedSystems.flowerCutLabour.postings`; `assertExtendedSubSeams` checks unique key, crop, year, cut, worker, hours, payCents.
- **Observation/alert:** `flowerEnterpriseBudget.labourCents` = `labourPostingCents + labourLedgerCents`, with per-line `labourPostingKeys`/`ledgerPostingIds`; observation publishes aggregate `labourCents`.
- **Ledger/NAV settlement:** wage liability and cash credit are single-posting; `labourLedgerPostings` is memo-based and not year-filtered (FBE-02). Leased `flower_cutter` hire (`equipment-acquisition.ts#leaseMachineCostCents`, used by `registry/machinery.ts`) has no `cropId`-scoped flower budget reader (FBE-04).
- **Exact source symbols:** `engine/labor.ts#postFlowerCutLabour/#settleWorkerPay/#ownerLaborCostCents/#assertWithholdingReconciled`, `engine/labor-system.ts#dailyLaborCycle`, `engine/crop-completion.ts:1497,1688`, `engine/crop-zone-commit.ts:709`, `engine/equipment-acquisition.ts#leaseMachineCostCents`, `flower-enterprise.ts#labourLedgerPostings/#flowerEnterpriseBudget`.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Crew hours booked once per crop-year-cut, zoned scopes distinct | `labor.ts#postFlowerCutLabour`, `flowerCutPostingKey` | source-verified |
| No worker/PPE/shift capacity blocks the cut | `crop-completion.ts:1509-1541` | source-verified |
| Wage liability settles at Night, withholding reconciled | `labor.ts#settleWorkerPay/#assertWithholdingReconciled` | source-verified |
| Owner fallback posts one cash labour entry | `crop-completion.ts:1688-1704` | source-verified |
| Budget reads both labour seams | `flower-enterprise.ts:817-841` | source-verified |
| Ledger reader not year-scoped | `labourLedgerPostings(state, cropId)` | source-verified (FBE-02) |
| Cutter hire absent from cost stack | `FlowerCostProvenance.line`, `leaseMachineCostCents` call sites | source-verified (FBE-04) |

**Gates:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective ✓ · Observable ✓ · Settled ⚠ (FBE-02) · Repeatable ✓.
