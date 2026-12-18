# Stage 3 — Provider view

**Question (section 3.3):** does `providerVisibleTools` hide only gated placeholders, not usable info tools?

## What works (source-verified)

- `src/farmbench/tools/registry.ts#providerVisibleTools` (line 968-970) returns `[...TOOL_REGISTRY, ...ALIAS_TOOL_ENTRIES].filter(isAgentAdmitted)`. `isAgentAdmitted` (line 962) is exactly `tool.placeholder !== true && tool.agentSafe !== false`. So it hides only placeholders and tools explicitly marked unsafe for agents; it never filters by phase or farm state and therefore never hides `get_info_network` or `scout_field_visit` (both placeholder-free and agent-safe).
- `src/farmbench/tools/registry.ts#PLACEHOLDER_TOOL_NAMES` (line 1136) is derived from the same `placeholder === true` predicate, and `src/farmbench/tools/registry.ts#nonPlaceholderTools` (line 1091) exposes the registry minus placeholders. The docs back this: `lat.md/tools.md#Tool registry` ("Placeholder tools stay registered for operators but are hidden from providers via `providerVisibleTools`").
- `src/farmbench/tools/registry.ts#installRegisteredToolNames(providerVisibleTools())` (line 973) publishes the live provider-visible name set to enabling-tool validation (`src/farmbench/engine/enabling-tool-integrity.ts`), and `assertRegisteredToolsInstalled` (line 975) fails closed on an empty registry. So a text-only agent cannot be pointed at a placeholder name by an alert hint.
- `src/farmbench/tools/registry.ts#exportToolSchemas` (line 1157) also projects from `providerVisibleTools()` (line 1171), so the exported schema set and the declared provider set share one admission authority.

## What is broken or missing

- `providerVisibleTools` is deliberately **not phase/state aware**. It answers "is this tool agent-safe?" not "can this tool be called now?". Any consumer that mistakes it for the callable set (e.g. the validity boundary check in stage 8) will report parity that says nothing about phase gating. This is finding F4's root and the documented F4 from the prior audit ("provider-visible and state-available sets are different authorities").
- `src/farmbench/tools/registry.ts#nonPlaceholderTools` (line 1091) has **no production or test caller** in this checkout (grep-verified: only its definition and a mention in an unrelated report). It is a published helper with no live caller — a minor dead-surface defect under the prompt's own "published helper with no caller is a defect" rule.

## How to fix

- Keep `providerVisibleTools` as the safety projection but document/differentiate it explicitly, as the prior audit suggested: name it "declared agent-safe tools" and reserve "available this session" for `availableToolsForState`/`availableTools`.
- Either give `nonPlaceholderTools` a live caller (use it in `exportToolSchemas`/validity in place of the duplicated filter) or remove it from the public surface.

**Live-caller chain:** `providerVisibleTools` (`registry.ts:968`) ← callers: `registry.ts:973` (`installRegisteredToolNames`), `registry.ts:1171` (`exportToolSchemas`), `validity/capabilities.ts:251,313`, `validity/production-verifiers.ts:113`, `validity/evidence.ts:488`. `PLACEHOLDER_TOOL_NAMES` (`registry.ts:1136`) ← callers in `tests/unit/providers/session-schema-parity.test.ts:87` and `tests/unit/zz-todo-v3-contracts.test.ts:341`.
