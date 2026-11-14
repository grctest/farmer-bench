# 06 — Tool boundary: real schemas, one error taxonomy, transactional handlers

Sources: PB-1, PB-3, PB-8, PB-9 · CS-6, CS-7, CS-8, CS-9 · EH-2, EH-4 · PF-9.

## Goal

The dispatcher boundary — not each handler's mood — decides what valid input is
and what failure looks like. After this task: every tool has a real schema that
validates before invocation; invalid input returns `VALIDATION_ERROR` (never a
throw, never a silent default); handler exceptions become structured envelopes;
error codes and arg spellings are uniform; spray-label logic has one evaluator;
and tool lookup is indexed.

## Background (as-is)

- `runner/dispatcher.ts:1002` — `tool.invoke(state, normalizeToolArgKeys(args),
  …)` with no `try/catch` and no schema validation. Handlers disagree:
  coded errors (`UNKNOWN_LOT`/`UNKNOWN_MACHINE`/`UNKNOWN_ID`), throws
  (`tools/registry/storage.ts:138-139,234-245` throw `RangeError` on agent input),
  silent defaults (`numberArg(input, 'quantity', 0)`), and hand-rolled aliases
  (`tools/registry/scheduler.ts:290-295` accepts four spellings of work-order id
  while `tools/registry-types.ts:100-104` only normalizes three snake_case ids).
- `tools/registry.ts:116-145` — `findTool` linear-scans; `toolsForPhase`
  rebuilds arrays per call. `:159-193` — exported schemas declare
  `additionalProperties: true` with no real fields: providers learn nothing, and
  nothing validates mistyped args.
- `tools/work-order-label-checks.ts:106-160` vs `:260-330` — spray-label
  computation (weather conversion, inversion, certification, wind/bearing,
  condition assembly) is copy-pasted across two paths that can silently diverge.
- Boolean traps: `rejectedToolEnvelope(session, code, data, countRound)`
  (`runner/dispatcher.ts:655-663`) and similar positional flags.

## End state

1. One schema per tool (TypeBox recommended — already a dependency; Ajv
   validates at the boundary reusing the shared instance/cache from
   `catalog/validate.ts`). `exportToolSchemas` derives from the same definitions.
   Roll out `additionalProperties: false` per tool with a migration window;
   keep deprecated arg aliases working during the window.
2. Dispatcher validates first → `VALIDATION_ERROR { tool, issues[] }`; wraps
   `tool.invoke` in `try/catch` → `VALIDATION_ERROR` for `RangeError`/`TypeError`,
   `HARNESS_ERROR` (with evidence) for anything else. No handler throw can abort
   a run without a structured envelope.
3. One error taxonomy with stable codes, e.g.
   `VALIDATION_ERROR | NOT_FOUND { entity, id } | PHASE_NOT_ALLOWED |
   PRECONDITION_FAILED | INSUFFICIENT_CASH | HARNESS_ERROR`.
   Legacy codes (`UNKNOWN_*`) become deprecated aliases mapped to `NOT_FOUND`.
4. One boundary alias table (`ARG_ALIASES`, e.g. `workOrderId ← work_order_id |
   orderId`; `herdId ← herd_id`; …). No per-handler spelling chains.
5. One pure `evaluateSprayConditions(input)` used by both field and zone paths.
6. `TOOL_BY_NAME` / `TOOLS_BY_PHASE` immutable indexes; startup assertion of
   registry-name uniqueness.
7. Options objects instead of boolean traps at the dispatcher boundary.

## Step plan

1. Inventory first: list every tool's accepted args, aliases, and error codes
   (generate from source; this table becomes the migration checklist). Mark
   which args are compat shims vs canonical.
2. Add the validation seam without changing handlers: dispatcher validates
   against new schemas but logs (does not yet reject) mismatches for one pass —
   no, better: write failing tests per representative tool (storage bad-type
   → `VALIDATION_ERROR` not throw; unknown id → `NOT_FOUND`; bad phase →
   `PHASE_NOT_ALLOWED`; four spellings of work-order id all resolve), then flip
   the seam on. (Failing-first per tool family; do storage + scheduler first as
   the two worst cases.)
3. Wrap `tool.invoke`; convert the storage throws to validation paths; sweep
   remaining handlers for `throw` on agent-controlled input (programming-error
   throws stay, but are caught and classified).
4. Extract the spray evaluator; keep both call sites thin adapters; add a parity
   test (same conditions ⇒ same verdict both paths).
5. Add indexes + uniqueness assertion; replace boolean traps with options
   objects at the touched call sites.
