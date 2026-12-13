# Stage 6 - Action

## Contract

The agent must be able to act on a surfaced opportunity through a real tool and
settle it in state.

## What works (source-verified)

- Every observed opportunity carries `tool`, `label`, `requires` and
  `enablingTool` (`engine/observe.ts:3641-3655`), and the tool name is checked
  against the live registry with `validateRegisteredToolReference`
  (`engine/enabling-tool-integrity.ts:158-171`) before it is published.
- The advertised tool is the canonical authority from `PROFIT_OPPORTUNITIES`;
  the power-export case is rewritten to the metered tool when a meter exists
  (`profit-opportunities.ts:1044-1052`).
- The same lever set curates the prompt's visible tool list
  (`providers/prompt.ts:357-367`), so a surfaced lever's tool stays in the
  advertised names when the list is not truncated at 200.
- The underlying actions are ordinary registered tools (e.g. `plant_field`,
  `sell_spot`, `hedge_futures`, `enroll_ecosystem_market`), so they settle
  through the normal dispatcher transaction path
  (`lat.md/tools.md#Dispatcher sessions`).

## What is broken or missing

- **O-05 (Low):** when validation fails, the opportunity is dropped silently
  instead of being published with a safe fallback (see
  `findings-and-fixes.md`).
- `requires` is free prose and is not checked against any gate; the only real
  gate is `opportunityAvailable` (`profit-opportunities.ts:502-737`). If the
  two ever drift, the agent reads a prerequisite that is neither verified nor
  actionable.
- The observation does not say which argument to pass for levers whose tool
  needs one beyond the embedded `action=` hint.

## Evidence

| Claim | Source |
| --- | --- |
| Row shape and validation | `observe.ts:3641-3655`; `enabling-tool-integrity.ts:158-171` |
| Power-export rewrite | `profit-opportunities.ts:1044-1052` |
| Tool list curation | `prompt.ts:357-367` |
| Availability gate | `profit-opportunities.ts:502-737` |

Whether a surfaced lever settles in a live run: **not re-probed**.
