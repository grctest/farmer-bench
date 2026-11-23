# Step 1 — Inventory of entry points

Every place external data enters FarmBench, grouped by the four trust boundaries
from `lat.md/error-model.md#Validation boundaries`. All citations are source
verified.

## Boundary A — Catalog loads

| Entry point | Symbol / location | What enters | First validation seam |
|---|---|---|---|
| Bundle assembly | `src/farmbench/catalog/loader.ts#loadCatalogBundle:167-245` | ~31 JSON domain files via per-domain loaders | Delegates to each loader; then `buildCatalogBundle` cross-checks and `hashCatalogBundle` pins bytes |
| Raw JSON read | Each loader, e.g. `catalog/calendar.ts#loadCalendarCatalog:63-68`, `catalog/human-baselines.ts#loadHumanBaselineCatalog:16-22` | `Bun.file(...).json()` → `unknown` | `parse*Catalog(value)` function |
| Shared typed validator | `catalog/validate.ts#validateCatalogValue:28-49` | `unknown` + TypeBox schema + label | `sharedAjv.compile` (`strict:true`, `allErrors:true`), throws `FarmBenchValidationError` (`:48`) |
| Direct Ajv validators | `catalog/calendar.ts#parseCalendarCatalog:71-81`, `catalog/human-baselines.ts#parseHumanBaselineCatalog:25-37`, `catalog/grain-handling.ts#parseGrainHandlingCatalog:97-109`, `catalog/supply-shocks.ts`, `catalog/negotiation.ts`, `catalog/land-auctions.ts` | same | local `sharedAjv.compile` + hand-built error string → raw `TypeError` (see F-02) |
| Register/provenance guards | `catalog/provisional.ts#assertProvisionalCoverage:899`, `catalog/source-register.ts#assertSourceRegister:1449` | constant/source tables | raw `TypeError` on violation |
| Domain cross-references | e.g. `catalog/markets.ts#loadMarketCatalog:31-77`, `catalog/crops.ts#assertCanonicalGddUnits`, `catalog/cross-references.test.ts` | loaded rows | raw `TypeError`/`RangeError` in loaders |

Most loaders do call `validateCatalogValue` (e.g. `labour.ts:17`, `realism.ts:29`,
`water.ts:18`, `genetics.ts:17`, `events.ts:17`, `sensors.ts:17`,
`varieties.ts:23`, `finance.ts:17`, `equipment.ts:165`, `markets.ts:23`,
`options.ts:17`, `run-modes.ts:17`, `parcels.ts:114`, `products.ts:303`). The
exception set that bypasses it is the F-02 finding.

## Boundary B — Tool arguments

| Entry point | Symbol / location | What enters | First validation seam |
|---|---|---|---|
| Single call | `runner/dispatcher.ts#invokeTool` → `invokeToolInternal` (shape at `:1148-1160`, schema at `:1161-1171`) | `{ name, args, callId }` from any caller | `hasValidArgShape` → `validateToolArgs` |
| Serialization/size guard | `dispatcher.ts:905-934` | `args` | `JSON.stringify` catch → `VALIDATION_ERROR`; `MAX_ARGS_BYTES` (64 KiB, `runner/limits.ts:10`) → `PAYLOAD_TOO_LARGE` |
| Dry-run flag | `runner/tool-validation.ts#validateToolArgs:43-53` | `dry_run` | rejects when `tool.acceptsDryRun !== true` |
| Schema choice | `tool-validation.ts:54-57` + `tools/registry.ts#validationSchemaFor:216-233`, `#fallbackInputSchema:236-249` | declared vs generated schemas | `validationInputSchema ?? inputSchema`; if both absent → `{ ok:true }` (currently unreachable for registered tools) |
| Alias normalization | `tools/registry-types.ts#normalizeToolArgKeys:247-288`, `#TOOL_ARG_ALIASES:206-240` | snake_case keys | applied at handler invoke (`dispatcher.ts:1308`), i.e. **after** schema validation |
| Typed arg readers | `registry-types.ts#requiredStringArg:136-147`, `#requiredNumberArg:150-159`, `#stringArg:171-174`, `#numberArg:291-298` | handler args | `ToolInputError` for required readers; permissive fallback (`''` / `0`) for optional readers |
| Batch call | `runner/dispatcher.ts#invokeBatch:1479-1541` | `readonly BatchCall[]` | size (`BATCH_TOO_LARGE`, `:1483-1492`) and phase-advance placement (`PHASE_ADVANCEMENT_NOT_FINAL`, `:1493-1507`) guards, then per-call `invokeToolInternal` |

