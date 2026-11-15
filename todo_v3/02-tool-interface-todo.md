# Tool Interface Todo

Covers observation/read boundaries, tool schemas, result codes, dry-run safety,
and perturbation. Related benchmark entries: B-02, B-03, B-07.

---

## B-02 — Single observation projection for all read tools

**Progress:** Partial: generic observability projection and safe dry-run are wired; per-tool view models/pagination remain.

**Status: Confirmed · Severity: High**

### Verified problem

`applyObservability` is only applied to the provider prompt and
`get_observation`. The other 90 `get_*` tools return raw handler data. Dry-run
returns `previewState`. Full evidence is in `01-benchmark-todo.md` B-02.

### Implementation checklist

- [ ] Add a `readOnly`/`agentSafe` flag to `ToolDefinition` in
  `tools/registry-types.ts`; default false for mutation tools.
- [ ] Implement `observationViewFor(tool, data, state)` for every read domain.
- [ ] Apply `applyObservability` once in `observationWithSessionContext` (or a
  renamed `projectToolResult`) for all `readOnly` tools.
- [x] Remove `previewState` from `invokeDryRun` agent output; return
  `previewChanges`/`previewDigest` with bounded size.
- [ ] Add pagination/windowing to `get_notices`, `get_inventory`,
  `get_financial_report`, and any other unbounded read.
- [ ] Add `observability` metadata to read results so agents know they are
  degraded.
- [ ] Keep a test-only/operator-only full-preview path behind an explicit
  option that is not registered as an agent tool.
- [x] Apply the same projection to direct-path reads (CS-02).

### Required tests

- [ ] Table test over all 91 `get_*` tools at `full`, `noisy`, `delayed`,
  `missing`.
- [ ] Assert no raw `FarmState` reference appears in read payloads.
- [ ] Assert dry-run payload contains no `previewState`, no hidden fields,
  and is under the configured payload cap.
- [ ] Assert a delayed/missing run cannot recover full state via another read
  tool.
- [ ] Observability application is deterministic across repeated calls.

### Design guidance

Prefer typed view models over ad-hoc object spreading:

```ts
interface FieldReadView {
  readonly id: string;
  readonly acres: number;
  readonly trafficable: boolean;
  readonly soilWaterMm: number;
  readonly soilTemperatureC: number;
  readonly gddAccrued: number;
  readonly crop?: { readonly id: string; readonly stage: CropStage };
}
```

The projection layer owns field selection and observability. Handlers return
domain data, not raw state. This keeps one place responsible for leakage
prevention.

---

## B-03 — Closed tool input schemas and text signatures

**Progress:** Open: closed input schemas exist for only a small subset; full 237-tool migration and text signatures remain.

**Status: Confirmed (3/237) · Severity: High**

### Verified problem and evidence

Only scheduler tools have `inputSchema` (`tools/registry/scheduler.ts:209`,
`:255`, `:296`). The default is permissive
(`tools/registry.ts:241-255`). The text prompt lists names only
(`providers/session.ts:306-308`). See `01-benchmark-todo.md` B-03.

### Implementation checklist

- [ ] Add `inputSchema` to every non-placeholder tool, starting with all
  state-mutating domains.
- [ ] Use TypeBox, `additionalProperties: false`, and explicit required
  properties.
- [ ] Add a registry contract test for schema presence/closedness.
- [ ] Add per-domain argument parsing helpers that return typed args.
- [ ] Replace fallback-returning readers in mutation handlers.
- [ ] Render compact signatures for text-provider prompts; cache by
  phase/tool set/perturbation.
- [ ] Bump `TOOL_SCHEMA_VERSION` and update prompt-fingerprint goldens when
  schemas change.
- [ ] Add a migration checklist for agent clients: schema changes are
  comparability changes.

### Contract test shape

```ts
for (const tool of TOOL_REGISTRY.filter((t) => t.placeholder !== true)) {
  expect(tool.inputSchema, tool.name).toBeDefined();
  expect(tool.inputSchema?.additionalProperties).toBe(false);
}
```

### Handler guidance

```ts
// Before: silent coercion
const acres = numberArg(input, 'acres', 0);

// After: validated typed args
const args = parseToolArgs(PlantFieldArgs, rawArgs);
if (!args.ok) return { state, code: 'VALIDATION_ERROR', data: { issues: args.issues } };
const { acres, fieldId, cropId } = args.value;
```

Keep optional boolean preview flags (`dry_run`) explicit and outside the
domain schema wrapper.

