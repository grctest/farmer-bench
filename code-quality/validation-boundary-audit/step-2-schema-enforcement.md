# Step 2 — Schema enforcement

For each entry point: is the schema closed, is the error typed, and are unknown
or out-of-range values rejected *at the seam*?

## A. Catalog loads — mostly closed, inconsistently typed

- `catalog/validate.ts#validateCatalogValue:28-49` compiles each TypeBox schema
  once into `sharedAjv` (`strict: true`, `allErrors: true`, `:18`), narrows
  `unknown` to `T` without a cast at the call site, and throws
  `FarmBenchValidationError` (`code: 'VALIDATION_ERROR'`) with aggregated Ajv
  details (`:41-48`). This is the intended pattern and is covered by
  `tests/unit/catalog/validate.test.ts:26-61` (typed decode, catchable typed
  error, `parseEventsCatalog` surfaces the stable code).
- Catalog schemas are closed: `catalog/schemas.ts` repeats
  `additionalProperties: false` throughout (e.g. `:22,30,38,82,95,115,125,135,147,164,185,190,238,241,250,271,291,301,339,363,374,390,409,417,421,438,482,486,508,518,528`),
  as do per-domain schemas in `products.ts`, `parcels.ts`, `equipment.ts`,
  `grain-handling.ts`. Unknown keys are therefore rejected by Ajv.
- **Gap (F-02):** several loaders compile with `sharedAjv.compile` directly and
  hand-build an error string thrown as raw `TypeError`:
  `catalog/calendar.ts#parseCalendarCatalog:71-81`,
  `catalog/human-baselines.ts#parseHumanBaselineCatalog:25-37`,
  `catalog/grain-handling.ts#parseGrainHandlingCatalog:97-109`,
  `catalog/supply-shocks.ts:24-32`. Cross-reference and range checks in nearly
  every loader also throw raw `TypeError`/`RangeError` (e.g.
  `calendar.ts:87`, `grain-handling.ts:115-124`, `source-register.ts:1414-1454`,
  `provisional.ts:841-906`). The schema is still closed, but the *failure* is
  not a typed boundary rejection.

## B. Tool arguments — closed when advertised, open when dispatched

This is the central finding (F-01). There are two different schemas per
generated tool:

| Schema | Built at | Closed? | Typed properties? | Used by |
|---|---|---|---|---|
| `inputSchema` (advertised) | `registry.ts#fallbackInputSchema:236-249` via `withRequiredArgs:333-356` | Yes — `additionalProperties:false` (`:243`) | Yes — `toolArgSchema(key)` (`input-schema-fallbacks.ts#toolArgSchema:576-591`; boolean/number/string/array fragments, complex `stopRule`/`fallPlan`/`readBack` at `:507-573`) | Provider-facing `exportToolSchemas` (`registry.ts:509-526`) |
| `validationInputSchema` (enforced) | `registry.ts#validationSchemaFor:216-233` | **No** by default — `additionalProperties:false` only when `closed=true` (`:225`); `closed=true` only for tools in `REQUIRED_TOOL_ARGS` (`:387-408`) | **No** — properties are bare `{}` (`:227`: `Object.fromEntries(VALIDATION_ARG_KEYS.map((key) => [key, {}]))`) | `validateToolArgs` (`tool-validation.ts:54`), i.e. every dispatch |

Consequences verified in source:

- For the majority of generated tools, any object whose keys happen to be in
  the broad `VALIDATION_ARG_KEYS` (`registry.ts:296-305`) passes dispatch, and
  unknown keys pass outright because `additionalProperties` is absent.
- Even for the closed variant, property fragments are `{}`, so a wrong type is
  not rejected at dispatch. Handlers then use permissive readers:
  `registry-types.ts#numberArg:291-298` returns `fallback` (default `0`) for a
  non-finite/wrong-typed value and `#stringArg:171-174` returns `''`. This is
  exactly the "silent default" that `lat.md/error-model.md` says boundary
  validation must prevent.
- Hand-written schema tools are consistent: they declare `inputSchema` with
  `additionalProperties:false` (e.g. `registry/scheduler.ts:288-290`,
  `registry/finance.ts:832-834`, `registry/observe.ts:291-293`) and no
  `validationInputSchema`, so `validateToolArgs` enforces the same closed schema
  that is advertised. `tests/unit/tools/boundary.test.ts:164-180` pins this
  parity for `reorder_work_order`.
- Tools in `REQUIRED_TOOL_ARGS` (e.g. planting/work-order activation) get a
  closed dispatch schema with `anyOf` required alternatives
  (`registry.ts:251-294,332-356,399-406`), so those high-value mutations do
  reject missing required keys. That is a partial mitigation, not a general one.

