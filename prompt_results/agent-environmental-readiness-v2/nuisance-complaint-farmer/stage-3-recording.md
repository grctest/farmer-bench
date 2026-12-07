# Stage 3 — Recording

Do events create real complaints? `recordNeighbourComplaint`, `applyCommunityComplaintEvents`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `file_complaint`, `respond_to_complaint` |
| Reachable | Yes | Night pass and tool path |
| Executed | Yes | called from `lifecycle-night.ts:24` |
| Effective | Yes | standing docked, complaint count incremented |
| Observable | Yes | `COMMUNITY_COMPLAINT` / `COMPLAINT_<KIND>` notices |
| Settled | Yes | persisted on neighbour state |
| Repeatable | Yes | once per event/notice id |

## Trace

- Tool/schema: `file_complaint` (`src/farmbench/tools/registry/community.ts:1568`), `respond_to_complaint` (`:1711`).
- Night caller: `applyCommunityComplaintEvents(state, ctx.clock)` in `src/farmbench/engine/finance/lifecycle-night.ts:24`.
- Handler: `recordNeighbourComplaint` (`src/farmbench/engine/community.ts:625`) computes `complaintStandingDelta(kind, magnitude ?? 1)`, calls `adjustNeighbourStanding`, then increments `neighbours[].complaints`.
- Persisted state: neighbour `standing`, `complaints`, `lastInteractionDay/YearIndex` (`:570`).
- Observation: notice with neighbour id and magnitude (`:1421`, `:1457`).
- Source symbols: `src/farmbench/engine/community.ts:625`, `:1370`; `src/farmbench/engine/finance/lifecycle-night.ts:24`.
- Evidence class: source-verified.

## Notes

Recording is one-way and persisted; a caller cannot re-roll it because standing lives in extended state re-validated by the invariant hub (`lat.md/community-welfare.md`). Event complaints dedup by notice id, so each event files once.