### Required tests

- [ ] Every mutation tool rejects missing required args.
- [ ] Extra properties are rejected for closed schemas.
- [ ] Wrong types produce structured `VALIDATION_ERROR`.
- [ ] Text/native tool contracts are equivalent for the same tool set.
- [ ] No handler silently defaults a required field.

### Dependency

B-02 defines read shapes; B-07 defines status/error behavior.

---

## B-07 — One success/failure status contract

**Progress:** Partial: typed `ToolStatus` and envelope statuses exist; accepted `OK`/`QUEUED`/`PARTIAL_FILL` and inventory entries are wired. No-action policy and full DTO typing remain.

**Status: Confirmed · Severity: High**

See `01-benchmark-todo.md` B-07 for full evidence. Implementation guidance for
the tool layer:

- [x] Introduce `ToolStatus` and `toolStatusForCode` in
  `tools/registry-types.ts` or a new `tools/result-status.ts`.
- [ ] Make `ToolInvocationResult.code` a typed union (or validated registry
  key) while retaining raw boundary codes where necessary.
- [x] Define accepted codes for `ok` explicitly; treat pending codes
  separately from failures.
- [x] Use the same predicate in `runner/dispatcher.ts`, `runner/scripted.ts`,
  `runner/lifecycle-drivers.ts`, `runner/personas.ts`, and telemetry.
- [x] Add all accepted codes to `TOOL_RESULT_CODES`.
- [x] Ensure failure locks count actual failures, not pending/partial
  outcomes.

### Required tests

- [x] `OK`, `QUEUED`, `PARTIAL_FILL` map to intended statuses.
- [ ] Unknown code fails a contract test instead of silently becoming a
  failure.
- [x] Three queued calls do not lock the tool.
- [x] Transcript error counts exclude accepted pending/partial results.
- [x] Driver chores and dispatcher agree on counts.

---

## BP-01 — Boundary validation coverage

**Progress:** Partial: registry schemas/contract tests remain incomplete.

**Status: Confirmed · Severity: High**

### Guidance

- [ ] Validate at the trust boundary, not inside every handler.
- [ ] Use one parser/validator for tool args, one for persisted state, one for
  provider responses.
- [ ] Do not let `RangeError`/`TypeError` from engine internals masquerade as
  agent input errors; use explicit error classes (see EH-01).
- [ ] Keep permissive readers only for optional backward-compatible fields and
  document their default.
- [ ] Add property-based tests for required args and numeric bounds.

### Acceptance

- [ ] Invalid args never reach a mutation handler.
- [ ] Error payloads include path and reason.
- [ ] No mutation handler uses `numberArg(..., 0)` for a required amount.
- [ ] Schema validation is cached per schema identity.

---

## BP-07 — Error taxonomy enforcement

**Progress:** Partial: typed status helper added; result codes still string-based at handler boundaries.

**Status: Confirmed · Severity: Medium**

- [ ] Define `ToolResultCode` from the registry inventory.
- [ ] Add a `ToolInputError` class distinct from `FarmBenchError` and internal
  invariant errors.
- [ ] Add `classifyToolError` tests for agent input, domain rejection,
  RangeError-internal, TypeError-internal, and unknown errors.
- [ ] Use `canonicalToolCode` at the boundary or remove the alias concept,
  but do not leave two vocabularies live.
- [ ] Make `isKnownToolCode` part of the invoke boundary.

### Acceptance

- [ ] A handler returning an unregistered code fails a test.
- [ ] A programming error becomes `harness_error`, not `VALIDATION_ERROR`.
- [ ] Telemetry and envelopes report the same code family.

---

## BP-08 — Complete the registry conventions

**Progress:** Partial: status/observability/dry-run conventions improved; single tool-view projection remains.

**Status: Confirmed · Severity: Medium**

### Verified gaps

- Placeholder tools are excluded from native schemas but included in
  `availableTools(session)` envelopes.
- `providerVisibleTools` and `availableTools` are different views.
- Dry-run exposes raw preview state.
- Only 3 tools have input schemas.

### Implementation checklist

- [ ] Define one `ToolView` projection: name, description, input schema,
  phase, visibility, readOnly, agentSafe, output schema.
- [ ] Derive prompt names, native schemas, envelope lists, and dry-run
  metadata from the same view.
- [ ] Exclude placeholders consistently from prompts, envelopes, and native
  schemas, or include them consistently as visibly unavailable.
