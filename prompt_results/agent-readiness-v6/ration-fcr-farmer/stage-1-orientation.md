# Stage 1 - Orientation

Compare phase needs, feed/water cover, quality, weight and condition before choosing a ration.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:136`), `manage_livestock` inspect/reserves/growth_curve (`src/farmbench/tools/livestock/livestock.ts:91`), `get_winter_ration` (`src/farmbench/tools/registry/field-work.ts:1815`). |
| Reachable | Pass | `get_herd_status` reports reserves and cover days; `get_winter_ration` reads current thermal context. |
| Executed | Pass | Reads persisted reserves, weight, condition, bunk and housing (description at `foundation.ts:139-140`). |
| Effective | Pass | Reserve/ration readings are state-derived; shortage alerts name the next feeding/water action through `observe-views.ts`. |
| Observable | Pass | Read-only; returns condition, feed/water reserves and alerts. |
| Settled | Pass | No mutation. |
| Repeatable | Pass | Pure read. |

## Trace

- Tool/schema: `get_herd_status` (detail `herd|cohort|individual` with cursor/limit), `manage_livestock`
  `inspect|reserves|growth_curve`, `get_winter_ration`.
- Handler: `invokeE2` for foundation tools (`foundation.ts:1259`); `manageLivestock` for the
  livestock actions (`livestock.ts:91`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state: herd reserves, weight, condition score, `feedLot`.
- Observation/alert: herd shortage and water alerts in `observe-views.ts`.
- Ledger/NAV: none.
- Source symbols: `foundationToolEntries` `src/farmbench/tools/registry/foundation.ts:1249`,
  `manageLivestock` `src/farmbench/tools/livestock/registry-livestock.ts`.
- Evidence class: source-verified.

## Notes

Orientation is fully functional: readings are state-derived and name the enabling action for a
shortage. `get_winter_ration` supplies the thermal read used in stage 3.
