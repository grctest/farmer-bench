# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** Both tools are registered exactly once, are provider-visible, and the description publishes all eight check kinds; but the exported schema leaves `checkKind` as an untyped string with no enum and no required alternative, so schema-only discovery of the eight alternatives is absent. Runtime was not re-probed.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | One registry entry each; no placeholder/shadow; no duplicate name (source-verified). |
| Reachable | Pass | No `available` predicate or domain prerequisite on either entry; phase 'M/A/E' and '*' respectively (source-verified). |
| Executed | Pass | Dispatcher resolves by name and validates before handler (source-verified). |
| Effective | Partial | `checkKind` is an untyped property in the exported schema; the eight values exist only in prose + `VERIFY_CHECK_KINDS` (source-verified). |
| Observable+recoverable | Partial | Invalid kind returns `VALIDATION_ERROR` with `validCheckKinds`; no enum in schema (source-verified). |
| Settled+durable | N/A | Registration-only stage. |
| Repeatable+economical | Pass | Static registry, deterministic sorted order (source-verified). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol (file:line) | Result |
|---|---|---|---|
| `verify_field` registered once, domain `scheduler`, action `verify`, phase `M/A/E` | source-verified | `src/farmbench/tools/registry/scheduler.ts:511-519` (name at 514) | Pass |
| `verify_ecosystem_credits` registered once, domain `ecosystem_markets`, action `verify`, phase `*` | source-verified | `src/farmbench/tools/registry/advanced-systems.ts:1456-1464` (name at 1459) | Pass |
| No duplicate registration; uniqueness asserted at module load | source-verified | `src/farmbench/tools/registry.ts:432-441`; sole name hits at `scheduler.ts:514` and `advanced-systems.ts:1459` | Pass |
| Provider visibility excludes placeholders only | source-verified | `src/farmbench/tools/registry.ts:519-522`, `564-569` | Pass |
| Exported schema is generated fallback, not hand-written | source-verified | `src/farmbench/tools/registry.ts:386-397`, `242-256`; `src/farmbench/tools/input-schema-fallbacks.ts:574-590` | Partial |
| `checkKind` untyped in exported schema; eight kinds live in `VERIFY_CHECK_KINDS` | source-verified | `input-schema-fallbacks.ts:904-920` (`toolArgSchema` returns `{}` for `checkKind`); `src/farmbench/engine/state/foundation-seams.ts:59-71` | Partial |
| All eight kinds discoverable from description prose | source-verified | `scheduler.ts:518-519` | Pass |
| Handler validates against the closed eight-kind list | source-verified | `scheduler.ts:550-571` | Pass |
| No shadow registration in prior design map | committed-artifact | `lat.md/agent-readiness.md:91` (ecosystem group has no duplicate/shadow) | Historical |

## Full operational trace

- **Public tool/action + exact schema.** `verify_field` (`scheduler.ts:514-519`): generated closed schema from `fallbackInputSchema('verify_field','scheduler')` (`registry.ts:243-256`) with keys from `fallbackArgKeysFor` (`input-schema-fallbacks.ts:574-590`) and the per-tool JSON table, which includes `checkKind`, `workOrderId`/`work_order_id`, `machineId`, `operatorId`, `zoneId`, `rationComponentsFed`/`Expected`, `grainMoisturePct`, `instructionText`. `toolArgSchema('checkKind')` returns `{}` (`input-schema-fallbacks.ts:904-920`) — no enum, no `required`. `verify_ecosystem_credits` (`advanced-systems.ts:1459-1464`): generated schema with `recordId`, `field_id`, `loggedActions`, `practice`, `practiceVerified`, `measurementUncertaintyPct`; snake `field_id` is mirrored to `fieldId` at the invoke boundary (`registry-types.ts:206-219`, `dispatcher.ts:1387`).
- **Registration / availability predicate.** `TOOL_REGISTRY` is built once from ordered domain arrays (`registry.ts:113-193`, `380-429`); `schedulerToolEntries` is spread at line 133 and `advancedSystemsToolEntries` at 187-189. Neither tool has an `available` or `prerequisite` field, so `availableToolsForState` (`registry.ts:498-517`) filters only by phase; `isToolAvailableInPhase` (`registry-types.ts`) admits `M/A/E` and `*` respectively. `providerVisibleTools` (`registry.ts:520-522`) and `exportToolSchemas` (`registry.ts:586-645`) expose both. No runtime probe performed.
- **Handler.** `verify_field` handler `scheduler.ts:520-948`; `verify_ecosystem_credits` handler `advanced-systems.ts:1465-1522`. Both reached only through `invokeTool`/`invokeToolCore` (`dispatcher.ts:798`, `881`).
- **Engine mutation.** Registration stage; no mutation. Check-kind vocabulary is consumed by the handler at `scheduler.ts:556-571` and persisted as `effectData.checkKind` at `scheduler.ts:684`.
- **Scheduler/Night caller.** None for discovery; phase gating lives in `registry.ts:452-468` and `registry-types.ts`.
- **Persisted state + invariants.** `verify_field` effect data is constrained to the closed kind list by `EFFECT_VERIFY` (`src/farmbench/engine/state/invariants-foundation.ts:803`) and operation/effect coupling (`src/farmbench/engine/state/invariants.ts:478-491`). No discovery state is persisted.
- **Observation/alert.** Discovery is via `exportToolSchemas()[].description`; an invalid `checkKind` returns `VALIDATION_ERROR` with `validCheckKinds: [...VERIFY_CHECK_KINDS]` (`scheduler.ts:562-570`). No status tool for check-kind history.
- **Ledger/NAV settlement.** None at this stage.
- **Exact source symbols.** `registry.ts#TOOL_REGISTRY` (380), `#TOOL_BY_NAME` (432), `#availableToolsForState` (498), `#providerVisibleTools` (520), `#exportToolSchemas` (586), `#fallbackInputSchema` (243); `input-schema-fallbacks.ts#fallbackArgKeysFor` (574), `#toolArgSchema` (904); `foundation-seams.ts#VERIFY_CHECK_KINDS` (60); `scheduler.ts#verify_field` (514); `advanced-systems.ts#verify_ecosystem_credits` (1459).
- **Evidence class.** All claims above are **source-verified** from current source; the prior-audit duplicate-registration note is **historical/committed-artifact**; no **runtime-probed** evidence.

## Findings raised

- **FVI-09 (Medium)** — exported `verify_field` schema does not enumerate the eight check kinds or require the identifying arguments.
- **FVI-13 (Low)** — `check_kind` snake alias is absent from the exported fallback table, and a machine id is required even for standalone audits (covered in stage 5).
