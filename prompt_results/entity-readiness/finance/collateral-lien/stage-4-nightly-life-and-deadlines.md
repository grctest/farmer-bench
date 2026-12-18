# Stage 4 — Nightly life and deadlines

Verdict: **Fully functional**.

Persona: seed `1`, standard ruleset/opening, 365 days. Evidence: source-verified. No probe.

## What the design says

`lat.md/finance-night.md#Lending and covenants`: `interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`; the covenant pass is last, evaluates `checkLenderCovenants` against `computeNav(next).total`, rolls the line, applies overdraft distress and promotes the failure candidate. `lat.md/finance.md`: breach priced at day 306 with a 7-day cure (due day 313), line defaults only past that day.

## Complete trace

- Public tool/action: none for Night itself; the agent-facing deadline read is `get_lender_status` (`finance.ts:1500`) which publishes `nextCovenantCheckDay: 306`, `nextDue` (`upcomingObligationItems`, line 1755) and `reviewWindowOpen`. `get_upcoming_obligations` names lender/covenant deadlines with enabling tool `get_lender_status` (`finance.ts:274–278`).
- Registration/availability: Night systems are composed, not tools; `src/farmbench/engine/finance-system.ts#createFinanceSystem:130` runs the fixed-order wrappers, installed by `src/farmbench/engine/systems.ts:205`.
- Handler/engine mutation:
  - `src/farmbench/engine/finance/lending-night.ts#covenantsNight:149` calls `checkLenderCovenants(state, clock, computeNav(checked).total)` at `:165`, then `rolloverOperatingLine` (`:166`), `applyOverdraftDistress` (`:167`), promotes `paymentFailureCandidate` when cash < -200,000¢ and debt ≥ operating line (`:169–175`), increments `negativeCashDays`/`insolventDays` (`:176–181`) and calls `recordDetectedExploits` (`:193`).
  - `lender.ts#checkLenderCovenants:1076`: before day 306 it still records breach markers at day 275 (`:1081–1097`) so the rollover sees them; from day 306 it evaluates `covenantResults` (`:1100`), prices unpriced breaches with `covenantRemedy` (`:1144`, waiver fee 25,000¢ × breaches, step-up 1 pt, `cureByDay = 306 + 7 = 313` from `#covenantRemedy:546`), posts a balanced `professional_fees`/`cash` entry (`:1157–1173`), stamps `COVENANT_WAIVER_PREFIX`, `LENDER_CURE_BY_PREFIX` and year breaches (`:1181–1193`), and records `COVENANT_WAIVER` notice (`:1201–1211`). If breaches clear, it removes markers and resets the step-up (`:1109–1127`). Past `cureByDay` with an uncured breach it calls `recordLoanDefaultConsequences` (`:1229`) and stamps `COVENANT_DEFAULT_PREFIX` once (`:1215–1249`).
  - `lender.ts#rolloverOperatingLine:1264` freezes the operating line at day 275 when the package is incomplete or breaches are open.
- Scheduler/Night caller: `finance-system.ts#createFinanceSystem` calls `interestAccrualNight` at `:182` and `covenantsNight` at `:192`; `tick.ts#runTick:83` is the per-tick driver and `assertStateInvariants` runs at `tick.ts:117`.
- Persisted state/invariants: `programsState.applications` (`covenant_breach_open:<year>:<name>`, `covenant_waiver:<year>`, `lender_cure_by:<year>:313`, `covenant_default:<year>`), `programsState.funds.lender_spread_step_up_pts`; `invariants-extra.ts#assertProgramsState` bounds the marker year segment and cure window; `assertStateInvariants` (`invariants.ts:127`).
- Observation/alert: `lenderObservation` (`observe.ts#lenderObservation:3954`) publishes `enforcementActive`, `nextCovenantCheckDay` and the enabling tool; `get_lender_status` publishes the cure-by key via `basis` and `enforcementActive` (`finance.ts:1764–1768`); `COVENANT_WAIVER`/`COVENANT_DEFAULT` notices carry actionable messages.
- Ledger/NAV: waiver fee posts once per breach set and reduces `finance.cashCents` from the ledger balance (`lender.ts:1174–1181`); the covenant check consumes `computeNav(...).total` (`lending-night.ts:165`).

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Nightly covenant pass runs in fixed order | `finance-system.ts#createFinanceSystem:130,192`; `lending-night.ts#covenantsNight:149` | source-verified | pass |
| Day 306 check with 7-day cure and day-313 default gate | `lender.ts#COVENANT_CHECK_DAY:105`, `#covenantRemedy:546`, `checkLenderCovenants:1076,1223` | source-verified | pass |
| Waiver fee posted once, balanced, from state | `lender.ts:1144–1181`; `ledger.ts#postLedgerEntry:150` | source-verified | pass |
| Missed deadline path is non-destructive and remembered | `lender.ts:1215–1250`; `credit.ts#recordLoanDefaultConsequences:667` | source-verified | pass |
| Tick validates state after Night | `tick.ts#runTick:83`, `:117` | source-verified | pass |

## Findings in this stage

None. (The dead `no_collateral_sale_without_consent` writer is a stage-5 gate finding, F-01; its nightly pricing mechanics themselves are live.)