- [ ] Add a test that placeholder names never appear in provider-facing
  payloads.
- [ ] Add a dry-run safety test.
- [ ] Add a test that output schemas are present/consistent for read tools.

### Acceptance

- [ ] Prompt, envelope, and native tool set are identical modulo documented
  placeholders.
- [ ] A placeholder cannot be invoked by a model by name without an explicit
  NOT_IMPLEMENTED response.
- [ ] Dry-run never leaks raw state.

---

## CS-07 — Run-mode and argument vocabulary

**Progress:** Partial: status/constant vocabulary improved; run-mode aliases remain.

**Status: Confirmed · Severity: Medium**

- [ ] Define one run-mode/provenance type (`RunModeLabels`) and use it in
  settings, CLI, manifest, result, and session.
- [ ] Normalize all tool arg aliases in `normalizeToolArgKeys` or eliminate
  manual `from_day`/`fromDay` and `waterCheckPassed`/
  `water_check_passed` reads.
- [ ] Use `observability` and `perturbation` consistently in runner/provider
  code; use `observabilityLevel`/`perturbationProfile` only at the
  persisted boundary, with explicit mapping.
- [ ] Define tool status/result code naming once (B-07).
- [ ] Add lint/test rules for new aliases outside the central table.

### Acceptance

- [ ] A single alias table covers all supported snake/camel spellings.
- [ ] No manual dual-spelling reads remain in tool handlers.
- [ ] Persisted/runner label mapping is tested both directions.
- [ ] New aliases require a central-table change.

---

## INT-05 — Wire failure classification

**Progress:** Partial: tool/harness classification improved; no-action policy remains.

**Status: Confirmed · Severity: High**

- [ ] Call `classifyFailure` at the day/attempt boundary.
- [ ] Feed it structured evidence: provider error, interruption, harness error,
  agent error, response text/channel, tool-call count, rounds remaining.
- [ ] Remove duplicate ad-hoc outcome logic in `runProviderDay`.
- [ ] Emit `no_action_response` where policy requires it; otherwise document
  passivity as a valid scored outcome.
- [ ] Store the classification on transcript and manifest.
- [ ] Add tests for every failure class and precedence order.

---

## INT-06 — Enforce tool result-code inventory

**Progress:** Partial: missing accepted codes registered; enforced typed inventory remains.

**Status: Confirmed · Severity: Medium**

- [ ] Use `TOOL_RESULT_CODES`/`isKnownToolCode` at the invoke boundary.
- [x] Add `QUEUED`, `PARTIAL_FILL`, and engine-returned codes to the inventory.
- [ ] Type the result code instead of `string`.
- [ ] Add a test that scans handler literals and fails on unregistered codes.
- [ ] Decide whether boundary codes are canonical or aliases and test the
  mapping.

---

## INT-11 — Make perturbation profiles real and reversible

**Progress:** Open: perturbation helpers still partially unwired.

**Status: Confirmed · Severity: Medium**

### Verified gaps

- `perturbedParameterOrder` and `displayArea` have no callers.
- `reordered` reverses JSON object keys, which has no semantic effect.
- `units` translates only `area_hectares` and does not display areas in
  hectares.

### Implementation checklist

- [ ] Apply parameter-order variation to the actual rendered schema/signature
  the model sees, not the parsed object key order.
- [ ] Apply `displayArea` to every agent-visible area field under `units`.
- [ ] Translate all accepted area argument names (canonical and aliases) back
  to acres before dispatch.
- [ ] Keep translation deterministic and reversible; never mutate engine
  semantics.
- [ ] Add profile-specific snapshot tests for prompts and tool schemas.
- [ ] Record the applied profile in provenance and verify prompt parity per
  profile.

### Acceptance

- [ ] `baseline` and `rewritten` prompts differ only in the documented ways.
- [ ] `reordered` changes the visible parameter order and still executes the
  same call.
- [ ] `units` displays and accepts hectares for every area field.
- [ ] `renamed` round-trips all tool names.
- [ ] No profile changes engine state directly.

---

## Tool-interface local acceptance checklist

Before ranking a model season:

- [ ] All non-placeholder tools have closed schemas.
- [ ] Text and native tool contracts are equivalent.
- [ ] Every read tool is observability-projected and paginated where needed.
- [ ] Dry-run is safe.
- [ ] Result status is typed and consistent across paths.
- [ ] Failure classification is wired and tested.
- [ ] Perturbation profiles are real, deterministic, and reversible.
