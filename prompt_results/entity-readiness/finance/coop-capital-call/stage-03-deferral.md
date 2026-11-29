# Stage 3 — Deferral

Verdict: **Partially functional** (automatic cap enforced; no agent action). Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Current source | Result |
|---|---|---|
| Published cap | `COOP_CALL_DEFERRAL_CAP = 3` (`coop.ts:40-41`) | Pass |
| Counter | `coop_call_deferrals:<item.id>` funds key (`coop-system.ts:294-295`) | Pass |
| Shift by 7 days | `shiftedDay = min(365, day+7)` (307-333) | Pass (see COOP-05) |
| Agent defer tool | none registered | Fail (COOP-03) |
| Fourth attempt code | no `DEFERRAL_CAP_REACHED`; auto-default instead (296-302) | Fail (COOP-03) |
| Disclosure | no deferral count in status/observation | Fail (COOP-04) |

## Complete trace

- **Public tools**: `pay_coop_call` exists for a defaulted call; no `defer_coop_call`.
- **Handler**: at the due night, insufficient cash with `deferrals < 3` shifts the item and increments the counter; with `deferrals >= 3` it calls `applyCoopCallDefault`.
- **Engine mutation**: scheduled `dueDay` and funds counter only; no cash posting on defer.
- **Night caller**: `settleDueCoopCapitalCalls` (lending tail).
- **Observation**: `COOP_CAPITAL_CALL_DEFERRED` notice carries no `enablingTool` in the map; no status field for deferrals.
- **Ledger/NAV**: none on defer.
- **Exact symbols**: `COOP_CALL_DEFERRAL_CAP`, `coop_call_deferrals`, `settleDueCoopCapitalCalls`, `applyCoopCallDefault`.

## Findings

COOP-03 (Medium), COOP-04 (Medium), COOP-05 (Low, day-365 wrap).
