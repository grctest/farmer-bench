# Stage 4 — Warning reach

Drive `lodBriefingWarning`; is the non-null warning actually embedded in the observation, or
lost before the agent sees it?

**Verdict: Functional (with a naming caveat).** A downgrade warning reaches the agent through a
`GRID_LOD_DOWNGRADE` notice in state, which the observation builder publishes. The warning does
*not* travel through `lodBriefingWarning` on the default path; it travels from
`entry.lodWarning`.

## Evidence matrix

| Gate | Result |
|---|---|
| Exposed | Notice code `GRID_LOD_NOTICE_CODE = 'GRID_LOD_DOWNGRADE'` (`grid-tick.ts:155`); notices in `get_notices` and observation. |
| Reachable | Emitted on any phase when `entry.lodWarning !== null` (`grid-tick.ts:1099-1114`). |
| Executed | Only when a downgrade actually happens. |
| Effective | Message is the decision warning text verbatim (`lod.ts:112-114`). |
| Observable | `observe-views.ts:3495` maps `state.notices`; `get_notices` (`tools/registry/observe.ts:471`). |
| Settled | Notice stored in `state.notices`. |
| Repeatable | Deterministic. |

## Stage trace

- **Tool/schema:** `get_notices`, observation `notices`.
- **Registration/availability:** observe domain.
- **Handler:** notice emission in `applyGridTickToState`.
- **Engine mutation:** appends `NoticeState` to `state.notices` (`grid-tick.ts:1276`).
- **Scheduler/Night caller:** none required; runs in the grid tick.
- **Persisted state/invariants:** notices are part of farm state.
- **Observation/alert:** yes.
- **Ledger/NAV:** none.
- **Source symbols:** `grid-tick.ts#applyGridTickToState`, `lod.ts#lodBriefingWarning`.
- **Evidence class:** source-verified.

## Caveat

`lodBriefingWarning` has exactly one caller, `enforceLOD` (`lod.ts:77`), and `enforceLOD` only
runs under strict LOD enforcement (`grid-tick.ts:440-442`). The default notice path reads
`entry.lodWarning` directly. The doc statement that `lodBriefingWarning` is "projected verbatim"
into the briefing is therefore true of the string, not of the function's call chain (F09-04).
