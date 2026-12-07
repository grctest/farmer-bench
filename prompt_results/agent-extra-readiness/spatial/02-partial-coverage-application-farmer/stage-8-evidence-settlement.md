# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee holds, or is the mechanic cosmetic?

Verdict: **Partially functional; not runtime-probed.**

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Zone soil and grid quality readouts exist. |
| Reachable | Yes | Observe tools. |
| Executed | Not re-probed | No dispatcher probe authorised. |
| Effective | Partial | Deposit and spray damage are real; buffers and weather are not. |
| Observable/recoverable | Partial | No per-cell application or buffer readout. |
| Settled/durable | Yes | `zoneSoils` and `gridQuality` persisted. |
| Repeatable/economical | Yes | Seeded deterministic paths. |

## Per-stage trace

- Tool/schema: zoned fertilize/manure/spray orders.
- Registration/availability: `applyZoneDECommit`.
- Handler: E kernels.
- Engine mutation: `zoneSoils`, zone pest/disease/spray damage.
- Scheduler/Night caller: `scheduler/index.ts`.
- Persisted state/invariants: `zoneSoils`, grid store.
- Observation/alert: zone detail, `get_grid_status`.
- Ledger/NAV: zone crop value and harvest quality.
- Source symbol: `crop-zone-commit.ts#applyZoneDECommit`.
- Evidence class: source-verified; runtime not re-probed.

## Assessment

The "half-field burns locally" claim is true at the deposit and spray-damage level. The "respects buffers" claim is false: buffers are advisory. The "spread pests" claim is true but weakly coupled. A fixed-seed probe comparing a half-field 2x pass to a whole-field 1x pass would settle the economic question; it was not run.
