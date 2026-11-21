# Stage 7 — Profit and the agent loop

This stage answers the persona's final question: can a fixed-seed 365-day year net premiums + credits + program payments above compliance and record-keeping costs, and is the loop usable by an AI agent without hidden knowledge?

## Intended behavior (design docs)

`lat.md/scoring#NAV and outcomes` defines dual-basis NAV and profit; `lat.md/finance.md#Obligations, tax, and bankruptcy` describes the payable wall; `lat.md/validity-evidence#Baselines` warns the published 365-day scripted result is reproducibility evidence, not a profitability guarantee; the root `README.md:3-5` says the shipped driver is "not reliably profitable across fixed seeds."

## What works now (verified, seed 1)

- A full persona season is executable through the public tool surface with `createRun({ seed: '1' })` → `createSession` → 365 days of `invokeTool` calls (three interactive `end_phase` calls plus `end_day` per day), with no provider and no direct engine mutation. Every mutation in the loop (cert application, cert record, log entry, ecosystem enroll/verify/settle, EQIP grant, ARC/PLC election, plant, harvest) returned a real envelope and mutated state.
- Revenue genuinely settles: the injected-lot sale paid a real 12% certified premium (effective price 515c/bu, cash); ecosystem settlement paid 126,000c (probe); EQIP booked a 90,000c receivable due day 50; FSA PLC paid nothing.
- Round budgets are real and published (`PHASE_WINDOWS`: morning 5, afternoon 4, evening 4, night 0; `src/farmbench/engine/clock.ts`), so the loop is bounded and reproducible. `bankruptcyReason` and `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) give the agent an end-of-run signal; the probe completed without bankruptcy.
- Provider schemas for these tools are complete (CE-V, FIXED): `recordId`, `programId`, `practiceVerified`, `filedDocuments`, `answers`, `horizonDays` are in the merged fallback keys, so a strict native caller can express the arguments (the v1 follow-up is closed).

## Seed-1 365-day result

| Metric | Value |
|---|---|
| Opening NAV (holding basis) | 27,486,000c |
| Terminal NAV (holding basis) | 27,486,000c (unchanged in probe; holding basis does not mark revenue to market) |
| `scoreFarmRun` profit | −5,385,072c |
| Opening cash | 10,000,000c |
| Closing cash | ~4,646,297c |
| Certification fees paid | 32,000c (local/CSA only in this run; organic's 120,000c is a sunk loss if filed) |
| Ecosystem registry fee / payment | 14,000c / 126,000c (70 credits) |
| EQIP receivable | 90,000c |
| FSA PLC payment | 0c (`FSA_SPOT_CHECK_FAILED`) |
| Certified sale premium | 12% (`local_csa`); organic 0% |
| Automatic operations-log entries | 0 (`OPSLOG_ACTIONS=[]`) |

The season probe's crop produced a 0-quantity harvest lot (a crop-agronomy/yield issue outside this audit's scope), so it did not book a crop sale; the injected-lot probe isolates the premium. The result is a partial persona policy, not proof that no compliance strategy can ever profit. The cross-cutting reference baseline remains ~−$50k/yr on all seeds with no profitability floor (`implementation-status.md#Remaining work that needs external data or a design decision`), confirming this persona cannot clear a profit gate as shipped.

## What is broken or missing now (current source)

1. **The headline strategy cannot work in one season (CE-1).** Organic is unreachable; the 12% local/CSA premium is a different program the agent must discover out-of-band.
2. **Program income is partly unreachable (CE-2, CE-3, CE-13, CE-14).** PLC election succeeds but payment is withheld on a normal harvest; ARC/PLC stacking is not enforced; EQIP pays half its advertised rate; two disaster programs pay $0.
3. **Compliance costs are certain, returns are conditional.** Certification and registry fees are charged immediately; audit-driven suspensions are probabilistic (`certifications.ts:333-343`), clawback is unenforceable (CE-4), and program payments depend on undocumented timing rules.
4. **No deadline steering (CE-9).** Named deadlines were added (certification expiry, compliance filings) but transition completion, FSA/CRP/disaster days, and ecosystem contract end are still absent from `buildObservation`; the day-1 probe showed `deadlines: []`.
5. **No profitability floor or reference driver for this strategy.** This is a cross-cutting gap; `get_profit_levers` (`src/farmbench/tools/registry/profit-levers.ts`) lists "Apply for a government program" without net-after-fee or attainability guidance.

## Exact fixes

- Deliver CE-1 through CE-7 first; they are the changes that make premiums, credits, and program payments both reachable and trustworthy.
- Extend `get_profit_levers` to report which certified/credit/program revenue is attainable in the remaining horizon and its expected net after fees (including the EQIP half-rate and zero-rate disaster programs).
- Add a reference compliance-season driver (analogous to `scripted_farm_year`) with a documented seed set and a profitability floor so "certified + ecosystem services" is a tested, reproducible strategy rather than an unproven tech tree. This requires the external calibration data noted in `implementation-status.md`.

**Citations:** `lat.md/scoring#NAV and outcomes`, `lat.md/finance.md#Obligations, tax, and bankruptcy`, `lat.md/validity-evidence#Baselines`, `lat.md/tool-catalog.md#Info, compliance, and systems`, `README.md`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries`, `agent-readiness/implementation-status.md`.
