# Stage 4 — Finance close

## Question

Does `createFinanceSystem` settle only after the labour and delegation passes?

## Intended contract (docs)

`lat.md/finance.md#Night settlement`: "Night finance runs fixed ordered subsystems whose order is hash order… Subsystem order is part of run identity, so reordering requires a golden review." `lat.md/finance-night.md#Insurance and payroll`: premiums bill nightly and settle at year end; payroll penalties accrue for late pay. `lat.md/design-decisions.md#Hash order` and `#Comparability contracts` make order part of run identity.

## What works

- `src/farmbench/engine/finance-system.ts#createFinanceSystem:75-127` is a real composition root with a fixed Night-only body (`:84-87` returns unchanged state outside Night). Its 24 calls run in literal order: complaints → lifecycles → wear → household → insurance billing → **payroll penalty (103)** → insurance settlement → tax → lease → patronage → theft → grants → inspection → disposal → CRP → machinery lease → property tax → upkeep → notices → interest → sweeps → covenants → consults → manure → market rhythm → strip trials (`:98-123`).
- The composer is wired into the canonical tick after labour: `src/farmbench/engine/systems.ts#createStandardSystems:189-198` pushes `createFinanceSystem(...)` last; `src/farmbench/engine/systems.ts#standardSystemNames:124-142` and `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER:18-35` agree (finance 13 vs labor 9). P3 confirms `laborBeforeFinance:true` at runtime.
- `runTick:79-82` calls `assertSameSystemSet` and `validateSystemOrder`; P3 shows a dropped finance system throws `tick systems must match the expected set exactly; missing [finance]` and a swapped set throws `tick systems must follow canonical order`.
- The order has a legitimate second caller, `src/farmbench/runner/detection-sweep.ts#runDetectionSweep:119-121`, which runs only the finance pass with an overridden inspection probability — a targeted probe, not a replacement for the main loop.
- All three finance helpers the focus docs name have live callers in this composer: `insuranceBillingNight` (`finance-system.ts:102`), `insuranceSettlementNight` (`:104`), `payrollPenaltyNight` (`:103`). No named helper is dead.

## What is broken or missing for an AI agent

- **The finance system never sees a review outcome.** Its `FinanceNightContext` (`src/farmbench/engine/finance/night-context.ts`) carries clock/seed/knobs/failure candidates; `payrollPenaltyNight` prices lateness from `wagesPayableCents`/`payrollOverdueDays` only. Even when `advanceDelegationNight` has just failed a critical task, finance settles as if nothing happened (P2: identical cash/nav/penalty). "Settle only after labour" holds positionally, but not as a *dependency on reviewed labour*.
- **No settlement report is agent-visible.** `createFinanceSystem` returns only state; there is no Night-close report of which passes ran, what posted, or why payroll was blocked. P1/P7 find no such tool or observation field. The agent sees the ledger postings indirectly via `get_observation.finance.navCents` and `cashFlow`, not a pass trace.
- **`payrollPenaltyNight` charges a quote that `pay_payroll` never reconciles.** `labor-system.ts:879-887` computes `payrollPenaltyQuoteCents` and explicitly "quotes (never posts) the compounding fine"; the fine is posted in finance from `payrollOverdueDays`. With `payrollDueDay` pinned to the accrual day (stage 1), the payable wall that would justify the fine shows 0. The agent gets a penalty with no visible cause.

## Fix

1. Add a `reviewedTasks`/`failedCriticalCount` input to `FinanceNightContext` populated from the labour result, and have `payrollPenaltyNight` (or a new `failedReviewLiabilityNight`) post a bounded review-failure liability so finance genuinely consumes the reviewed labour output.
2. Return a structured `NightCloseReport` from the finance `run` (pass names, postings, blocked-payroll reasons) and expose it through a read-only tool plus a `nightClose` observation view.
3. Fix the `payrollDueDay` deadline bug (stage 1 Fix 2) so the quoted penalty and the visible payable wall agree.

## Evidence citations

`--seed 1` probes P2, P3, P8 (README table); `src/farmbench/engine/finance-system.ts#createFinanceSystem:75-127`; `src/farmbench/engine/finance/night-context.ts#FinanceNightContext`; `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight:15`; `src/farmbench/engine/labor-system.ts#createLaborSystem:879-887`; `src/farmbench/engine/systems.ts#createStandardSystems:145-200`, `#standardSystemNames:124-142`; `src/farmbench/engine/tick.ts#runTick:72-98`, `#validateSystemOrder:122-141`; `src/farmbench/runner/detection-sweep.ts:119-121`.
