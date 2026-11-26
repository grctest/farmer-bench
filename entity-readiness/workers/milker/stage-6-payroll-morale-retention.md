# Stage 6 — Payroll, morale and retention

The underlying hired worker is paid from the hired role band with overtime, penalties, comp premium and live morale/resignation; no milker-specific band exists (correct by design).

## Evidence matrix

| Gate | Verdict | Evidence | Evidence class |
|---|---|---|---|
| Exposed | Pass | `hire_worker`, `pay_payroll`, `set_workers_comp`, `promote_worker` single-registered | source-verified |
| Reachable | Pass | `hire_worker` validates role/skill/wage/shift; `pay_payroll` requires wages payable | source-verified |
| Executed | Pass | `updateWorkerDay` → `settleWorkerPay` at Night; `pay_payroll` posts wages and premium | source-verified |
| Effective | Pass | `wagesPayableCents`, cash and comp claims change; morale/resignation and injury are live | source-verified |
| Observable and recoverable | Pass | `PAYROLL_NOW` notice names `pay_payroll`; `CRITICAL_TASK_REVIEW_FAILED` names `verify_task` | source-verified |
| Settled and durable | Pass | Ledger balanced by `postLedgerEntry`; counters survive night/year | source-verified |
| Repeatable and economical | Pass (generic) / Partial (milker-specific) | Repeatable payroll; no milking-hour wage basis | source-verified |

**Stage verdict: Fully functional (for the underlying hired worker).** Verdict does not extend to milker-specific economics.

## Full trace

1. **Public tool/action + exact schema.** `hire_worker` (`tools/registry/labor.ts:100-119`, roles operator/field/livestock/logistics/foreman), `pay_payroll` (`tools/registry/labor-payroll.ts:14-172`, `amountCents`/`amount_cents`), `set_workers_comp` (`:174-231`), `promote_worker` (`labor.ts:440`).
2. **Registration/availability predicate.** Domain `labor`, phase M/A/E; no state predicate; `DRY_RUN_DOMAINS` includes labor (`tool-domains.md:13-17`) so previews run on cloned state.
3. **Handler.** `pay_payroll` reads `wagesPayableCents`, computes covered share from seams' `workersCompCovered` and `lastSettledPayCents`, posts wages and premium, returns `remainingPayableCents` (`labor-payroll.ts:24-169`).
4. **Engine mutation.** `updateWorkerDay` (`labor.ts:82-102`) computes regular + 1.5× overtime pay and fatigue; `settleWorkerPay` (`:125-167`) zeros accrued, records `lastSettledPayCents`, withholds on failed critical review; Night loop adds to `wagesPayable` (`labor-system.ts:696,865-869`).
5. **Scheduler/Night caller.** `createLaborSystem.run` (`labor-system.ts:623-1096`) is the canonical `labor` system in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`); night branch ages payroll deadline (`:920-990`), quotes `payrollPenaltyCents` (`:1006-1009`), posts comp claims (`:921-967`), and runs `runNightDomainPasses` (`:582-614,1069-1071`).
6. **Persisted state + invariants.** `LabourState` (`labor.ts:59-72`) counters, `labourManagement` seam (`:1015-1034`); ledger cash equals `finance.cashCents` at invariant hub (`state/invariants.ts:89`).
7. **Observation/alert.** `PAYROLL_NOW` (`labor-system.ts:993-1005`), `WORKER_QUIT`, `WORKER_COMP_CLAIM` notices; 14-day payable wall in `Observation.cashFlow` (`observe.ts`).
8. **Ledger/NAV settlement.** Wages debit `labor`, premium debit `insurance`, both credit cash (`labor-payroll.ts:89-123`); `workersCompPremiumCents` (`labour-management.ts:747`), `payrollPenaltyCents` (`:731`) quoted at Night and posted by finance (`finance-night.md:13-17`).
9. **Exact source symbols.** `engine/labor.ts:19-72,82-102,125-198`; `engine/labor-system.ts:623-1096`; `engine/labour-management.ts:469,731,747`; `engine/crew-morale.ts:5,12`; `engine/labour-ramp.ts:5`; `tools/registry/labor-payroll.ts:14-232`; `tools/registry/labor.ts:100-119,440`; `engine/crew-morale.ts` re-exported at `labour-management.ts:40-44`; `engine/ledger.ts:132`.
10. **Evidence class.** Source-verified; runtime not re-probed. Quit-on-milking-day leaves the parlor recoverable only in the trivial sense that collect is machine-gated (MK-03); no milking wages are lost because none are booked (MK-02).
