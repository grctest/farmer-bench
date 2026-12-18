# Gate 6 - Observable and actionable

Whether `weedManagementAlerts`, field/scouting observations,
`get_machinery_status` and `get_upkeep` disclose cause, ids, deadline and
recovery in time.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_field_status`, `scout_field`, `get_scouting_history`, `get_machinery_status`, `get_upkeep`, `get_crop_guide`. |
| Registration/availability predicate | observe domain, phase `'*'`; machinery/finance domains present at opening. |
| Handler | `registry/observe.ts#observeToolEntries`; `registry/observability.ts`; `registry/machinery.ts#machineryToolEntries`; `registry/finance.ts#financeToolEntries`; `registry/field-work.ts`. |
| Engine mutation | None (read-only projections). |
| Scheduler/Night caller | `observe-views.ts#buildObservationTail` merges `weedManagementAlerts` into the observation. |
| Persisted state | Read-only reads of the same state that settlement reads. |
| Observation/alert | `weed:<field>:seedbank` (medium/high), `weed_projection:<field>:seedbank` (low, forecast, excluded from settlement), `weed:<field>:resistance` at >= 0.5, `weed:<field>:carryover` at >= 0.4; field rows publish weed stage/hoe injury/row-crop flag and stone load/ceiling/bruise risk/after-pick risk; `crop:handling_risk` for potato/pumpkin on stony ground; machinery status publishes condition, service clocks, calibration stamps, lay-up, cold risk and sale quote. |
| Recovery action | Every alert names an enabling tool: `scout_field`, `get_crop_guide`, `start_work_order`/`activate_work_order` hints, `repair_machine`, `schedule_maintenance`, `manage_sprayer clean`, `lay_up_machine`. |
| Buyer/disposal gate | n/a (read-only). |
| Ledger/NAV settlement | n/a (read-only). |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts`; `src/farmbench/engine/observe-views.ts` field status rows. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

What is honest and actionable:

- Weed seedbank alerts carry the persisted value, stage, `settlementInput: true`
  and a separate forecast row that is explicitly excluded from settlement.
- Resistance and carryover alerts are state-derived and name a registered tool.
- Stone ceiling and before/after bruise risk are published per field.
- Machinery status is a real read of persisted condition/service/calibration/
  lay-up/cold/seam state, and sale quotes come from the same valuation helpers.

Gaps:

- Weed alerts carry no `deadlineDay`; only the message names the next step.
- There is no stone-load alert for crops other than potato/pumpkin; a high load
  on corn/soy is visible only by reading `get_field_status`.
- Implement fouling (`implementFoulingPct`) is not published anywhere.
- Machine spill state has no producer and no tool-level alert.
- Calibration cannot be performed for the three implements, so the
  calibration row is informative only.
- `get_upkeep` in the standard run publishes the reserve proxy; deferred debt
  is cosmetic in `standard` per `machinery-labor.md`.
