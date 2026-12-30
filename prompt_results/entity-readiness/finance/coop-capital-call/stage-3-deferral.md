# Stage 3 — Deferral

## Claim under audit

At most the published number of deferrals is accepted; a fourth attempt fails non-destructively with a specific code.

## Verdict

**Partially functional** (evidence class: `source-verified`).

- The agent-facing `coop_capital_call { defer: true }` path enforces the cap exactly: three deferrals then `DEFERRAL_CAP_REACHED` with no mutation.
- The Night auto-deferral path accepts three deferrals and then emits `DEFERRAL_CAP_REACHED`, but it also keeps incrementing the deferral count and pushing the due date out, so the documented default never follows (see COOP-01).

## Gate check

| Gate | Result | Evidence |
|---|---|---|
| Published cap | Pass | `COOP_CALL_DEFERRAL_CAP = 3` (`src/farmbench/engine/coop.ts:37`). |
| Persisted count per call | Pass | `coopCallDeferrals` reads `programsState.funds['coop_call_deferrals:<callId>']` (`coop.ts:203-211`); written by `finance.ts:2429-2437` and `coop-system.ts:596-601`. |
| Deferral supported at all | Pass | `coop_capital_call` `defer: true` (`finance.ts:2401-2455`); Night auto-deferral (`coop-system.ts:557-611`). |
| Fourth tool attempt fails non-destructively | Pass | `DEFERRAL_CAP_REACHED` with `callId`, `deferrals`, `cap`, `enablingTool` (`finance.ts:2403-2415`); returns the unmutated state. |
| Fourth Night attempt is bounded | Partial | `capReached` notice is emitted once (`coop-system.ts:561-578`) but the branch still shifts `dueDay` +7 and writes `deferrals + 1` (`coop-system.ts:589-601`). |
| Cap leads to default | Fail | No live default — see stage 5 / COOP-01. |
| Deferral count disclosed | Partial | Exposed only via `get_upcoming_obligations.coopDefaultExposure.deferrals` (`finance.ts:1233-1249`, `coop-system.ts:460-514`), and only while unpaid > 0 or debt > 0; absent from `buildObservation` and `get_coop_status`. |

## End-to-end trace

| Field | Detail |
|---|---|
| Public tool | `coop_capital_call` with `{ defer: true }` (`finance.ts:2354`, schema at `2360-2370`) |
| Handler | `coop_capital_call` invoke (`finance.ts:2368`), cap branch `2401-2455`; Night branch `settleDueCoopCapitalCalls` (`coop-system.ts:536`) |
| Mutation | Tool: shifts `dueDay`/`dueYearIndex` by +7 and sets `programsState.funds['coop_call_deferrals:<id>'] = deferrals + 1`; Night: same, plus period-wrapped date (`coop-system.ts:558-560`) and notice |
| Night caller | `settlementSweepsNight` → `settleDueCoopCapitalCalls` (`lending-night.ts:163`), then `settleOverdueCoopCalls` (`lending-night.ts:164`) |
| Observation | `COOP_CAPITAL_CALL_DEFERRED` / `DEFERRAL_CAP_REACHED` notices resolve to `coop_capital_call` (`src/farmbench/engine/observe-alerts.ts:5617,5619`); cooperative observation block exposes a boolean `dueCall` and an enabling tool (`observe.ts:6323-6356`) |
| Ledger effect | None on a deferral (no cash, no equity movement) |
| Exact source symbols | `COOP_CALL_DEFERRAL_CAP` (`coop.ts:37`), `COOP_CALL_DEFERRALS_KEY_PREFIX` (`coop.ts:39`), `coopCallDeferrals` (`coop.ts:203`), `settleDueCoopCapitalCalls` (`coop-system.ts:536`), `settleOverdueCoopCalls` (`coop-system.ts:423`) |
| Evidence class | `source-verified` |

## Trace of the fourth-attempt Night path (source-derived)

Due dates for the engine call issued on day 30: 44 → 51 → 58 → 65 → 72 …

| Night | Cash vs call | `deferrals` before | Outcome |
|---|---|---|---|
| 44 | insufficient | 0 | shift to 51, count 1, `COOP_CAPITAL_CALL_DEFERRED` 1/3 |
| 51 | insufficient | 1 | shift to 58, count 2, notice 2/3 |
| 58 | insufficient | 2 | shift to 65, count 3, notice 3/3 |
| 65 | insufficient | 3 | `DEFERRAL_CAP_REACHED` emitted, **still** shift to 72, count 4 |
| 72 | insufficient | 4 | `DEFERRAL_CAP_REACHED` suppressed (same id), **still** shift to 79, count 5 |

`settleOverdueCoopCalls` runs after `settleDueCoopCapitalCalls` in the same Night (`lending-night.ts:163-164`) and requires `dueDate <= today` (`coop-system.ts:431-441`). Because the due date is always 7 days in the future after the first deferred Night, that predicate never holds. The call therefore never defaults — detailed in [stage-5-default.md](stage-5-default.md) and COOP-01.

## Notes

- The deferral count is persisted in `programsState.funds` (not notices), so nulling the funds seam would silently restart the cap; the invariant hub validates the default-debt keys but not the deferral counter (`src/farmbench/engine/state/invariants.ts:363-368`).
- This stage was not runtime-probed.

