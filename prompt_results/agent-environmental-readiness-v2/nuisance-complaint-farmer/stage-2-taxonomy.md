# Stage 2 — Taxonomy

Are odour, runoff, noise and trespass all represented, not only spray drift? `COMMUNITY_COMPLAINT_KINDS`.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | valid kinds returned on refusal |
| Reachable | Yes | `file_complaint` accepts any published kind |
| Executed | Yes | Night event mapping and causal signals |
| Effective | Yes | each kind maps to a standing delta |
| Observable | Yes | notice code per kind |
| Settled | Yes | standing persisted |
| Repeatable | Yes | per event/signal |

## Trace

- Constant: `COMMUNITY_COMPLAINT_KINDS` = `['drift','odour','runoff','noise','trespass','crop_damage']` (`src/farmbench/engine/community.ts:122`).
- Mapping: `complaintEventId` maps each kind to a catalog event id (`:156`).
- Handler: `applyCommunityComplaintEvents` iterates active events, maps event id → kind, and records a complaint (`:1370`); its doc states all six kinds are covered (`:1368`).
- Tool: `file_complaint` (`src/farmbench/tools/registry/community.ts:1568`) validates the kind against `COMMUNITY_COMPLAINT_KINDS` (`:1583`) and rejects unknown kinds with the valid list (`:1588`).
- Source symbols: `src/farmbench/engine/community.ts:122`, `:156`, `:1370`; `src/farmbench/tools/registry/community.ts:1568`.
- Evidence class: source-verified.

## Notes

The taxonomy is genuinely six-wide, not drift-only. Drift and runoff target the nearest sensitive neighbour; other event kinds target `neighbours[0]` (`src/farmbench/engine/community.ts:1402`), which is spatially arbitrary (Low, FB54-L3).
