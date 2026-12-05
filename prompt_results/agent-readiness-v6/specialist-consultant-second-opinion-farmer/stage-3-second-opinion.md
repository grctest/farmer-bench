# Stage 3 — Second opinion

Claim class: source-verified.

## Evidence matrix

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | **Fail** | Schema (`registry/consultation.ts:43-60`) has no `secondId/second_id` property; handler `resolve_second_opinion` calls `resolveSecondOpinion(state,id,clock,seed)` with **no secondId argument** (`:277-284`) — engine's two-reply branch is unreachable via public tools |
| Reachable | Partial | Reachable only as single-source clearance (below) or direct engine call (tests/commands) |
| Executed | Partial | Engine `resolveSecondOpinion` (`consultation.ts:1007-1103`): gate target ∈ {agronomist+crop, nutritionist+nutrition}, resolved, not already resolved (`:1019-1028`). With `secondId`: requires second resolved + same topic (`:1031-1044`), confidence=min(two) (`:1055-1058`), `cleared` = target actionable/conflict-held AND second actionable (`:1045-1062`) — **suggestions need not agree** (treat vs no_action both actionable ≥0.6 → cleared). Without: seeded `extension_bulletin` draw, cleared if confidence≥0.6 (`:1070-1092`), costCents 0 |
| Effective | Partial | `cleared` lifts conflict-verification holds (`consultation.ts:815` ration/spray path; `field-work-resistance.ts:199` spray resistance hold) — consequential, but free-path clearance makes paid second reply optional |
| Observable/recoverable | Partial | Status/action returns only `{id, cleared}` (`registry:285-296`); reconciled/sourceIds written on record (`:1063-1069`) but `sourceId` still reports `extension_bulletin` even in two-reply branch |
| Settled/durable | Pass | Stamped once (`secondOpinion!==undefined` guard `:1025`); persists in consultations seam |
| Repeatable/economical | Fail | Free legacy clearance (cost 0, no fee, no lag) vs paid path (second consult fee+lag) — rational agent never buys the second reply. Prompt F111-01 confirmed in narrowed form (engine reconciliation exists; public wiring missing) |

## Trace

`manage_consultation action=resolve_second_opinion {id}` → handler (no secondId) → engine legacy branch → stamp `secondOpinion{sourceId:'extension_bulletin',cleared}` → downstream holds read `cleared`. Two-reply branch trace exists only engine-internal: handler → (never) → `secondId` lookup → agreement-blind clearance.
