# Stage 5 — Deadline slice

Does `buildObservation` merge both horizons into deadlines without dropping the long ones?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `Observation.deadlines` (observe.ts:2485, 3520) |
| Reachable | Pass | `publishedDeadlines` in `buildObservation` |
| Executed | Not re-probed | — |
| Effective | **Partial** | long named entries are merged (observe-views.ts:3473), but the prompt slice keeps only 8 (prompt.ts:459) |
| Observable/recoverable | Pass | enabling tools retained for all deadlines before the cap (prompt.ts:345-347) |
| Settled/durable | n/a | read-only |
| Repeatable/economical | Pass | pure |

- Merge: `[...nearTerm, ...named, ...dec10Fallback].sort(daysUntil)` (observe-views.ts:3464-3494).
- Long entries are merged, not dropped, at the observation layer. The prompt truncation is the only place they can be hidden (F05-3).
- `obligationDeadline` no-wrap (F05-1) can place a negative-day entry first.
- Source symbol: `src/farmbench/engine/observe-views.ts#publishedDeadlines`, `src/farmbench/providers/prompt.ts#truncatePromptToFloor`.
- Evidence class: source-verified.
