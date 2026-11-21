# Stage 7 — Profit

The question is whether a fixed-seed 365-day year rewards a developed crew and punishes unskilled assignment through quality, incidents and payroll, or whether development is cosmetic.

## Intended behavior

`lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` promises that `workerSkillFactor` prices assigned-operator skill into harvest settlement and that certifications gate dangerous work. `lat.md/scoring#NAV and outcomes` defines NAV as the single source of truth, and `README.md:3-7` is candid that the shipped scripted driver is not reliably profitable and the published baseline is evidence, not a profitability claim. `lat.md/agent-readiness#Final remediation pass` records that "profitability floors and fixed-cost/yield calibration" remain open by design/external data.

## What works now

- **Development has real, if modest, settlement effects:**
  - `workerSkillFactor` (`src/farmbench/engine/workforce.ts:511-522`) multiplies the harvest settled-value factor in `src/farmbench/engine/crop-completion.ts:952-960`. Its range is roughly `0.9 + performance*0.1 + min(0.1, (skill-0.5)*0.1)`, so a high-skill, well-coached operator raises the value of a harvest lot by up to ~10% and a poor one lowers it — skill and quality are not cosmetic.
  - Certificates gate `spray` and `haul` work orders (`src/farmbench/engine/scheduler/index.ts:180-221`), so an uncertified crew literally cannot perform those revenue-critical operations; training spend also raises skill, which feeds the same factor.
  - Chore quality (`gradeTaskWork`, `src/farmbench/engine/task-assignments.ts:450-467`) degrades to `poor` for low effective skill or low reliability, and that `workQuality` becomes the rolling performance score and thus settlement — so unskilled assignment is punished through the quality channel.
  - Payroll, workers' comp and late-pay penalties are real Night ledger postings (`lat.md/finance-night#Insurance and payroll`; `src/farmbench/engine/finance/payroll-night.ts`), so an idle or undrilled crew is a genuine cash drain.
- **Probe evidence of real cash consequences:** a developed two-hand crew (skill 0.95/0.9, both certified, a feed roster) with no productive work drove cash to **−2,091,670 c (−$20,916) by day 129** through payroll and overhead before the run shut down, whereas the no-crew seed-1 run finished the full 1460 ticks with **+4,593,345 c cash and NAV 21,178,013 c (~$211,780)**. Crew cost is unambiguously real money, not a no-op.

## What is broken or missing now

- **CD-8 (Info, still-open): development has no demonstrated profitable payoff.** There is no seed-1 365-day crew reference and whole-farm fixed-cost/yield calibration is outstanding (`README.md:3-7`, `lat.md/agent-readiness#Final remediation pass`, `lat.md/validity-evidence#Baselines`; cross-cutting with the large-crew v3 `CF-11`). The settlement levers that development touches are ≤10% multipliers, while household draw, rent and payroll dominate cash; an undeveloped crew is punished, but a developed crew is not proven to clear a profit floor.
- **CD-1 bites here:** because `specialty` is not read anywhere, the persona's headline action (assigning specialties) contributes nothing to the profit path; only raw skill, certificates, coaching and the duty care-ledger stamp do.
- The harvest skill multiplier is applied to `settledValueFactor` (value/grade), not to harvested quantity (`crop-completion.ts:952-970`), so it moves revenue per bushel but not bushels — a competent agent cannot use crew skill to overcome a yield shortfall driven by agronomy/weather.
- No exploit/validity guard specifically proves that "high-skill crew beats low-skill crew" on a fixed seed; there is no crew-efficiency metamorphic relation in `src/farmbench/validity/metamorphic.ts`.

## Exact fixes

1. After external economic calibration, publish a seed-1 365-day crew reference with planted/harvested acreage, operator skill/certs, `workerSkillFactor` actuals, duty completions, `delegationQualityPct` and terminal NAV, as done for the scripted baseline (`docs/reference/scripted-year-baseline.json`).
2. Land CD-1's specialty multiplier fix (`workforce.ts:511-522`) so the persona's core action reaches this profit path; add a metamorphic check in `src/farmbench/validity/metamorphic.ts` asserting a higher settled lot value for a matched high-skill specialist versus an unskilled hand on the same seed.
3. Optionally extend the skill factor to the quantity channel in `crop-completion.ts:962-970` if crew capability is meant to change throughput, not just grade; document the choice in `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`.