6. Tighten `additionalProperties` per tool in batches (finance/markets first —
   highest agent traffic), keeping shims for one release.

## Acceptance criteria

- [x] Registry-wide throw sweep green: every registered tool × 2 malformed
      payloads returns an envelope (never a rejection) with a registered code.
      Note: the sweep asserts *no escaping throw*; forcing every malformed call
      to VALIDATION_ERROR needs per-tool schemas (staged rollout).
- [x] Alias table test green (20 entries; snake_case → camelCase with explicit
      camel precedence); scheduler id spellings resolve end to end.
- [x] Code inventory test green: static literal extraction + runtime sweep must
      both be registered in `tools/tool-codes.ts`; legacy aliases map via
      `canonicalToolCode`.
- [ ] Spray parity test / single evaluator — deferred with rationale (see
      implementation notes); the two paths are unchanged this task.
- [x] Registry indexes + uniqueness assertion; `findTool`/`toolsForPhase` are
      O(1) map lookups and the index test pins parity with the linear scan.
- [x] `bun run check` + `bun test` green (2210 pass / 0 fail).

## Verification

- `bun run check` + `bun test`.
- Targeted: registry suites, new `tests/unit/tools/boundary.test.ts`
  (suggested: schema validation, taxonomy, aliases, throw-sweep). Tip: the
  throw-sweep test is the highest-value test in this task — write it before any
  handler edits.

## Fidelity guardrails

- Validation must not *narrow* intended behavior to make tests pass: unknown-arg
  rejection rolls out per tool with_aliases preserved; if a provider genuinely
  uses a spelling, it becomes a documented alias, not an error.
- Handler refactors are behavior-preserving moves first (task 10 does the
  structural splits); this task changes the *boundary*, not domain math.
- Preservation-first: keep tool names and deprecated arg spellings until the
  next major version; removals get CHANGELOG entries.

## Implementation notes (Nov 2026)

**Landed:** boundary arg-shape validation; optional `inputSchema` on `ToolDefinition` validated via the shared Ajv instance (compiled once per schema object); handler try/catch with `classifyToolError`; generated result-code inventory + canonical taxonomy + legacy aliases (`tools/tool-codes.ts`); registry-wide throw sweep (all ~237 tools × 2 malformed payloads, no rejection, every code registered); static code-inventory test; O(1) name/phase indexes + duplicate assertion; 20-entry snake_case alias table; boolean trap removed (`rejectedToolEnvelope` takes `{ chargeRound }`); closed schemas piloted on three scheduler tools with alias-enumerating `anyOf`.

**Deviations found while implementing:**

- Ajv `strictRequired` rejects `anyOf` branches that `require` a property declared in the parent schema, so the scheduler schemas declare each alias property inside its branch (`WORK_ORDER_ID_ANY_OF`). This keeps one shared Ajv instance and self-contained branches.
- Closing a schema (`additionalProperties: false`) plus global alias mirroring means legacy spellings must be enumerated in the schema; the scheduler pilot does this explicitly. Any further closed rollout should follow the same pattern until normalization can strip aliases.
- The scheduler handlers previously read only `id`; they now accept `workOrderId`/`orderId` as well, so the documented alias promise holds at both the boundary and the handler.
- The runtime sweep (not the static inventory) is what caught conditional codes like `UNKNOWN_EQUIPMENT` produced via ternaries; these are registered, and `BOUNDARY_RESULT_CODES` covers dispatcher-level codes. A future improvement is to widen static extraction to conditional literals.

**Deliberately deferred (documented follow-ups):**

- **Per-tool closed schemas for the remaining ~234 tools** (the task itself specifies a staged rollout). The infrastructure and pilot are in place; each tool needs its accepted args enumerated, which is a per-domain pass rather than a mechanical sweep.
- **Spray-label evaluator unification (CS-9).** `applySprayLabelChecks` and `checkZoneSprayBlocks` share the condition assembly but diverge in zone/legal inputs and outcomes; extracting one evaluator is a behavior-preserving refactor that needs its own parity fixtures. Left untouched rather than half-done.
- **`NOT_FOUND` migration.** Legacy `UNKNOWN_*` codes remain returnable (mapped through `canonicalToolCode`) to avoid breaking pinned tests/providers; a future major version can rename at the source.

## Risks / notes

- Providers will send unexpected args the moment schemas tighten — the
  deprecation window and the recorded `issues[]` payloads are the safety net.
  Watch season failure classes (task 09) for a spike in `VALIDATION_ERROR`
  after rollout; that spike is signal, not noise.
