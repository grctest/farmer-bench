# Findings and fixes — wear-breakdown capacity farmer (current source)

Severity: MEDIUM = agent-visible gap; LOW = finance/doc framing. No HIGH finding remains
on the capacity-rebinding path.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | `MACHINE_GROUNDED` notice has no enabling tool | source-verified |
| 2 | MEDIUM | Standard-season lay-up is explicit-only | source-verified + committed-artifact |
| 3 | LOW | Breakdown posts no immediate ledger cost | source-verified + committed-artifact |

## MEDIUM-1 — Grounded-notice enabling tool missing
`machinery-system.ts:510` emits `MACHINE_GROUNDED`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:2214-2315`
maps `MACHINE_BREAKDOWN → repair_machine` (2230) but omits `MACHINE_GROUNDED`, so
`noticeEnablingTool:2318-2324` returns undefined.
**Fix:** add `MACHINE_GROUNDED: 'repair_machine'` to the map and assert it in a test.

## MEDIUM-2 — Standard lay-up requires opt-in
`applyMachineLayUp:1583` auto-lays-up only under `realism_v1`; `standard` needs
`layUpRequested`. **Fix:** add a standard freezing-season branch with cost posting, or
keep as documented (validateAlways/reference-year regeneration if physics change).

## LOW-1 — Breakdown has no immediate finance
`machinery-system.ts:389-412` sets grounding fields and notices but no ledger debit.
**Fix:** add a bounded diagnostic debit, or clarify docs.

## Now fixed (removed from active findings)
- **HIGH — phantom one-machine slot:** `capacity.ts#capacityResourcesForState:231-232`
  now uses `state.machinery.machines.length > 0 ? serviceable.length : base.machines`.
  Seed-1 probe grounding all 11 machines returned `{machines:0, trucks:0}`.
  *source-verified + runtime-probed.*

## Non-findings (verified working)
- `applyMachineWear` and `rollBreakdown` have live callers in the machinery tick.
- `machineGrounded` is consumed by capacity (`capacity.ts:216`) and scheduler gates.
- `repairQuoteCents`/`repairPartsDelayDays`/`repairDowntimeDays` charge and withhold the slot.
- `get_machinery_status` surfaces condition, hours, outOfService and fuel (source-verified).
