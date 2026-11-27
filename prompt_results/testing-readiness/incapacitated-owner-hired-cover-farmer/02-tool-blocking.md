# 02 — Owner-only tool blocking

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: dispatcher blocks owner-only tools listed in `OWNER_CAPABILITY_TOOLS` and names `assign_task`/`delegate_work_order`/`hire_worker` as alternatives.

## Observed implementation

- `src/farmbench/engine/owner-exposure.ts:137` — `OWNER_CAPABILITY_TOOLS: Readonly<Record<string, OwnerCapability>>` is the authoritative map. `requiredOwnerCapability(toolName)` at `:163-166` returns `OWNER_CAPABILITY_TOOLS[toolName]`.
- `src/farmbench/runner/dispatcher.ts:1086-1120` — `invokeToolCore` reads `requiredOwnerCapability(name)`; if the capability appears in `state.extendedSystems.ownerInjury.blockedCapabilities`, it returns `OWNER_CAPABILITY_BLOCKED` with `{tool, capability, alternatives: blockedAlternatives(availableTools(session), crewHired), expectedRecoveryDay}` (`:1104-1116`). The available alternatives are filtered against actually available tools and hired-crew count.
- The rejection is idempotency-cached under the call id (`:1118`).

## Stale citation (F-1)

The prompt lists `OWNER_CAPABILITY_TOOLS` under `runner/dispatcher.ts`. The dispatcher imports/uses `requiredOwnerCapability` but does **not** define the table; the definition is `engine/owner-exposure.ts:137`. An auditor following the prompt path will not find the symbol in the cited file.
