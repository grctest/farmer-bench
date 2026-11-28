# Stage 5 — Rest and resume — solo do-it-yourself farmer

**Verdict: Fully functional. Evidence: source-verified.**

Sleep/Night settlement, carry-over, `autoResumeDecision`, repair/weather recovery and `activate_work_order` must preserve resumable orders across a rest day without hiring.

## Evidence matrix

| Gate | Symbol / action | Current source | Evidence |
|---|---|---|---|
| Resume decision | `engine/scheduler/carry-over.ts#autoResumeDecision`, `#applyResumeCancel` | live Night scheduler + tool callers | source-verified |
| Injury-safe cancel | `engine/scheduler/index.ts:1881–1904` | `!(ownerPaused && ownerUnavailable)` suppresses stale auto-cancel | source-verified (SOLO-04 resolved) |
| Owner pause | `pausedReason === 'paused_owner_injury'` | `:1893–1895` | operator pause does not auto-resume while unavailable | source-verified |
| Recovery tool | `rest_until_fit`, `activate_work_order` | registered | no-hire resume path | source-verified |
| Sunk cost | stale cancel notice | `STALE_PAUSED_ORDER` notice with day/year id | honest sunk cost for genuinely stale orders | source-verified |

## Trace

- **Exposed / reachable:** resume and rest tools provider-visible.
- **Executed / effective:** orders survive a rest day when conditions permit; weather-paused orders resume via `autoResumeDecision`.
- **Observable / recoverable:** specific cancel/resume notices; countdown in `get_work_orders`.
- **Settled / durable:** paused orders persist across Night and year boundary (absolute run-day TTL).
- **Repeatable:** second resume cycle works; guard paths fail safely.

## What works
Both stale gaps are fixed: recovery-day disclosure (SOLO-02) and injury-safe auto-cancel suppression (SOLO-04).

## What is broken or missing
No active finding at this stage.

## How to fix
None required.
