# Stage 7 — Failure modes and recovery

**Verdict: Partially functional.** Every enumerated guard is specific and non-destructive; two paths are materially misleading (out-of-season pressure, stale hidden-pressure fallback).

## Evidence matrix

| Failure | Source behaviour | Code / source | Class | Verdict |
|---|---|---|---|---|
| Out-of-season sighting | Band positive days 91–169, but `wildlifeVulnerableOnDay` false → zero damage | `wildlifePressure:225`, `wildlifeVulnerableOnDay:486–498`, `wildlifeFieldFactor:519` | source-verified | **misleading — RAB-03** |
| Stale observation | `pressure:null`, `stale:true` in observation, but hidden pressure used by status/install | `observedWildlifePressureStatus:595–621`; tool 204–208; `installWildlifeControl:691–695` | source-verified | **misleading — RAB-02** |
| Four-control cap | Refused before charge | `installWildlifeControl:681–683` → `RECORD_CAP_EXCEEDED` | source-verified | recoverable |
| Insufficient cash | Refused before ledger; enabling tool published | tool 49–58 (`INSUFFICIENT_FUNDS`, `enablingTool:'borrow_operating_line'`); install 688–690 | source-verified | recoverable |
| Habituation / expiry | Efficacy decays 0.009/day, expires ~day 43; renewal frees cap slot | `controlEfficacy:271–291`; cap filter 675–677 | source-verified | recoverable |
| Duplicate control | Refused before charge | `installWildlifeControl:678–680` → `DUPLICATE_CONTROL` | source-verified | recoverable |
| Below-threshold purchase | Refused before charge by default | `installWildlifeControl:703–705` → `BELOW_ECONOMIC_THRESHOLD` | source-verified | recoverable |
| 12-observation cap / bad species / unknown field | Specific codes, no state change | `recordWildlifeObservation:780–803` (`UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `RECORD_CAP_EXCEEDED`) | source-verified | recoverable |

All rejection codes used by the handlers are registered in `src/farmbench/tools/tool-codes.ts` (`BELOW_ECONOMIC_THRESHOLD:201`, `DUPLICATE_CONTROL:214`, `NO_WILDLIFE_OBSERVATION:282`, `RECORD_CAP_EXCEEDED:530`, `UNKNOWN_PRODUCT:443`), so the dispatcher does not reclassify an agent-side refusal as `HARNESS_ERROR` (`dispatcher.ts:1555–1584`, `tools.md#Dispatcher sessions`).

## Complete trace

- **Public tool/action + schema:** `scout_wildlife` / `install_wildlife_control` mutations (M/A/E) and `get_wildlife_status` read (`*`), as in stages 5–6. No new registrations in this stage.
- **Registration/availability:** unchanged; guards live in handlers, not availability predicates, so the agent can discover the refusal reason.
- **Handler:** each guard returns `{state, code, data}` with the **original** state (tool lines 41–58, 72–93, 151–176; engine 672–705, 780–803) — no partial mutation, no ledger posting, no capacity consumed.
- **Engine mutation:** none on rejection; on success the bounded seam/ledger updates described in stages 4–6 apply.
- **Scheduler/Night caller:** none for rejects; a stale observation is pruned only when a new scout runs (`recordWildlifeObservation` 788–792), not automatically at Night — a stale record remains in state but is ignored for freshness.
- **Persisted state + invariants:** rejected calls leave state bit-identical; invariants at `invariants-extra.ts:566–595` still hold.
- **Observation/alert:** refusals carry `data` with `fieldId`, `controlId`, `requiredCents`, `cashCents`, `enablingTool` where relevant; the agent sees a specific next action.
- **Ledger/NAV settlement:** no posting on any rejection; cash/NAV unchanged. `invokeTool` commits state only after validation/idempotency (`tools.md:21–23`; `dispatcher.ts:1361–1381`).
- **Exact source symbols:** `installWildlifeControl`, `recordWildlifeObservation`, `controlEfficacy`, `wildlifeVulnerableOnDay`, `observedWildlifePressureStatus`, `tool-codes.ts#TOOL_RESULT_CODES`, `dispatcher.ts#invokeToolCore`.

## Recovery notes for the persona

- **Day-91+ sighting:** re-scout in the next season or on a newly planted host before day 91; a control installed now cannot suppress anything (RAB-03).
- **Stale sighting:** re-run `scout_wildlife` to restore a fresh noisy observation; until then, do not trust `get_wildlife_status` recommendations or a default install's payback verdict (RAB-02).
- **Cap reached:** wait for an active control to expire (efficacy → 0) or use a different control id; expired records no longer occupy the active cap.
- **Cash short:** `borrow_operating_line` then retry; the refusal reports the exact shortfall.
- **Habituation:** schedule a renewal around day 30–42; three repellent installs (cap 4 with expiry freeing slots) are needed to span days 1–90.
- **Duplicate:** choose another control id or wait for expiry.

## Resolved since prior audit

The historical stage-7 table is unchanged in the mechanics it listed (zero after day 90, cap, funds, habituation, duplicate) but added no recovery nuance; current source adds the explicit `enablingTool: borrow_operating_line` on insufficient funds and the cap-counts-only-active rule (`installWildlifeControl:675–677`), both verified as recoverable paths.
