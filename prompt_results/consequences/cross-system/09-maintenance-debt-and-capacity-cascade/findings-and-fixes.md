# Findings and fixes

Fresh source-only analysis of upkeep debt and capacity cascade. Prior reports treated as historical leads.

## 09-F1 — Dual-hook repair completion lacks one shared exactly-once marker

Severity: Medium

Exact file/symbol: `src/farmbench/engine/shop.ts#completeRepairJob`

Caller chain and gap: Repair completes through the public repair tool (machinery-repair registry, repairMachine mutation) and through the shop job path (openRepairJob, completeRepairJob). Each path is individually bounded, but no single shared idempotency key spanning both completion hooks was verified, unlike the custom-work completion key pattern.

Ledger/NAV effect: Risk is double-posted repair cash or double-applied condition gain on retry across hooks; NAV would then compound.

Fix: Introduce a repair completion key per machine plus job id with an isRepairSettled guard consulted by both completion paths before posting cash or condition gain.

Positive regression: Complete the same repair twice via tool then shop hook; second attempt is rejected, cash posts once, condition gains once.

Negative regression: Force breakdown then run both completions under replay; ledger stays balanced and NAV matches single-repair expectation.

## 09-F2 — Cold-exposure comparator lives beside the loss factor, not as a notice

Severity: Low

Exact file/symbol: `src/farmbench/engine/machinery.ts#machineColdExposureLossPct`

Caller chain and gap: Cold loss is computed from temperature plus coldStartFailureRisk, and lay-up eligibility is gated nearby, but no explicit laid-up-versus-exposed comparator notice was verified, so the agent sees the loss without a side-by-side avoided-cost figure.

Ledger/NAV effect: No mis-settlement; purely an observability economy gap for the lay-up decision.

Fix: Emit a comparator notice beside the loss factor showing exposed loss versus laid-up baseline for the same machine and night.

Positive regression: Lay up before a freezing night; notice shows zero exposure loss versus projected exposed loss.

Negative regression: Leave the unit exposed; loss posts and the comparator shows the paid lay-up would have avoided it.

## Resolved since prior audit

### 09-F1 (prior) Grounded units excluded from capacity — resolved

Resolved. src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState now filters on machineGrounded before the DEFAULT_CAPACITY_RESOURCES floor, with the same predicate enforced in scheduler/index.ts resume paths and machine-capability gating. No phantom replacement slot.

### 09-F2 (prior) Upkeep-debt accrual bound — resolved

Resolved. src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP caps accrual at 53 weeks per year, applied inside applyUpkeepDeferredAccrual on the Night obligations path.

### 09-F5 (prior) Service-distance clock explicit — resolved

Resolved. src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM (500 km) sits beside MACHINE_SERVICE_INTERVAL_HOURS (100 h), both consumed by machineHoursUntilService and machineServiceOverdue and surfaced via shop maintenanceDue.

## Verified as current (not findings)

- Grounded exclusion with no phantom slot — `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`

- Year-capped upkeep accrual on Night path — `src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`

- Bounded repair with net-NAV honesty — `src/farmbench/engine/machinery.ts#repairNetNavCents`

- Resale from residual condition — `src/farmbench/engine/machinery.ts#machineSaleQuoteCents`

- Collateral lien guard on sale — `src/farmbench/engine/lender.ts#lienSaleGuard`

- Single terminal cancel kind — `src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`

- Custom-work exactly-once key — `src/farmbench/engine/finance.ts#isCustomWorkSettled`
