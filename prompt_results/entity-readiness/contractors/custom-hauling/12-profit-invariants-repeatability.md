# 12. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed season through quote, booking, penalty/honour, locked cost, real delivery and NAV, repeat to prove pool reseeding, standing and quote-history persistence, and prove guard paths fail safely. Report technical support and economic viability separately.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | The full observable surface exists: `get_contractor_market`, `get_machinery_status`, `get_shared_market`, `hire_contractor`, `cancel_contractor_booking`, `get_contractor_market`, delivery tools (`schedule_delivery`, `haul_load`, `settle_elevator`), and observation. | registry entries; `tool-catalog.md` | source-verified |
| **Reachable** | Probe reached discovery, booking, cancellation, immediate hire, Night settlement and observation on fixed seed `contractors-custom-hauling-probe-2026-12-28`. | probe output | runtime-probed |
| **Executed** | Probe exercised the core cycle: 8-week quotes → booked hauling window with locked cost 28,000c → cancellation 7,000c/standing 47 → immediate recorded-only hire 28,000c/standing 52 → Night settlement 28,000c expense/standing 52 and booking removal. Guard paths: productless refusal, below-horizon/over-horizon, `endDay` overhang. | probe output | runtime-probed |
| **Effective** | Locked cost, expense and standing reconcile; no grain moves on the hire; `scoreFarmRun` reads the same ledger/NAV; pending booking counted as obligation (`scoring.ts:1682-1698`). The capacity/quote inconsistencies (F-02/F-03/F-04) make a full-season economic count unreliable unless fixed. | source-verified + runtime-probed | partial |
| **Observable & recoverable** | Every rejection seen in the probe carried a specific non-destructive code and did not corrupt state; `end_phase` Night settlement produced the recorded-only notice. | probe output | runtime-probed |
| **Settled & durable** | `postLedgerEntry` balances; `assertStateInvariants` passes after the probe's state changes (the probe would have thrown otherwise); booking removed after settlement; no second charge on replay. | probe output; `tick.ts:83-137`; `invariants-extra.ts:807-850` | runtime-probed + source-verified |
| **Repeatable & economical** | Pool/quote values are seeded and repeatable; quotes/standing/booking persistence across a 365-day season and year boundary were **not** run. Economic viability is not established by a single fixed seed or the 700c reference rate. | probe seed + `contractor-capacity.ts` | not verified (economic) |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Single fixed-seed cycle | probe `probe-hauling-output.json` | runtime-probed | pass |
| Expense/locked cost reconcile once | `nightSettlement` / `postLedgerEntry` | runtime-probed | pass |
| Guard paths fail safely | probe `productlessImmediateHaul`, `cancellation`, `horizon` | runtime-probed | pass (except F-06 overhang) |
| Invariants after tool/state changes | `assertStateInvariants`; probe | source-verified + runtime-probed | pass |
| Pool/standing/quote persistence | seeded helpers; `state.reputation`; `state.scheduled` | source-verified | pass |
| 365-day terminal run | not run | not verified | gap |
| Economic viability | not established | not verified | gap |
| Capacity/quote consistency for economic planning | F-02/F-03/F-04 | runtime-probed | defects |

## Findings

- **F-02/F-03/F-04** affect repeatable economic planning (see findings-and-fixes.md).
- **F-06** is an additional guard-path escape (long `endDay` beyond the horizon).

## Stage verdict

**Partially functional.** A fixed-seed single cycle works and guard paths mostly fail safely, but the full 365-day season, year-boundary repeatability and real-profit reconciliation were not runtime-probed, and capacity/quote inconsistencies make economics unreliable. **Economic viability: not established.**

