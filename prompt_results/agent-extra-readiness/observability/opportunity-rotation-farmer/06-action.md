# Stage 6 - Action

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Every observed opportunity resolves to a registered tool before publication:
  `validateRegisteredToolReference(item.tool)` in `visibleProfitOpportunities`
  (profit-opportunities.ts:1058-1059) and again in `buildObservation`
  (observe.ts:4337-4351), so the agent never follows a phantom tool.
- Each observation row carries `id`, `tool`, `label`, `requires` and `enablingTool`
  (observe.ts:4342-4349), enough for a text-only agent to act.
- The underlying tools are real handlers across domains (for example
  `sell_spot`, `order_imagery`, `apply_soil_amendment`, `build_fish_pond`), and a
  successful action mutates state and settles through the ledger.

## What is broken or missing

- The row names a tool but not the arguments or the entity (field, herd, lot) it
  applies to, so the agent must derive them.
- Some levers share one tool (multiple sell-side levers map to different tools but
  some bootstrap levers point at the same purchase tool); the mapping is not
  one-to-one and the row does not say which sub-action.

## Fix

- Include a bounded `hint`/`targetArgs` (for example the field or product id) and the tool's `action` when the tool is a dispatcher-style multi-action tool.
