# Findings and fixes — observation-surface farmer (current source)

Severity: MEDIUM = actionable state that cannot drive a decision from one view;
LOW = clarity/robustness.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| 1 | MEDIUM | `pendingInputs` entries carry no enabling tool | source-verified |
| 2 | MEDIUM | Readiness items carry no enabling tool | source-verified |
| 3 | MEDIUM | Some active domains have no first-class observation slice | runtime-probed + source-verified |
| 4 | LOW | `MACHINE_GROUNDED` notices lack an enabling tool | source-verified |

## MEDIUM-1 — Pending inputs not actionable
`observe.ts#Observation:1805-1810` builds `pendingInputs` without `enablingTool`, while
`v6ObservationViews` publishes a separate view with `schedule_delivery`.
**Fix:** add the resolved tool in `observe-views.ts`, optional for compatibility.

## MEDIUM-2 — Readiness items not actionable
`CrewReadinessObservation:1023+` and `HerdCareObservation:1172+` have no `enablingTool`.
**Fix:** populate from alert tool-code maps with `validateRegisteredToolReference`.

## MEDIUM-3 — Missing domain slices
No `machinery`, bees-distinct or `manure` slice in `Observation:1729-1838`.
**Fix:** add optional slices gated on state presence.

## LOW-1 — Grounded notice
`MACHINE_GROUNDED` absent from `NOTICE_TOOL_BY_CODE:2214-2315`.
**Fix:** add `MACHINE_GROUNDED: 'repair_machine'`.

## Now fixed (removed from active findings)
- **LOW — opportunity cap mismatch:** doc now says eight (`lat.md/tools.md:31`) and constant is 8.
- **MEDIUM — `farmPlan`/`capabilities`/`lineage` absent:** all now in `Observation`
  (`observe.ts:1743-1747`, populated 2385-2386/2541-2543). *source-verified + runtime-probed.*
- **Stale cache concern:** `cachedObservation` is identity-keyed with a full key and FIFO 16.

## Non-findings (verified working)
- `get_observation` is registered, routed and callable at seed 1 (runtime-probed).
- `buildObservation` is called directly by `get_observation` — reads are fresh.
- `cashFlow`, `domains`, `capacity`, `notices`, `opportunities` all populated on seed 1.
