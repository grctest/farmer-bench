# Stage 1 — Orientation (v4, seed 1)

**Fix landed (DS-03).** The agent can now see carcass clocks: `src/farmbench/engine/observe-views.ts:569-600` builds a `disposal` slice per herd from `death` movements and `care.recentTasks` (`task==='dispose'`), returning `herdId`, `deathDay`, `deadlineHours: deadStockDeadlineHours(severity)`, `daysSinceDeath`, `disposed`, and `enablingTool:'manage_livestock'`; it is committed as `slices.disposal = disposal.slice(0, SALES_SLICE_LIMIT)` at `:599-600` and published as `Observation.disposal` (`src/farmbench/engine/observe.ts:637-638`). This closes the v3 "no disposal clock in observation" finding.

**Still-open (DS-02).** `src/farmbench/engine/livestock-tick.ts:1183-1196` still writes a `death` movement only when `herd.care !== undefined || realismLedger` (`:1187`). In a standard run with no prior care task, first carcasses never enter `herd.movements` — which is the sole input to both the new observation slice and `disposalClock` (`livestock-husbandry.ts#disposalClock:1002`, `#staleDisposalClock:1087`). So the new view can be empty exactly when it is most needed. `get_herd_status` still reports only `movements: herd.movements?.length` (`foundation.ts:251`).

**Agent impact.** The clock view is real, but the first death may be invisible in standard. Source-verified, runtime not re-probed.
