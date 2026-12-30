# 07 — Feedback

**Question:** after acting, does the opportunity feed update to reflect the new state?

**Outcome:** **Yes at the engine/`get_observation` level; unreliable at the text-prompt level.** Every observed action changed the next `get_observation` slice, but the default prompt build can trim the opportunities section away entirely, so a text-only agent may not see the feedback.

## Contract (documented)

- `lat.md/tools.md#Observations` — "The provider loop rebuilds this view per round and trims it to the discovered context window."
- `lat.md/tools.md#Dispatcher sessions` — a tool call returns a replacement `FarmState` that the dispatcher commits; observations are projected from the committed state.

## Source trace (with live callers)

- `buildObservation` is recomputed from `state` on each call: `src/farmbench/engine/observe.ts:5509`, opportunities rebuilt at `:5999`. No memoization of the opportunity list.
- The prompt path caches by state identity + view version (`providers/prompt.ts` observation cache) so a committed state change invalidates the cached observation.
- Prompt trimming: `providers/prompt.ts:864-869` replaces `opportunities` with `[]` as an early budget trim unless `preserveDecisionSections === true`; `providers/session.ts:792` does not pass that flag.

## Observed evidence (`seed 1`)

- `manage_bees establish` → next `get_observation` adds `bees` and `apiary,bees` domains.
- `record_ancillary_income` → next `get_observation` adds `custom_work` to the slice.
- `buy_land` → next `get_observation` changes the critical slot from `sell_cull` to `sell_structure`.
- `buildDayPrompt(session, 1)` (default 12,000-char budget) → `window.trimmedSections` includes `"opportunities"`; the prompt text does not contain `get_profit_levers`. So on the default text-only budget the feedback is not visible in the prompt.

## Findings

- **What works:** state-driven feedback is immediate and deterministic for `get_observation` callers. There is no stale cached slice after a committed action.
- **Missing / broken:** feedback is suppressed in the default prompt window by the trim order; the observation exposes no "changed since last round" summary for opportunities (unlike the previous-day result), so an agent that only reads the prompt may not notice rotation.
- **Evidence class:** `source-verified`, `runtime-probed (seed 1)`.

## Fix pointers

- **F-02** in [findings-and-fixes.md](findings-and-fixes.md): preserve a compact opportunity digest/count in the trimmed prompt (or set `preserveDecisionSections` in `providers/session.ts`), so state-driven rotation is actually observable to text-only agents.

