# Stage 4 - Carry-over

**Verdict: Partially functional. Rule and asset persistence is clean and explicit resume is gated, but a caller-chosen pause reason can get an operator pause auto-resumed at Night (P-39-01).**

Standing automation rules and assets live in farm state, not in work orders, so they survive phase and year boundaries. Paused work orders are re-validated on every resume: a 21-day pause cap or a closed agronomic window cancels the order and books sunk cost; unmet gates and a missing operator hold it; only then does it resume. The documented rule is that an operator pause is never resumed automatically - with one Night exception for pauses whose reason reads `machine breakdown`.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_work_order_resume` | `scheduler.ts:1161` | source-verified |
| Exposed | `set_resume_conditions` | `scheduler.ts:1235` | source-verified |
| Exposed | `resume_work_order` | `scheduler.ts:1297` | source-verified |
| Reachable | paused orders only | `VALIDATION_ERROR` "order is not paused" (`scheduler.ts:1326-1332`) | source-verified |
| Executed | re-validation | `autoResumeDecision` (`carry-over.ts:665-782`) | source-verified |
| Effective | pause cap and window close cancel | `isPastAutoCancelThreshold` (`:105`), cancel branches (`:674-700`, `:727-736`) | source-verified |
| Effective | stale cancellation books sunk cost | `applyResumeCancel` (`:784-831`) posts losses/cash with a unique notice id | source-verified |
| Effective | operator pause held by default | `order.status === 'paused_operator' && allowOperatorResume !== true` → hold (`:737-746`) | source-verified |
| Effective | observation-supplied gates | `resumeConditionsMet` (`:228`) with engine-derived `observed` (`scheduler.ts:1525-1545`) | source-verified |
| Effective | caller cannot supply observed conditions | `hasCallerObserved` rejection (`scheduler.ts:1339-1351`) | source-verified |
| Effective | explicit resume can lift operator pause | `resumeContextFor` sets `allowOperatorResume: true` (`scheduler.ts:1528-1545`) | source-verified |
| Effective | Night recovery pass can lift a breakdown pause | filter `paused_operator && pausedReason === 'machine breakdown'` (`scheduler/index.ts:1782-1795`) with `allowOperatorResume: true` (`:1858`) | source-verified |
| Effective | caller chooses the pause reason | `pause_work_order` reads `reason` (`scheduler.ts:461-482`), stored verbatim as `pausedReason` (`work-orders.ts:799-822`) | source-verified |
| Observable | resume plan and counts | `get_work_order_resume` data (`scheduler.ts:1480-1505`) | source-verified |
| Settled | cancellation only posts a priced sunk cost | `applyResumeCancel` (`carry-over.ts:807-820`) | source-verified |
| Repeatable | resume re-binds a qualified operator | qualification checks (`scheduler.ts:1355-1380`, `scheduler/index.ts:1827-1838`) | source-verified |
| Runtime | a season of pauses | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Rules and assets are independent of work-order carry-over | `state.automation.rules`, `automationAssets.assets` persisted on farm state | source-verified |
| Weather/zone pauses can auto-resume; operator pauses cannot by default | `resumeWeatherPausedOrders` filter (`scheduler/index.ts:1685-1694`), hold branch (`carry-over.ts:737-746`) | source-verified |
| A breakdown pause can auto-resume at Night | `scheduler/index.ts:1782-1858` | source-verified |
| The breakdown reason is caller-writable free text | `pause_work_order` (`scheduler.ts:461-482`) | source-verified |
| Stale cancel prices sunk cost once | `postLedgerEntry` with unique notice id (`carry-over.ts:784-831`) | source-verified |

## Gaps

- **P-39-01 (Medium):** `pause_work_order` accepts an arbitrary `reason` string and stores it as `pausedReason`; the Night recovery pass auto-resumes any `paused_operator` order whose reason equals `machine breakdown` with `allowOperatorResume: true` (`scheduler/index.ts:1782-1858`). An agent that pauses with that phrase (accidentally or on purpose) loses its operator pause at the next Night, which contradicts "operator pauses are never resumed automatically" (`carry-over.ts:737-746`). Fix: replace the free-text reason with a typed pause cause written only by the engine's breakdown path (for example `pauseCause: 'breakdown' | 'operator'`), and key the recovery pass on that field.
- Whether `applyResumeCancel`'s sunk-cost booking can double-charge work that was already paid at order start was not established; marked not verified.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
