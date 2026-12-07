# Stages 11-12: ledger/NAV settlement, profit & repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime
not re-probed; economics are source-derived, not measured.

## Stage 11 - Ledger, NAV and settlement

| Flow | Symbol | Posting | file:line | Evidence |
|---|---|---|---|---|
| Irrigation energy | `applyIrrigateCompletion` | utilities debit / cash credit, whole cents, once per completion | water-rights.ts:1930-1946 | source-verified |
| Denied irrigation | feasibility reject returns before any ledger write | no posting on rejection | water-rights.ts:655-761; 1929 (`costCents<=0` returns) | source-verified |
| Frost arm | `armFrostProtection` | 18,000 c `crop_protection`/cash via `pay` | water-operations.ts:395-403 | source-verified |
| Winterisation | `createWinteriseIrrigationWorkOrder` | 6,000 c utilities/cash once per crop year | registry-work-orders.ts:2354-2370 | source-verified |
| Night burst | `settleAgronomyCharges` | 65,000 c repairs/cash once, marker-guarded | agronomy-charges.ts:29-60 | source-verified |
| Burst repair | `repair_burst_pipe` | posts only if `!burstCostPosted`, else clears only | infrastructure.ts:634-689 | source-verified |
| Right in NAV | `waterRightCapitalCents` | included in score asset total | scoring.ts:243, 610, 642 | source-verified |

Integer quantities: energy cost is rounded and safe-integer checked
(water-rights.ts:811-814); the right price is rounded and safe-integer checked
(registry/water.ts:296-310).

**Double-charge protection:** the only path that could post the 65,000 c twice is
Night + repair; `burstCostPosted` is set by Night (agronomy.ts:2134) and read by repair
(infrastructure.ts:639), so repair clears without re-posting. Verified.

## Stage 12 - Profit, invariants and repeatability

Source-derived reconciliation of one hazard year (not measured):
- Winterise before day 280: -6,000 c, avoids the burst.
- Skip + cold snap after day 280: -65,000 c burst (posted once), 21 days irrigation
  outage. Asymmetry favours winterising, as documented (water-rights.ts:929-938).
- Frost night: -18,000 c, survival lifted to at most 0.85 (severe) / 0.70.
- Right purchase: `annual_limit_ml*2,500 + max_flow_lpm*100 + field.acres*1,000` per
  year-1.

Yield gained from avoiding frost/stand failure and from avoided burst outage is the
economic counterweight. A single seed cannot establish profitability, and no runtime
run was made; the economic verdict is therefore **not established**, only technically
consistent.

Invariants: `assertStateInvariants` (state/invariants.ts) validates water state; the
burst stamp uses absolute days so it persists across the year boundary
(water-rights.ts:1035-1043). Guard paths fail safely: no right -> `NO_WATER_RIGHT`;
active burst -> `PIPE_BURST_ACTIVE`; already winterised -> `ALREADY_WINTERISED`
(registry-work-orders.ts:2328).

## Stage verdicts
- Stage 11: fully functional.
- Stage 12: technical support **supported**; economics **not established**
  (no runtime run; one seed insufficient).
