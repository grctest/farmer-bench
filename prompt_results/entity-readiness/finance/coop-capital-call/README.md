# Co-op capital call and default — entity readiness audit

Prompt: `prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`.
Snapshot: current working tree at git `4c62961e3` (the audited source files carry uncommitted edits; findings are derived from the working tree, not from a committed artifact).
Audit mode: **source-only**. No dispatcher probe, test command, check chain or live model provider was run.

## Scope

One narrow entity: the engine-issued co-op capital call and its default path. Question: does a day-30 call, three deferrals and an equity write-down settle once from co-op state, rather than being paperwork attached to the co-op representative persona? Co-op deliveries/patronage are traced only where the call depends on them (equity sizing and settlement). Hired labour/contractors are out of scope.

## Persona record (used for all evidence below)

| Field | Value |
|---|---|
| Seed | fixed `1` (`seedMode: fixed`; fallback seed `'1'` per `lat.md/cli-and-operations.md#`) |
| Ruleset | `realism_v1` (`src/farmbench/runner/difficulty.ts#`), difficulty `standard`, perturbation `baseline` |
| Opening scenario | standard opening; the agent buys one share with `join_coop` (100,000 cents) before day 30 so `extendedSystems.coop.equityCents > 0` and the `coop_equity` ledger seam exists |
| Horizon | 365 days, four phases/day (1,460 ticks) |
| Probe | none authorized; **runtime not re-probed** |

## Verdicts

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — day-30 state-issued call, day-44 due day, integer-cent 10%-of-equity sizing, unique `COOPCALL-ENGINE-<year>` id, three bounded deferrals with a specific over-cap code, one-posting payment, once-only capped default write-down, ledger/equity parity and standing hits are all present in current source. The primary co-op observation steers the agent to the wrong next tool for an outstanding call (F-01), and the default payable leg is discharged without cash on `pay_coop_call` (F-02). |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; source arithmetic proves the mechanics but cannot prove an agent completes the loop. |

## Stage summary

| Stage | Gate verdict | Decisive source |
|---|---|---|
| 1 Identity and authority | **Fully functional** | `coop-system.ts#scheduleEngineCoopCapitalCall` |
| 2 Amount | **Fully functional** | `coop.ts#COOP_CAPITAL_CALL_PCT`, `#capitalCallCents` |
| 3 Deferral | **Partially functional** (F-01) | `registry/finance.ts#coop_capital_call` defer branch, `coop-system.ts#settleDueCoopCapitalCalls` |
| 4 Payment | **Fully functional** | `registry/finance.ts#coop_capital_call` pay branch, `coop-system.ts#settleDueCoopCapitalCalls` |
| 5 Default | **Partially functional** (F-02) | `coop-system.ts#applyCoopCallDefault`, `registry/finance.ts#pay_coop_call` |

## Findings by severity

High 1 · Medium 1 · Low 2. See [findings-and-fixes.md](findings-and-fixes.md).

## Documents

[stage-1-identity-and-authority.md](stage-1-identity-and-authority.md) · [stage-2-amount.md](stage-2-amount.md) · [stage-3-deferral.md](stage-3-deferral.md) · [stage-4-payment.md](stage-4-payment.md) · [stage-5-default.md](stage-5-default.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/coop.ts#COOP_CAPITAL_CALL_PCT` (0.1) · `#COOP_CAPITAL_CALL_ISSUE_DAY` (30) · `#COOP_CAPITAL_CALL_NOTICE_DAYS` (14) · `#COOP_CALL_DEFERRAL_CAP` (3) · `#COOP_CALL_DEFAULT_EQUITY_PCT` (0.05) · `#COOP_CALL_DEFAULT_STANDING_PENALTY` (10) · `src/farmbench/engine/coop-system.ts#coopCapitalCallTerms` · `#scheduleEngineCoopCapitalCall` · `#settleDueCoopCapitalCalls` · `#settleOverdueCoopCalls` · `#applyCoopCallDefault` · `#coopCallDebtKey` · `#coopDefaultExposure` · `#settleDefaultedCoopCallPayables` · `#writeDownCoopFailure` · `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` · `src/farmbench/tools/registry/finance.ts` (`join_coop`, `coop_capital_call`, `schedule_coop_capital_call`, `pay_coop_call`, `get_coop_equity`, `get_upcoming_obligations`) · `src/farmbench/engine/observe.ts#buildObservation` (coop block) · `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` · `src/farmbench/engine/state/invariants.ts#assertCoopState` region · `src/farmbench/engine/scoring.ts#outstandingObligationsCents`.

## Evidence classes used

**source-verified** for every current finding and stage claim; **historical** for the prior report's COOP-A/B/C and COOP-01/02/03/05 IDs (cross-checked, not re-reported as open); **committed-artifact** none; **runtime-probed** none.
