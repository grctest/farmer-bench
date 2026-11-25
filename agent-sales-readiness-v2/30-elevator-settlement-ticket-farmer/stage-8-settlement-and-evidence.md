# Stage 8 — Settlement and evidence

A committed seed-1 mechanic scenario proves `settle_elevator` returned `OK`, kept the ledger balanced and produced +43,691c of cash flow. What is missing is a defect-vs-clean counterfactual showing that inspection/mixing/dockage actually changed the ticket, and a runtime probe in this environment.

## What works

- `docs/reference/scripted-year-baseline.json:125-143` records `grade_moisture_settlement` with `settle_elevator OK`, `ledgerBalanced:true`, `targetAccount:'cash'`, `targetValueFlowCents:43691`.
- `:14-44` records the 365-day year: seed 1 −470,673c (`profitable:false`), seeds 2/3 +883,993c / +1,511,275c, with flags verified by `scripts/check-reference-year.ts`. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- The tool result carries a full reconciliation (`grade`, `gradeDiscountCents`, `canonicalGradeHaircutCents`, `extraDockageCents`, `crackedDockageCents`, `moistureSpreadPts`, `binMixingDockageCents`, `priceCentsPerUnit`, `settlementTicket`; `logistics.ts:1305-1330`), so a per-sale artifact could be published without new instrumentation.

## What is broken or missing for an AI agent

- No scenario varies `inspect:true`, moisture spread or cracked pct while holding the lot constant, so no committed evidence shows defects reducing cash. (F-05)
- The scripted driver sells grain with `sell_spot` rather than the elevator ticket (`runner/scripted.ts`), so the yearly baseline does not exercise this path. [[lat.md/agent-readiness#Agent readiness audits#V2 re-analysis (current implemented state)]]
- `README.md:3` and `lat.md/validity-evidence.md:11` quote profits that disagree with the JSON. (F-08)
- Fixed-seed probe unavailable (EIO); no runtime ticket result was captured. (F-07)

## How to fix

1. Add an `elevator_ticket_year` scenario that settles the same lot with `inspect:false` and `inspect:true` on seed 1 and publishes both tickets, cash deltas and NAV.
2. Publish the full settlement reconciliation fields in the reference artifact.
3. Re-pin the profitability prose and retry the probe on a stable filesystem.

## Evidence

`docs/reference/scripted-year-baseline.json:14-44,125-143`; `logistics.ts:1305-1330`; `README.md:3`; `lat.md/validity-evidence.md:11`; `runner/scripted.ts`. Probe unavailable (EIO on `report.ts`/`smoke.ts`).
