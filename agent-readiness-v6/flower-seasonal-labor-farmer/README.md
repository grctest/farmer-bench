# Flower seasonal-labor farmer (peak cutting crew and delivery commitments) — agentic readiness audit (v6)

## Overall verdict

**Not functional.** Hiring, ramp, training, morale, fatigue, PPE, payroll and workers' comp are live generic seams, but there is no flower cutting task, no per-stem/per-bunch labor rate, and no florist delivery commitment tied to a cutting crew. `workerSkillFactor`, `reserveHoursForState` and safety factors reach real state only for supported work orders; no public action binds a cutter to a flower cut. No runtime success claimed.

- **Technical support:** Not functional for flower labor; generic labor seams are partially functional. See Critical FL-01…FL-04.
- **Economic viability:** Not verifiable. No fixed-seed seasonal-crew flower run executed; committed whole-farm baseline is not a crew-flower comparator (`README.md:3`, committed-artifact).

## Scope

`prompts/98-flower-seasonal-labor-farmer.md` §3 stages 1–8: orientation, peak hiring, scheduling cuts, crew development, fatigue/PPE/safety, payroll/compliance, per-cut cost and delivery commitments, profit and repeatability. Dairy herd-work, crop-share and land expansion out of scope except as peak-labor competitors. Seed 1 (header only, **not executed**), `standard` ruleset (`README.md:13`), default opening, 365-day horizon.

## Method and evidence labels

Prompt read in full; all non-test `lat.md/*.md`, `README.md`, `CHANGELOG.md` read before current `src/`; prior audits only as leads. Chain: `TOOL_REGISTRY` → schemas/aliases → availability → validation → `invokeTool` → handler → engine → scheduler/Night → observation → ledger/NAV → invariants, with live-caller searches. Labels: **source-verified**, **committed-artifact**, **historical**. **Nothing runtime-probed**.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 4 | 2 | 1 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Peak hiring | Fully functional | [stage-2-peak-hiring.md](stage-2-peak-hiring.md) |
| 3 Scheduling cuts | Not functional | [stage-3-scheduling-cuts.md](stage-3-scheduling-cuts.md) |
| 4 Crew development | Partially functional | [stage-4-crew-development.md](stage-4-crew-development.md) |
| 5 Fatigue, PPE and safety | Partially functional | [stage-5-fatigue-ppe-and-safety.md](stage-5-fatigue-ppe-and-safety.md) |
| 6 Payroll and compliance | Partially functional | [stage-6-payroll-and-compliance.md](stage-6-payroll-and-compliance.md) |
| 7 Per-cut cost and delivery | Not functional | [stage-7-per-cut-cost-and-delivery.md](stage-7-per-cut-cost-and-delivery.md) |
| 8 Profit and repeatability | Not verifiable | [stage-8-profit-and-repeatability.md](stage-8-profit-and-repeatability.md) |

## Top open issues

1. **FL-01 (Critical):** no flower cutting task or cut work order (`TOOL_REGISTRY:578`, `TOOL_ARG_KEYS_BY_NAME:226`).
2. **FL-02 (Critical):** no per-stem/per-bunch labor rate; `dailyLaborCycle:134` charges daily hours only.
3. **FL-03 (Critical):** no florist delivery commitment tied to a cutting crew (`directCapacityRemaining:47`, `buyerStandingBlock:128`).
4. **FL-04 (Critical):** `workerSkillFactor:1114`/`resignationRisk:12` cannot change cut quality or speed without a cut task.
5. **FL-05 (High):** no cut-count→labor-cost reconciliation or crew-pay NAV line.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
