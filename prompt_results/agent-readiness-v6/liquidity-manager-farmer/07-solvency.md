# 07 — Solvency and the 365-day season

## Scope

Whether the recorded 365-day year lets disciplined borrowing and repayment stay solvent and profitable without harness faults or forced terminal failure; separate technical support from persona economics; repeat a second tight-window cycle; verify terminal ledger, both NAV bases, liabilities, bankruptcy classification, and invariants.

> Evidence provenance — audit date 2026-12-29; runtime **not re-probed**. Committed artifact: `docs/reference/scripted-year-baseline.json` — seed `1`/`2`/`3`, rulesetId `realism_v1` (artifact `ruleset: standard`), opening scenario `farm-year-1y`, driver `scripted_farm_year`, horizon 365 days. Claims below are `source-verified` except where marked `committed-artifact`.

## Stage verdict

- **Technical support: yes (source-verified).** A 365-day season can run the full treasury loop: Night finance is registered in the tick systems, both interactive and Night callers exist for every stage, the ledger invariants and terminal gate are wired, and no finance tool emits an unregistered result code.
- **Persona economics: not established.** No fixed-seed dispatcher probe was authorised. The generic committed baseline completed all three seeds but was **not** profitable (`profitCents` negative, `profitable:false`), and it is not the liquidity persona. It must not be read as proof of persona profitability.

## Evidence matrix

| Check | Source | Evidence |
|---|---|---|
| Night finance wired into the season | `engine/systems.ts` builds `createFinanceSystem(...)`; `createFinanceSystem` returns no-op unless `clock.phase === 'night'`, then runs the fixed hash order ending in `covenantsNight` | source-verified |
| 365-day phase clock | `PHASE_CODES` M/A/E/N/R; `isToolAvailableInPhase`; `advanceInteractivePhase`/`advanceSleepDays`; `ANCILLARY...` irrelevant here; 365 days is `DAYS_PER_CROP_YEAR` | source-verified |
| Terminal ledger | `assertLedger` (cash==finance.cash, term loans==ledger.term_loan, debt==operating_loan+accrued_interest, unique posting ids, monotonic sequence) runs in `assertStateInvariants` after every handler and tick | source-verified |
| Both NAV bases | `scoreFarmRun` always computes `openingBases {holding, forced}` and `terminalBases {holding, forced}`; bankruptcy forces the forced basis | source-verified |
| Liabilities | `computeNav`/`assembleNav` subtract liabilities; `covenantInputsFromState` includes `debtCents`+term loans+accrued interest+accounts payable+taxes payable; `get_nav_breakdown` reconciles components to total | source-verified |
| Bankruptcy classification | `bankruptcyReason` fixed order: `loan_default` → `payment_failure_cascade` → `insolvent` (insolventDays ≥ 3) → `persistent_negative_cash` (cash < −200,000¢, debt ≥ line, negativeCashDays ≥ 5) | source-verified |
| Harness faults | `invokeToolCore` classifies thrown errors (`classifyToolError`; harness only for unexpected); unknown handler codes become `HARNESS_ERROR` with a recorded fault; `isKnownToolCode` gate over every emitted code | source-verified |
| Second tight-window cycle | year-stamped keys: `credit_request:<product>:<year>`, `lender_line_limit:<year>:cents`, `lender_filed_day:<year>`, `lender_repaid_full:<year>`, `credit_rating_recovery:<year>`; `rolloverOperatingLine` restores `operating_line_pre_freeze:<year>` on a clean rollover; `refinance_seq` and `emergency_micro_seq` are monotonic; `upcomingObligationItems` scans next-year lease installments and term loans | source-verified |
| Committed baseline | `docs/reference/scripted-year-baseline.json`: seeds 1/2/3, 365 days, all `outcome:'completed'`, `profitable:false`; seed 1 opening NAV 35,110,638¢ → terminal 12,064,668¢ | committed-artifact |

## Source-derived economics (not a runtime claim)

- **Rate stack.** Operating line = `min(8.75%, max(7.75%, 8% + (ratingSpread + stepUp + packageSpread) × standingFactor))` (`operatingLineRateBps` + `CALIBRATED_LENDERS.commercialOperating`). Drawn debt compounds nightly at that rate (`accrueInterest`). A clean full payoff grants +3 lender standing once per year (once per year via `lender_repaid_full:<year>`), and a clean day-306 covenant check with zero line debt restores one rating step for C/D.
- **Caps.** Emergency micro draws are capped at 500,000¢ and cost 8% per 10 days (≈292%/yr), so they are a stop-gap, not working capital. Commercial term products cap at `CREDIT_PRODUCT_CAPS_CENTS` (equipment 100,000,000¢, storage 60,000,000¢…), net of state-derived down payment (15%/20%), with a 150-bps guarantee fee for `government_guaranteed`.
- **Failure exposure.** `serviceDueTermLoans` auto-draws from the operating line before defaulting; a term default sets `defaultedLoanId` and is terminal (`bankruptcyReason`). An uncured covenant breach defaults after day 313. The operating line is due on day 275 and freezes at current debt if the package is incomplete or a breach is open — so the days 275–306 window is the persona's true liquidity stress point.
- **Inconsistency affecting solvency planning.** `project_cash_flow` and the Night term-loan auto-draw use the nominal line rather than the persisted package ceiling / collateral headroom (LM-01, LM-02), so a "covered by line credit" plan can fail at the day-275 rollover or at draw time.
- **Reference baseline.** The generic scripted year (not the liquidity persona) completes without bankruptcy on seeds 1/2/3 but loses NAV. That proves the harness can finish a year; it does not prove this persona can stay solvent and profitable.

## Second-cycle / tight-window checks

- **No duplicate credit per year.** `request_credit`'s `credit_request:<product>:<year>` marker is year-scoped, so a second crop-year application is allowed; the per-product pending-disbursement guard prevents a same-year duplicate.
- **Line rollover restores capacity.** `rolloverOperatingLine` freezes at `min(line, debt)` on a failed rollover and stores `operating_line_pre_freeze:<year>`; a later year with a complete package filed inside a review window and no open breaches restores the pre-freeze line and emits `OPERATING_LINE_RESTORED`.
- **Cross-year dates.** Emergency micro rows roll the crop year and emit `MICRO_LOAN_CROSS_YEAR`; `creditSettlementDay`/`creditYearAndDay` roll correctly; `request_credit` refuses a disbursement beyond the current crop-year cutoff (`LEAD_TIME_EXCEEDS_HORIZON`); `serviceDueTermLoans` compares year+day, not day alone.
- **Named deadlines across the year boundary (gap).** `upcomingNamedDeadlines` (`finance.ts`) filters `dueDay >= state.clock.day && dueDay - state.clock.day <= horizonDays` and does not use `dueYearIndex`; a term loan or contract due in early January of the next crop year is not listed by `get_upcoming_obligations.deadlines` (it is still listed in `items` with its `dueYearIndex`). No separate finding id is assigned; recorded here as a second-cycle observation.

## Findings surfaced

- **LM-01 / LM-02** — projection and Night auto-draw overstate usable line capacity.
- **LM-05 (V34-03)** — payables-only projection cannot model scheduled income across the 365-day season.
- **LM-07** — overdraft distress may never fire for smaller overdrafts.

## Verification limits

No fixed-seed public-dispatcher probe was run (not authorised). Seed 1 is not assumed profitable, and no generic reference-profitability claim is made for this persona. Runtime success is explicitly **not** claimed.

