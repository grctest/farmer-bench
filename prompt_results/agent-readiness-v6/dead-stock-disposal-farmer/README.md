# Dead-stock and disposal farmer — agent-readiness v6 re-audit

**Overall verdict: Partially functional.**

| Result | Verdict |
|---|---|
| Technical support for the mortality-manager loop | **Partially supported** — deaths enter the movement ledger, both disposal tools charge and record the shared `dispose` duty, Night compounding posts balanced, once-keyed entries and publishes a preview, and deadstock is refused at the livestock sale gate. But the advertised primary disposal path cannot express a method, the observation/inspection surfaces carry wrong or missing enabling tools, and two Night inspection authorities disagree on dead stock. |
| Economic viability of the persona | **Not established at runtime; source arithmetic favours prompt disposal over neglect.** Render = 7,500c, compost = 4,000c (needs fresh bedding ≤30 days), late = +15,000c and −2 health, compounding = 1,500c × 1.5^late capped 30,000c/night plus outbreak and complaint. No 365-day dispatcher run was executed, so seed-1 persona profitability is *not* claimed. |

## Scope and run parameters of the evidence

- **Audit mode:** source-only, current checkout at `/workspace/farmer-bench`. No `bun test`, no check chain, no live model/provider call, and no fixed-seed dispatcher probe (operator withheld authorization). **Runtime behavior was not re-probed.**
- **Seed:** no runtime run; `--seed 1` is the persona's illustrative seed only and is not evidence of an outcome.
- **Ruleset:** `realism_v1` is the sole ruleset (`src/farmbench/engine/run-config.ts#resolveRunConfig` → `rulesetId: 'realism_v1'`); there is no separate `standard` mode. Livestock detail is `individual`.
- **Opening scenario:** canonical `buildStartingState` (`src/farmbench/engine/scenario.ts#buildStartingState`) with realism zones; it does **not** seed `extendedSystems.waste` or `enableDisposalCompounding`.
- **Horizon:** 365 days, 4 phases/day, 1,460 ticks (`src/farmbench/core/calendar.ts`, `src/farmbench/engine/tick.ts`).
- **Evidence labels:** **source-verified** = read at the cited symbol in this checkout; **committed-artifact** = dated JSON shard, a lead only; **historical** = prior audit report, a lead only; **runtime-probed** = none in this audit.

## Stage documents

| # | Stage | Document | Headline | Verdict |
|---|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Deaths, deadline preview and a disposal slice are visible, but the slice names `manage_livestock` (no dispose action). | Partial |
| 2 | Deadlines | [02-deadlines.md](02-deadlines.md) | Severity-scaled 24–72 h deadlines and late fines are live; the preview hard-codes a 2-day compounding deadline instead of the severity-scaled one. | Partial |
| 3 | Method choice | [03-method-choice.md](03-method-choice.md) | Two disposal vocabularies both record the duty; the primary path's provider schema omits `method`, so compost is not selectable there. | Partial |
| 4 | Compounding | [04-compounding.md](04-compounding.md) | Night compounding is live, balanced, capped and once-keyed; the `realism_v1` gate exists only in a stale doc comment. | Works, doc drift |
| 5 | Pathogen risk | [05-pathogen-risk.md](05-pathogen-risk.md) | Method choice feeds disease risk and deadstock is sale-blocked, but the refusal and overdue notices point at non-disposal remedies. | Partial |
| 6 | Inspection | [06-inspection.md](06-inspection.md) | No read-only inspection preview; two Night authorities disagree on dead stock and can post a second notice/liability. | Partial / not fully verifiable at runtime |
| 7 | Profit | [07-profit.md](07-profit.md) | Source arithmetic ranks prompt compost < prompt render < late < neglected; persona profitability unproven without a run. | Partially verifiable |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings, exact file/symbol fixes and regression scenarios, and [verification.md](verification.md) for the source/caller checks performed.

## Resolved since prior audit (do not re-report)

- **DS-01 — resolved.** Both `husbandry_task task=dispose` and `manage_predation action=dispose` now write the shared `dispose` duty: `animal-care.ts#invoke` calls `recordCareTask(..., 'dispose', ...)` and `predation.ts#chooseDisposalMethod` calls `recordDisposalCareTask(...)`; both feed `pairedDisposalClear`. Confirmed at current symbols `src/farmbench/engine/care.ts#recordDisposalCareTask` (`:746`) and `src/farmbench/engine/predation.ts#chooseDisposalMethod` (`:770`).
- **DS-02 — partially resolved.** The `disposal` slice now exists in `buildObservation` with `deadlineHours`, `daysSinceDeath`, `enablingTool`; the residual wrong-tool hint is reported as DS-02 below.
- **DS-03 — not reproducible.** `advanceDisposalCompounding` reads no ruleset; only the `disposalCompoundingNight` doc comment and `lat.md` prose still say "realism-gated". Reported as doc drift (DS-08), not as an open functional defect.
- **DS-04 — still open**, confirmed at its current owners `automation.ts#advanceWasteInspectionNight` and `waste-system.ts#advanceWasteNightTick`.
