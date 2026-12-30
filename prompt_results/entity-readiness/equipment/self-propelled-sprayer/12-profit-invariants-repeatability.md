# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year (purchase/lease → fuel → chemical waste → maintenance → repair → lay-up → sale/auction → receivables and NAV); repeat a second season to prove hours/condition/180-day clock persist; prove guard paths fail safely; confirm `assertStateInvariants` and `scoreFarmRun` include the asset and its costs. Report technical support and economic viability separately.

## Evidence matrix

| Trace element | Value (source-verified on 2026-12-29) |
|---|---|
| Horizon | `DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`, `TICKS_PER_CROP_YEAR = 1460`; `advancePhase` rolls day 365 into the next `yearIndex` |
| Tick ordering | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` — scheduler runs before machinery, so a completing spray is followed by the machinery Night pass in the same tick. `runTick` advances the clock first and passes the completed clock to systems |
| Invariant gate | `assertStateInvariants` (full hub) runs from `facade.endPhase` at the Night close (or `validateAlways`) and from `runTick` when `validate` is true; the dispatcher also runs it on post-invoke state (`runner/dispatcher.ts`). Checks unique machine ids, non-negative resale/purchase cost, `outOfService`/`maintenanceScheduled` types, `lastServiceEngineHours` bounds, lay-up structure references, balanced ledger |
| NAV / scoring | `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) → `computeNav` sums `state.machinery.machines[].resaleValueCents` into the `machinery` bucket (`NAV_BUCKET_BASES.machinery = 'basis'`); `forcedLiquidationBreakdown` applies the forced haircut; `scoreFarmRun` includes machinery in holding and forced NAV |
| Asset costs | equipment purchase debit (`equipment`/`cash`), `fuel_expense`, `repairs` (maintenance/repair/over-application waste), `crop_protection` chemical, `depreciation` (tax basis via `recordPurchaseBasis`) |
| Receivables | over-application chemical shortfall becomes `accounts_payable` (`applySprayWorkOrderCore`); auction settlement proceeds are cash (not receivable); `refuel` delivery prepaid lands in `prepaid_expenses` |
| Second-season persistence | `yearIndex` increments at day 365; `calibrationDays` stores absolute `dayOrdinal(yearIndex, day)` (180-day interval spans the year boundary); `engineHours`/`condition`/`odometerKm`/`coldExposureCount` (keyed by `lastColdExposureYearIndex`) persist; `machineryNeglect` and `machineryConditionRepairProjection` read persisted state |
| Guard repetition | the same gates repeat in season two (calibration overdue = `currentOrdinal − lastOrdinal ≥ 180`; 180-day clock spans years) |
| Technical vs economic | technical: all wiring above is live; economic: **not proven** — no fixed-seed run was executed |

## What has NOT been proven

- No fixed-seed (or any) public-dispatcher 365-day run was executed in this audit. There is no runtime-probed evidence that a sprayer year reaches terminal state, that the dispatcher accepts every call, or that the ledger/NAV reconcile to the cent across a full year.
- No profit claim is made. The prompt's price/fuel/waste inputs are recorded, but a net-profit figure would require the run described above.
- Determinism/repeatability across two seasons is a design property (`uniform` seeded draws, canonical hashing) but was not re-probed.

## Gate verdicts

- **Settled/durable**: source-verified — invariants include the asset; scoring includes machinery. No runtime proof.
- **Repeatable/economical**: **not verifiable** without a run.

## Stage verdict

**Not verifiable** (source-only). Technical-support side is strong; economic viability is unverified.

## Findings

- **SP-01 (Medium)** — used equipment NAV basis; a 365-day used-sprayer run would show an immediate balance-sheet loss not explained by the price paid.
- **SP-10 (Low)** — potential double-priced over-application chemical.
- A fixed-seed dispatcher probe is the recommended next step before claiming runtime success.

