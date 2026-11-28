# Stage 5 — Lay-up

**Status: PARTIAL.** Standard-season lay-up is explicit-only; the notice itself is mapped.
*Evidence: source-verified + committed-artifact.*

`machinery-system.ts#applyMachineLayUp:1582-1605` sets `automatic = rulesetId ===
'realism_v1'`; in `standard` it returns early unless `layUpRequested === true` (set by the
`lay_up_machine` tool). It posts `LAY_UP_COST_CENTS` (8,500) and emits
`MACHINE_LAY_UP_NOTICE = 'MACHINE_LAID_UP'` (1499,1662), which **is** mapped to
`unlay_machine` in `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:2234`).
`lat.md/machinery-labor.md#Acquisition and auctions` states standard lays up only via
the explicit tool. (committed-artifact + source-verified.)

Gap (MEDIUM): a freezing standard season produces no automatic cost/notice unless the
agent opts in. **Fix:** add a standard freezing-season branch with explicit cost posting,
or leave as documented and rely on `lay_up_machine` (validateAlways + reference-year
regeneration if physics change).
