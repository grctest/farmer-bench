# Stage 1 — Orientation

Does the agent see delivered letters, their required actions and enabling tools before acting?

## What works

- `lettersAlerts` (`src/farmbench/engine/letters.ts:433`) emits `event` alerts for arrived, unrouted letters with `daysToDue`, `overdue` severity escalation and `enablingTool: 'manage_mail'`. **[source-verified]**
- Live caller chain: `lettersAlerts` → `src/farmbench/engine/observe-views.ts:2884` (alert aggregation) → `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/tools/registry/observe.ts:301` `get_observation` (`order: 0`, phase `'*'`) and `src/farmbench/providers/prompt.ts#buildDayPrompt`. **[source-verified]**
- `manage_mail` `list` action reports per-letter id, arrival/due/expiry, `fresh`, `opened`, `flagged`, `routedTo` and alert count; `open` returns the template, `requiredAction`, `requiredActionArgs` and `prerequisiteChain: 'receive -> open -> route'` (`src/farmbench/tools/registry/letters.ts:109-148`). **[source-verified]**

## What is broken / missing for an agent

- The `Available tools:` line is **not** part of `get_observation`'s payload. It is assembled in `src/farmbench/providers/prompt.ts:447` from `visibleToolNames(...)`. Source-verified: `get_observation`'s `data` is `buildObservation(...)` plus `rumours` (`registry/observe.ts:309-322`). An agent reading only the tool payload will not find `manage_mail` advertised there; discovery depends on prompt text and native schemas. **[source-verified]**
- `manage_mail` is absent from the argument-key fallback tables (`src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:678`, `fallbackArgKeysFor:881`); `letterId`, `tool_name`/`toolName`, `flagged` and `count` appear in none of them. The generated schema is closed (`src/farmbench/tools/registry.ts#fallbackInputSchema:256-268`, `additionalProperties: false`). **[source-verified]**

## Fix

Add `manage_mail: ['action','letterId','letter_id','toolName','tool_name','count','flagged']` to `TOOL_ARG_KEYS_BY_NAME` in `input-schema-fallbacks.ts` so `fallbackArgKeysFor('manage_mail')` admits the handler's real arguments; alternatively give the tool a hand-written `inputSchema` in `registry/letters.ts`.
