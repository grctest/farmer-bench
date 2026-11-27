# Stage 4 — Dormant pruning and annual work (`peach`)

**Verdict: Partially functional.** Window, annual guard, payment and ×0.85 penalty live; capacity bypassed.

## Evidence matrix

| Claim | Class | Source | Result |
|---|---|---|---|
| Dormant window 350–60 wrap | S | `perennial-blocks.ts:62–63`, `#inWindow:201–203`, `pruneBlock:289` | pass |
| Once-per-year `lastPruneYearIndex` | S | `perennial-blocks.ts:292–294` | pass |
| `acres × 22,000¢` via `applyBlockWork` | S | `perennial-blocks.ts:295–314`, `:364–397` | pass |
| Unpruned ×0.85 reaches harvest | S | `perennial-blocks.ts:648`, `:454` | pass |
| Prune alert with enabling tool, severity high when >30 days late | S | `perennial-blocks.ts#perennialBlockAlerts:711–725`; `observe-views.ts:2794` | pass |
| Crew capacity charged | S | no scheduler caller | fail P-07 |

## Trace

`prune_perennial_block` (order 148) → handler `registry/perennial-blocks.ts:108–125` echoes window → `pruneBlock` → `applyBlockWork` patches stamps, posts one `labor`/`cash` pair → no work order or Night pass (`labor-system.ts#runNightDomainPasses:627`) → alert reaches `buildObservation` → ledger balanced, NAV unchanged → `invariants-extra.ts:382–399`. Rejections (`PRECONDITION_FAILED`, `INSUFFICIENT_FUNDS`, etc.) preserve state; retry in next window.
