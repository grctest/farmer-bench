# Stage 5 — No duplicate validation

Requirement: the check must not fire twice or accept the reference after a reload.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `validateRegisteredToolReference`, `installedRegisteredToolNames` (`src/farmbench/engine/enabling-tool-integrity.ts:100-171`) | source-verified |
| Reachable | Many observation sites call the validator (`engine/observe.ts`, `observe-alerts.ts`, `observe-views.ts`, `tools/registry/*`) | source-verified |
| Executed | Each call is a pure function over the installed set | source-verified |
| Effective | No side effect is duplicated by repeated calls; the first failure short-circuits the hint to a fallback in callers (`observe-alerts.ts:3500-3508`) | source-verified |
| Observable | Same deterministic result each call | source-verified |
| Settled/durable | Installation is a module-global set (`enabling-tool-integrity.ts:93`) | source-verified |
| Repeatable/economical | **Nuance:** a module reload resets `installedToolNames` to `undefined`, restoring pass-through until the registry reinstalls names | source-verified |

## Trace

The validator has no counter or state mutation, so calling it twice cannot "fire twice" in a harmful sense; it returns the same structured result. `noticeEnablingTool` resolves once and callers fall back when it fails (`src/farmbench/engine/observe-alerts.ts:3497-3510`). The installation set is process-global (`enabling-tool-integrity.ts:93-104`); a reload of the module creates a fresh `undefined` set, so validation passes through again until `installRegisteredToolNames` runs. Session boot's `assertRegisteredToolsInstalled` is what restores fail-closed behaviour (`enabling-tool-integrity.ts:113-131`). This matches the documented boot contract but is the one way a "reload" can temporarily accept a reference.

Finding: **L1** in [findings-and-fixes.md](findings-and-fixes.md).
