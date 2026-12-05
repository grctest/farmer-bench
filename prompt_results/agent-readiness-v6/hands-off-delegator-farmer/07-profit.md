# Stage 7 — Profit (repeatability & settlement)

## Evidence matrix

| Gate | Path | Symbols | Class / verdict |
|---|---|---|---|
| Settled once | Scheduler posts real work-order costs (`postWorkOrderCosts`, `scheduler/index.ts:1865` called `:2299`); delegation helper posts **no** cash (authority proxy only, Stage 4) | `engine/scheduler/index.ts#postWorkOrderCosts`; `engine/workforce.ts#delegatedJobCostCents:65-79` | SV — pass (no double-post by construction in source) |
| Withheld/released wages | Failed critical review escrows pay; owner-ok reopen releases bounded amount to `wagesPayableCents` and reconciles (`delegation.ts:358-401`); Night two-phase payroll in `createLaborSystem` after delegation (`labor-system.ts:952+`) | `engine/labor.ts#failedReviewWithholdingCents`, `#assertWithholdingReconciled` | SV — pass |
| NAV/scoring | `scoreFarmRun` (`engine/scoring.ts`) consumes cash/inventory/herd truth; verification fields feed stewardship signals but scoring deliberately empties verification outcomes for the audit reader (`scoring.ts:955-966`) | SV — debts/wages in NAV via cash/payable; **rankability** severed (H88-01), NAV itself not shown double-counted |
| Durable | `assertDelegationState` in `assertStateInvariants` (`invariants.ts:66,140`); task year/day overdue logic crosses year boundary (`delegation.ts:436-438`: `yearIndex <` current ⇒ overdue) | SV — pass |
| Repeatable | Second delegation/review cycle: seams (`lastScoredTaskId`, `lastScoredHaulId`) are monotonic one-time guards (`worker-performance.ts:250-255,307`); new tasks with larger ids score normally | SV — pass in source; **not runtime-probed** |
| Economical | Calibrated vs blind trust: quality/rework/withholding/urgency-premium mechanisms all priced in source, but no paired fixed-seed counterfactual was run (hard constraint). Generic reference: seeds 1–3 unprofitable, flags recomputed (`README.md:3`) — committed-artifact, different driver/persona | **Not verifiable** |

## Trace

Technical repeatability is source-supported: delegation Night runs before
payroll on both hired and owner-only farms, one-time scoring guards prevent
double-counting, and hierarchy/task invariants are in the hub. Economic
viability is **not established**: the authority proxy (5,000c + 1,800c/acre)
is an approval gate, not a price; actual delegated-job cost emerges from
scheduler fuel/wear/wages; and H88-02 means a trust-calibrated agent may pay
for manager reviews it sought to avoid, while H88-01 means the benchmark
currently does not penalize the blind-trust extreme in ranking. Neither
direction of the profit comparison can be claimed from source alone.

**Stage verdict: Partially functional technically; economic viability
Not verifiable.** Runtime not re-probed (seed 1 proposals in findings only).
