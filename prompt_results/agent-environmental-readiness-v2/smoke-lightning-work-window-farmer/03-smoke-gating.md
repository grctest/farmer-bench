# Stage 3 - Smoke gating

## What works (source-verified)

- `SMOKE_RESTRICT_INDEX = 55` is the closure threshold and 35 the marginal one
  (`assessWorkWindow`, `work-windows.ts:214-219`): `closed` at >=55, `marginal`
  at >=35, else `open`, with `smoke:<index>` reasons.
- A closed window sets the spray code `SMOKE_RESTRICTED`; `spray_field` calls
  `closedWindowBlock` (`src/farmbench/tools/registry/field-work.ts:385-388`,
  helper `:187-219`) and refuses with `WORK_WINDOW_CLOSED` in the data, the
  reason codes and an enabling tool. `harvest_field` does the same
  (`field-work.ts:683-691`).
- A `wildfire_smoke` event really blocks: the event system bumps the cached
  index to 80 (`events.ts:1003-1018`), and the assessment path re-checks active
  events when supplied (`work-windows.ts:203-212`).
- Work orders can carry `smoke_index_max` as a resume condition
  (`src/farmbench/engine/scheduler/carry-over.ts#ResumeConditions:125-132`,
  evaluated at `:253-258`).
- Smoke also reaches the apiary through the cached index: forage is curtailed
  and honey taint accumulates (`src/farmbench/engine/apiary-quality.ts:61-89`,
  `bees-winter-storage.ts:90-104`, `bees.ts:1122-1126`). That is the only
  economic effect of smoke besides the work gate.

## Gaps for an agent

- **The public spray read ignores trafficability** (P18-M3, Medium): the read
  surfaces call `assessWorkWindow` without `sprayTrafficable`, so the reported
  spray code can be `OK` on a saturated field
  (`registry/work-windows.ts:48`; `observe-views.ts:2254`, `:2387`, `:3720`;
  `observability.ts:2395`, `:2831`).
- **Queued and active orders are not held by the window** (H1, High): the
  queued dispatch loop and the active-order loop never consult the gate
  (`scheduler/index.ts:1236-1262`, `:964-1084`), so a queued spray runs on a
  smoke day.
- The marginal band (35-54) produces only a reason string; `workWindowAlerts`
  alerts at >=55 only (`work-windows.ts:390-398`), with no event source
  (P18-L2, P18-L3, Low).
- Smoke is farm-wide; wind direction does not differentiate upwind fields
  (Low, by design of the shared gate).

## Verdict

**Reachable and functional at creation/resume, not continuously enforced.**
Smoke really blocks the spray and harvest tools and resume paths, but the
scheduler can still run the same work once it is queued or active.