Working checks at this boundary:

- `hasValidArgShape` (`tool-validation.ts:74-77`) rejects arrays/primitives;
  tested at `tests/unit/tools/boundary.test.ts:111-127`.
- `dry_run` on a non-preview tool is rejected (`tool-validation.ts:43-53`);
  tested at `tests/unit/tools/schema-handler-parity.test.ts:177-200`.
- Argument size is capped at `MAX_ARGS_BYTES = 64 * 1024`
  (`runner/limits.ts:10`, `dispatcher.ts:921-934`), tested at
  `tests/unit/runner/dispatcher-payload.test.ts:41-60`.
- Advertised-schema vocabulary coverage is enforced by
  `schema-handler-parity.test.ts:57-137,202-248` (every audited handler key is
  present in the provider schema, and every key read by a handler is in the
  global vocabulary). This guards *expressibility*, not *dispatch enforcement*.

## C. Provider payloads — structural parse, then defer to B

- `providers/prompt.ts#parseToolCallsFromText:491-538` requires an object or
  array payload, object entries, a non-empty string `name`, and object `args`
  (`:513-528`); violations become `parseError`, not throws.
- Native adapters (`openrouter.ts#normalizeToolCalls:268-288`,
  `ollama.ts#normalizeToolCalls:222-247`) extract `name`/`arguments` and call
  `parseArguments`, which returns a raw string when JSON parsing fails
  (`openrouter.ts:291-298`). Such a string is subsequently rejected by
  `hasValidArgShape` at Boundary B — so the eventual rejection is typed
  (`VALIDATION_ERROR`) even though the adapter itself is permissive.
- Provider calls are always handed to `invokeBatch` (`providers/session.ts:818-822`),
  so there is no unvalidated path into a handler. No closed JSON Schema is
  applied at the adapter; this matches `lat.md/providers` ("adapters never touch
  farm state").

## D. Persisted reads — structural guards, no full schema

- `persistence/persisted-json.ts#parsePersistedState:76-132` checks the
  load-bearing shape (`clock.ticks/yearIndex/day`, `finance.cashCents`,
  `ledger.postings`, `land.parcels`, `machinery.machines`, and arrays for
  structures/inventory/fields/livestock/apiary/events/obligations/notices/
  scheduled/workOrders, plus optional memory/extendedSystems/coop and the
  `phase` enum) and throws `PersistedDataError` on each failure. The file's own
  header (`:3-7`) states that a full engine schema would duplicate the state
  model, so it deliberately checks only shape; the final line is
  `return value as FarmState` (`:131`).
- `parsePersistedScore:135-170` additionally enforces safe integers and
  `profitCents === terminal.total - opening.total` (`:154-162`);
  `parsePersistedOutcome:187-201` and `parsePersistedToolCalls:173-184` are
  fail-closed literal/element checks.
- `persistence/snapshot-storage.ts#parseSnapshotRow:242-258` adds hash
  verification: `sha256HexUtf8(canonicalStringifyCached(state))` vs stored
  `state_hash`, raising `STATE_HASH_MISMATCH` (`:251-256`).
- **Gap (F-03):** `assertStateInvariants` (`engine/state/invariants.ts:89`) is
  *not* called by any persistence read path (verified: the only callers are
  `engine/facade.ts:154,210,270`, `engine/effects.ts:113`,
  `engine/tick.ts:95`, `engine/scheduler/index.ts:692`,
  `engine/scenario.ts:536`, `cli/commands/verify-run.ts:28`). A snapshot whose
  shape passes but whose contents violate invariants (negative cash, duplicate
  ids, broken ledger) is returned as `FarmState` until a later tick or explicit
  `verify-run`.

## Schema-enforcement conclusion

| Boundary | Closed schema | Typed error | Unknown/out-of-range rejected at seam |
|---|---|---|---|
| Catalog | Yes (Ajv `additionalProperties:false`) | Partial — `validateCatalogValue` yes; several loaders raw `TypeError`/`RangeError` | Yes (schema) / partial (typing) |
| Tool args (declared tools) | Yes | Yes (`VALIDATION_ERROR`) | Yes |
| Tool args (generated tools) | Advertised yes; **dispatch no by default** | Shape yes; types no | **No for unknown keys/types** |
| Provider payloads | No schema at adapter; defer to tool boundary | `parseError` → failure class; dispatch typed | Yes, via `invokeTool` |
| Persisted reads | Structural only, not a closed schema | Yes (`PersistedDataError`) + hash | Shape yes; semantic no |
