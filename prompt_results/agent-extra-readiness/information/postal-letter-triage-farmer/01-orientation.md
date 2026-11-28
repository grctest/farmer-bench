# Stage 1 — Orientation

**Question:** do `buildObservation` and the info reads surface delivered letters, their required actions and enabling tools?

## What works

- `lat.md/information-programs.md#Physical letters and light triage` specifies that letter alerts feed `buildObservation` and that `manage_mail` is the single entry point. The live chain is `src/farmbench/engine/letters.ts#lettersAlerts` → `src/farmbench/engine/observe.ts#buildObservation` → `src/farmbench/tools/registry/observe.ts#get_observation`. **[source-verified]**
- `manage_mail` `list` publishes per-letter `arrivalDay`, `dueDay`, `expiresAt`, `fresh`, `subject`, `opened`, `flagged`, `routedTo` and an alert count (`src/farmbench/tools/registry/letters.ts:123-142`), and `open` publishes `requiredAction`, `requiredActionArgs` and the `receive -> open -> route` chain (`registry/letters.ts:144-162`). **[source-verified]**

## What is broken / missing

- The `Available tools:` discovery line is built in `src/farmbench/providers/prompt.ts:447` and is absent from the `get_observation` payload (`registry/observe.ts:306-323`, which returns `buildObservation` + `rumours` only). A tool-only agent reading observations cannot discover `manage_mail`. Finding F4 (LOW). **[source-verified]**

## How to fix

- Publish a bounded `availableTools` array in `buildObservation` derived from `availableTools(session)`, or document that discovery is prompt/native-schema only (mirrors the same finding in `registry-visibility-farmer`). Exact symbol: `src/farmbench/engine/observe.ts#buildObservation`.
