# Stage 4 - Carry-over

## Scope

`get_work_order_resume`, `set_resume_conditions` and `resume_work_order`: standing
rules and assets persist, paused orders revalidate windows/conditions/resources,
stale orders cancel with priced sunk cost, and automation does not silently
auto-resume operator pauses.

## Trace

- `get_work_order_resume` (`tools/registry/scheduler.ts:1137-1210`) is read-only,
  phase `*`. With a work-order id it evaluates the paused order through
  `autoResumeDecision` (`engine/scheduler/carry-over.ts:640-749`) and returns
  `allowed`, `action`, `decisionCode`/`reason` and the sunk cost for a cancel.
- `set_resume_conditions` (`scheduler.ts:1211-1272`) attaches
  `min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks` or clears
  them; malformed input is caught as `VALIDATION_ERROR`.
- `resume_work_order` (`scheduler.ts:1273-...)` rejects caller-supplied observed
  conditions (engine-derived), requires an operator, revalidates through
  `autoResumeDecision`, cancels with a priced sunk cost when the decision is
  `cancel`, and otherwise requires a serviceable machine binding.
- `autoResumeDecision` order: 21-day cap and pausable kind cancel; closed work
  window hold; closed agronomic window cancel; plow obligation hold; an
  `operator` pause is never auto-resumed unless explicitly allowed; missing
  observed conditions hold; unmet resume conditions hold; no operator hold; else
  resume.
- `applyResumeCancel` (`carry-over.ts:759-805`) cancels the order, posts the sunk
  cost as `losses` debit / `cash` credit and emits a `WEATHER_WINDOW_CLOSED` notice.
- Standing automation rules and assets live in `state.automation.rules` and
  `state.extendedSystems.automationAssets`, so they survive a pause/resume.

## Evidence matrix

| Tool/schema | Registration/availability | Handler | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Evidence class | Gate verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `get_work_order_resume` | scheduler entry, `*`, readOnly | scheduler handler | none | none | reads paused orders and conditions | decision + sunk cost | none | `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` | source-verified | Exposed pass; Observable pass |
| `set_resume_conditions` | scheduler entry, `M/A/E` | scheduler handler | writes `order.resumeConditions` | read by Night revalidation | `workOrders[].resumeConditions` | resume readout | none | `src/farmbench/engine/scheduler/carry-over.ts#resumeConditionsMet` | source-verified | Exposed pass; Executed pass |
| `resume_work_order` | scheduler entry, `M/A/E` | scheduler handler | activates or cancels with sunk cost | none | work orders, ledger | decision code + reason | losses/cash on cancel | `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel` | source-verified | Exposed pass; Executed pass |

## Gate assessment

- **Exposed/Reachable/Executed:** pass - all three are registered and the cancel path
  is real.
- **Effective:** pass - operator pauses are explicitly held
  (`carry-over.ts:714-723`), caller-observed conditions are refused by
  `resume_work_order`, and resume conditions are re-checked against observed state.
- **Observable and recoverable:** pass - the decision code and sunk cost are
  reported before a cancel.
- **Settled and durable:** pass - the sunk cost is booked once with a deterministic
  notice id; zero-cost cancels leave the ledger unchanged.
- **Repeatable and economical:** not established.
