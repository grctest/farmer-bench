# Stage 7 — Profit and the agent loop

Intended behavior: a fixed-seed 365-day compliance/credit season should be able to net premiums + ecosystem credits + program payments above certification, registry, record-keeping and compliance costs. The benchmark's current position is recorded in `lat.md/agent-readiness.md#Final remediation pass` and `lat.md/validity-evidence.md#Baselines`.

## What works now

The revenue mechanics all settle real cash this pass (seed `1`):

- Certification premium: 9% on a certified sale (`sell_spot` 460c -> 545c effective, stage 4).
- Ecosystem credits: 63,000c cash from one verified 20-acre record (stage 5), with a real 126,000c permanence clawback on cancellation.
- EQIP cost-share: 45,000c receivable booked (plus CSP 24,000c) with disclosed reimbursement math (stage 6).
- Conservation/government programs, acreage reports, and rejection codes are reachable and enforce rules (stage 6).

So the persona-specific revenue levers are no longer no-ops. The loop is coherent enough to execute end-to-end through public tools.

## What is broken or missing now

NEW-17 (High, still-open — external calibration): the strategy is still not profitable on seed 1.

- Seed-1 probe, a full 365-day run with the FSA election but no farming: opening NAV **26,586,000c** -> terminal NAV **22,090,360c** = **-4,495,640c** (about -$44,956). At day 215 NAV was 23,942,410c (-2,643,590c).
- The published reference-year baseline is unprofitable on all three fixed seeds with no profitability floor (`lat.md/validity-evidence.md#Baselines`: the shipped script is profitable on one of three seeds there, and the regenerated reference is unprofitable on all three after the resale/repair basis fix; `scripts/check-reference-year.ts` does not enforce a floor). `lat.md/agent-readiness.md#Final remediation pass` explicitly lists "profitability floors and fixed-cost/yield calibration" as requiring external economic data.
- The compliance/credit income that does work is small relative to farm-wide overhead: 63,000c credits + 45,000c EQIP + a 9% premium on one crop does not offset ~4.5M cents of fixed costs, household draw, rent, insurance and machinery wear over a year.
- Residuals that cap the persona's upside: 5-year credit windfall is still available (stage 5) but unverifiable-with-evidence; FSA PLC paid 0 this seed because the day-215 spot price (400c) exceeded the 370c reference — a price/reference calibration issue, not a harvest void; and the premium is probabilistic rather than record-guaranteed (stage 4).
- The loop is not fully observable: no automatic operations-log entries (stage 3), incomplete named deadlines (stages 1 and 6), and no clawback-liability disclosure (stage 5).

This is a cross-cutting calibration gap, not a locally implementable wiring bug: fixing it requires sourced fixed-cost and yield data and a product decision about a profitability floor.

## Exact fixes

1. External-data task: recalibrate fixed household/rent/insurance costs and realized yields against the calibrated economics in `src/farmbench/engine/calibrated-finance.ts` and `src/farmbench/catalog/economics.ts` so that a well-played seed-1 year clears a published profitability floor. Then extend `scripts/check-reference-year.ts` to enforce that floor, as proposed in `lat.md/validity-evidence.md#Baselines`.
2. Product decision: decide whether the persona's edge should come from larger credit acreage, higher verified rates, or lower compliance overhead; encode the decision in `src/farmbench/catalog/data/ecosystem-markets/programs.json` and `src/farmbench/tools/registry/programs.ts#COST_SHARE_DEFINITIONS` rather than arbitrary constants in handlers.
3. Before calibration, close the observability residuals in stages 1, 3, 5 and 6 so an agent can at least see and avoid the avoidable costs (clawback exposure, unfiled records, missing deadlines).
4. Add a regression probe under `tests/unit/agent-readiness-*` that drives the certification + ecosystem + EQIP + FSA loop for seed `1` and asserts both that each lever posts cash and that the resulting NAV delta is reported (not yet asserted positive, pending the floor decision).