## Boundary C — Provider payloads

| Entry point | Symbol / location | What enters | First validation seam |
|---|---|---|---|
| Native tool calls (OpenRouter) | `providers/openrouter.ts#normalizeToolCalls:268-288`, `#parseArguments:291-298` | provider message `tool_calls[]` | structural extraction only; raw string kept if `JSON.parse` fails (`:295-297`) |
| Native tool calls (Ollama) | `providers/ollama.ts#normalizeToolCalls:222-247` | provider message `tool_calls[]` | same pattern |
| Text tool calls | `providers/prompt.ts#parseToolCallsFromText:491-538` | fenced JSON or whole text | object/array/name/args structural checks; `parseError` on violation |
| Perturbation mapping | `runner/perturbation.ts#translatePerturbedCall` (called `providers/session.ts:805-807`) | renamed tool calls | maps back to canonical names; no schema work |
| Session handoff | `providers/session.ts:818-821` | `canonicalCalls` | `invokeBatch` — the real validation gate for provider-originated calls |
| Failure classification | `providers/session.ts#classifyFailure`, `runner/failure-classification.ts` | response evidence | maps malformed/empty/mismatch to stable failure classes, not farm state |

Adapters intentionally do not touch farm state (`lat.md/providers`); validation
is deferred to Boundary B. This is sound as long as every provider-originated
call actually reaches `invokeBatch` (it does, `session.ts:821`).

## Boundary D — Persisted reads

| Entry point | Symbol / location | What enters | First validation seam |
|---|---|---|---|
| JSON decode | `persistence/persisted-json.ts#decodeJsonArtifact:63-72` | raw file/store JSON string | `JSON.parse` catch → `PersistedDataError('INVALID_PERSISTED_DATA')` |
| State shape | `persisted-json.ts#parsePersistedState:76-132` | decoded `unknown` | `requireRecord`/`requireArray`/`requireFiniteNumber` + phase enum check; ends with `as FarmState` (`:131`) |
| Score shape | `persisted-json.ts#parsePersistedScore:135-170` | decoded `unknown` | finite/safe-integer checks + profit reconciliation + non-empty outcome |
| Enum / array narrowing | `persisted-json.ts#parsePersistedOutcome:187-201`, `#parsePersistedToolCalls:173-184` | raw strings | fail-closed literal checks |
| Snapshot read | `persistence/snapshot-storage.ts#parseSnapshotRow:242-258` | `{state_json, state_hash}` | `parsePersistedState` + `sha256HexUtf8(canonicalStringifyCached(state))` hash check → `STATE_HASH_MISMATCH` |
| Store/manifest reads | `persistence/run-store.ts:878,907,936,958`, `persistence/run-manifest.ts#verifyRunManifest:102` | snapshot/opening rows | route through `parseSnapshotRow` / `parsePersistedState`; manifest re-checks state + catalog hashes |
| Invariant gap | `engine/state/invariants.ts#assertStateInvariants:89` | `FarmState` | called by engine ticks/facade and `cli/commands/verify-run.ts:28`, **not** by persistence reads (F-03) |

## Summary

All four boundaries have a real seam. The weak spots are not missing seams but
*inconsistent enforcement within a seam*: the generated-tool dispatch schema
(B), catalog loader error typing (A), and the absence of invariant checking on
persisted reads (D). Provider payloads (C) are structurally parsed and then
correctly forced through Boundary B.
