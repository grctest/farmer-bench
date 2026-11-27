# Stage 7 — Consistency probe

## Question

Do snapshot, dispatcher, scoring, observation and the surviving read tools agree on the frozen terminal outcome — and if not, where exactly do they diverge?

## Intended contract (docs)

`lat.md/scoring.md#NAV and outcomes:5` requires one dual-basis contract so "snapshots, drivers, and leaderboards cannot silently disagree." `lat.md/finance.md#Obligations, tax, and bankruptcy:35` says `bankruptcyReason` is shared by snapshots, dispatcher and scoring. `lat.md/state-model.md#NAV views` and `lat.md/design-decisions.md#Immutable state` say state-level NAV wrappers fold through scoring.

## Cross-surface matrix (`--seed 1`, four fixtures)

| Reason | `bankruptcyReason` | snapshot `navCents`/basis | scoring `outcome`/terminal | dispatcher non-read calls | `get_observation` NAV | `get_lender_status` NAV |
|---|---|---|---|---|---|---|
| `loan_default` | `loan_default` | 16268100 / forced | bankrupt / 16268100 | all `BANKRUPT` | 16268100 | **21166000** |
| `payment_failure_cascade` | `payment_failure_cascade` | 16268100 / forced | bankrupt / 16268100 | all `BANKRUPT` | 16268100 | **21166000** |
| `insolvent` | `insolvent` | 16268100 / forced | bankrupt / 16268100 | all `BANKRUPT` | 16268100 | **21166000** |
| `persistent_negative_cash` | `persistent_negative_cash` | 5568100 / forced | bankrupt / 5568100 | all `BANKRUPT` | 5568100 | **10466000** |

Settlement/clock calls checked per row: `order_input`, `pay_payroll`, `borrow_operating_line`, `buy_land`, `sell_product`, `sell_bulk_lot`, `sell_spot`, `end_phase`, `end_day`; every one returned `BANKRUPT` with state hash, cash, ledger postings and ticks unchanged. `get_observation` and `get_lender_status` returned `OK`. `invokeBatch` returned `['OK','BANKRUPT']`; `invokeDirectTool` returned `BANKRUPT`; `endPhase` left the state hash unchanged; `advanceSleepDays` returned `wakeReason.bankrupt`.

## What works

Four independent terminal predicates converge on one answer: `bankruptcyReason` (scoring), `isBankrupt` (facade/dispatcher/phase-advance/observe), `scoreFarmRun` (outcome + basis) and `navSnapshot`/`snapshot` (persisted basis). The frozen NAV number is identical on snapshot, envelope, observation and score in all four cases. The direct and batch execution paths use the same guard, so there is no path that keeps settling.

## What is broken or missing for an AI agent

- **One live read surfaces a different basis.** `get_lender_status` reports the holding NAV because `tools/registry/finance.ts:980` calls `computeNav` directly. The divergence is largest for `persistent_negative_cash`: 10,466,000¢ vs 5,568,100¢ (a 4,897,900¢ gap), and its `Math.max(0, …)` also hides negative liquidation value. This is the only disagreement found after sweeping all 127 `get_*` tools.
- **The agent cannot reconcile the two numbers.** Neither the envelope (`navCents` only) nor the observation (`finance.navCents` only, no `navBasis`) labels the basis, so the two values are indistinguishable from a text-only caller's point of view.
- **Partial reason visibility.** Only `loan_default` appears in a read (`get_lender_status.defaultedLoanId`); the other three reasons require a rejected call to discover.

## Fix

1. Make `get_lender_status` use the same terminal fold as stage 5/6 (replace `computeNav` with `terminalNavCents(state, isBankrupt(state) ? 'bankrupt' : 'completed')`), eliminating the only observed divergence.
2. Add `navBasis` to the tool envelope and a `terminal` view to the observation so both numbers are labelled.
3. Add a single consistency regression test over the four reasons asserting equality of `snapshot.navCents`, `score.terminal.total`, `observation.finance.navCents`, envelope `navCents` and `get_lender_status.navCents`, plus `navBasis === 'forced'` everywhere.

## Evidence citations

`src/farmbench/engine/scoring.ts#bankruptcyReason:844-862`, `#scoreFarmRun:436-471`; `src/farmbench/engine/facade.ts#navSnapshot:299-308`; `src/farmbench/runner/dispatcher.ts#envelope:588-617`; `src/farmbench/engine/observe.ts:1245`; `src/farmbench/tools/registry/finance.ts:980`; probes probe3.json (four `out.*` blocks), probe2.json:102-104 (`mutatingGetters: []`); `lat.md/scoring.md#NAV and outcomes:5`.
