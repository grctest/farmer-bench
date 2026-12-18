# Stage 7 — Profit

**Stage verdict: Not verifiable** for economic viability; **Partially functional** for technical support of settlement and repeatability.

All crew costs and the crew's output effect have live posting/settlement paths in current source, but no fixed-seed 365-day crew run was executed (operator constraint: no tests, no dispatcher probe, no live provider). Source arithmetic can establish cost and multiplier shapes; it cannot establish that a high-skill crew earns a positive margin.

## Public surface and availability

Relevant worker-record tools: `hire_worker` (`labor.ts:314`), `manage_workforce` (`workforce.ts:33`), `train_worker` (`labor-training.ts:22`), `pay_payroll`/`set_workers_comp` (`labor-payroll.ts:19,227`), `delegate_work_order` (`registry/delegation.ts:274`), `verify_task` (`:66`), `get_worker_performance` (`labor-performance.ts:109`). All phase `M/A/E` except the read tools (`*`); `pay_payroll` and `hire_worker` require external labor where gated. **source-verified**.

## Evidence matrix

| Gate | Verdict | Evidence (class) |
|---|---|---|
| Exposed | Pass | all listed tools registered once, provider-visible, correct phase **source-verified** |
| Reachable | Pass | hire needs catalog wage bands and cash; training/cert need cash and employed hand; payroll needs a positive `wagesPayable` bill **source-verified** |
| Executed | Pass | see trace below **source-verified** |
| Effective | Pass (technical) | crew skill/performance/fatigue multiply realized harvest value via `workerSkillFactor` (`crop-completion-harvest.ts:1367-1379`); PPE lowers Night injury hazard (`labour-compliance.ts#ppeHazardFactor:185`, read by `labor-system.ts:287` and `machinery-system.ts:425-426`); certification halves hazard rate (`safety.ts#certifiedRateMultiplier:7`) **source-verified** |
| Observable/recoverable | Pass | `readiness` publishes `payAccruedCents`, `withheldPayCents`; `get_worker_performance` publishes `reviewWithheldCents` with `enablingTool: 'verify_task'`; `get_upcoming_obligations` includes wages payable in the payable wall (`finance.md#Ledger`) **source-verified** |
| Settled/durable | Pass | hiring/training/exam/duty costs post balanced ledger entries and recompute cash from `accountBalanceCents`; Night accrues `wagesPayableCents`; `pay_payroll` is one-shot and clears accrual to prevent a second payable (`labor-payroll.ts:149-207`); NAV includes unsettled wages (`scoring.ts:1554-1584`); ledger `postLedgerEntry` rejects unbalanced postings (`ledger.ts`) **source-verified** |
| Repeatable/economical | **Not verifiable** | no runtime season; source arithmetic below; **CD-09** shows standby wages accrue on weather-paused orders that hold no operator **source-verified** |

## Source-derived economics (no profitability claim)

| Item | Published value / shape | Source |
|---|---|---|
| Hire | 5,000c base, peak surge 1.25–1.4, plus low-reliability upcharge | `labour-management.ts:546-566,671-684` |
| Training | 12,500c per +0.1 skill, cap 2.0 | `labor-training.ts:30` body; `labour-management.ts:508-535` |
| Certification exam | 6,000c, base pass 0.7 scaled by skill/floor, 7-day retry, max 12 attempts | `workforce.ts:59-62,1013-1122` |
| Wages | hourly wage from catalog band (1,500–3,200c/h shape), 1.5× shift cap, overtime multiplier | `labour-management.ts`, `labor.ts#updateWorkerDay` |
| Payroll premium | 6% of covered pay; workers-comp deductible 5,000c per covered claim | `labour-management.ts:578-590` |
| Duty costs | per `CARE_TASK_SPECS` (e.g. vaccinate 5,000c/1h) | `care.ts`, `workforce.ts#pay:319-340` |
| Crew output factor | `(0.9 + performance*0.1 + skillBonus) * (1 - fatigueDebit)`, skillBonus ≤ 0.1, fatigueDebit ≤ 0.2 | `workforce.ts#workerSkillFactor:1190-1208` |
| Wage floor / crew cost scale | 1,500c/h floor; a full 10-hand 8h/day season ≈ 43,800,000c vs ~10,000,000c opening cash | sibling audit LCF-05 (historical, committed baseline `docs/reference/scripted-year-baseline.json`) |

The output multiplier spans roughly 0.8–1.1; reaching the top requires skill 2 and a clean review record, which costs 15 training sessions (18,750c) from a 0.5 start plus exams. Whether that premium covers the wage/comp/training bill on 365 days depends on acreage, yield and price — none of which is established by source alone. **source-verified arithmetic; economic verdict Not verifiable.**

## Trace

- Hire → `hire_worker` posts hiring cost to ledger and writes `workerSeams.reliabilityScore`/`noShowProb`/`workersCompCovered` (`labor.ts:647-752`). Training/exam → `professional_fees`/cash postings. Duty → care expense/cash posting (`workforce.ts#pay`).
- Night → `createLaborSystem` accrues pay to `wagesPayableCents`, quotes late penalty, posts comp claims to insurance/cash (`labor-system.ts:1016-1063`); failed critical review withholds before accrual settles (`:959-983`).
- Payroll → `pay_payroll` debits `labor`, credits `cash`, optionally debits `insurance` for the premium, reduces `wagesPayableCents` and clears per-worker accrual once (`labor-payroll.ts:113-207`).
- Output → work-order completion calls `applyCropWorkOrderCompletion` (`crop-completion.ts:1738-1845`) → `applyHarvestCompletion` in `crop-completion-harvest.ts`, which multiplies realized lot value by `workerSkillFactor(state, order.operatorId)` (`:1379`). **source-verified**.
- Year boundary → `clock.advancePhase` rolls day 365 into the next `yearIndex` (`lat.md/simulation.md#Phase clock`); duty/completion and exam cooldown arithmetic use absolute-day ordinals (`yearIndex*365 + day`), so they survive the boundary. **source-verified**.

## Notes / limitations

- No fixed-seed seed-1 crew reference artifact exists for this persona; the generic reference year and seed-1 baseline are not proof of crew profitability. This is reported separately from technical support per the prompt.
- No test suite, check chain, replay or model provider was invoked; no runtime NAV/terminal state was observed.
