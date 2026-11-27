# Boundary-by-boundary acceptance / rejection matrix

Derived from current source only. "Actual behavior" is what the code path does;
"Intended behavior" is what `lat.md/error-model.md#Validation boundaries:27-31`
and the per-domain docs require. STATUS = PASS where they agree, GAP where they
do not. No command-based validation was run (operator instruction).

## A. Catalog loads

| Input | Example | Actual behavior | Intended behavior | Status / evidence |
|---|---|---|---|---|
| Valid closed JSON | crop file with canonical `id`, Celsius GDD | Accepted, validated, hashed | Accepted | PASS — `catalog/crops.ts:23-37`, `catalog/schemas.ts:152-250`, `loader.ts:246-278` |
| Unknown crop id | `crops.crops[i].id = 'wheat'` | Rejected by Ajv | Typed rejection | PARTIAL — schema rejects (`validate.ts:48`) but cross-ref `TypeError` path exists (`loader.ts:400-416`) |
| Duplicate crop id | two files with same id | Rejected with raw `TypeError` | `FarmBenchValidationError` | GAP — `crops.ts:96-97` |
| Ambiguous GDD unit | `gdd.base_f` | Rejected with raw `TypeError` | Typed rejection | GAP — `crops.ts:54-83` |
| Unknown property in catalog object | extra key in crop row | Rejected by Ajv (`additionalProperties:false`) | Rejected | PASS — `catalog/schemas.ts:241` |
| Malformed JSON in `calendar.json` | `{` | Rejected with `FarmBenchValidationError` | Typed rejection | PASS — `calendar.ts:61-64`, `validate.ts:52-61` |
| Malformed JSON in `zones.json` / `programs.json` / ~18 other files | `{` | Raw `SyntaxError` | Typed rejection | GAP — `management-zones.ts:20`, `ecosystem-markets.ts:20`, `crops.ts:23`, `events.ts:11`, `labour.ts:11`, `water.ts:12`, `realism.ts:21`, … |
| Schema failure in management-zone / ecosystem-market catalogs | wrong type | Raw `TypeError` | `FarmBenchValidationError` | GAP — `management-zones.ts:28-36`, `ecosystem-markets.ts:28-36` |
| Out-of-range value | `calendar.date.month = 13` | Rejected by Ajv | Rejected | PASS — `schemas.ts:25-31`, `validate.ts:48` |
| Cross-catalog bad reference | unknown supplier id | Raw `TypeError` | Typed rejection | GAP — `loader.ts:439-463` |

## B. Tool arguments

| Input | Example | Actual behavior | Intended behavior | Status / evidence |
|---|---|---|---|---|
| Valid declared schema | `get_fields {cursor:0,limit:10}` | Accepted | Accepted | PASS — `observe.ts:294-301` |
| Unknown property (hand-written schema) | `get_fields {foo:1}` | Rejected VALIDATION_ERROR | Rejected | PASS — `observe.ts:296`, `tool-validation.ts:60-70` |
| Unknown property (generated tool, no REQUIRED_TOOL_ARGS) | `end_phase {foo:1}` | **Accepted** (open validation schema) | Rejected | GAP — `registry.ts:217-237,403-410`, `tool-validation.ts:54` |
| Wrong type (known key) | `end_phase {wake_in_days:'x'}` | Rejected VALIDATION_ERROR (typed fragment) | Rejected | PASS — `input-schema-fallbacks.ts:817`, `registry.ts:230` |
| Wrong type (key with `{}` fragment) | `end_phase {interrupt:5}` | Passes dispatch; handler returns VALIDATION_ERROR | Rejected at seam | PARTIAL — `input-schema-fallbacks.ts:818`, `clock.ts:51-64` |
| Missing required arg (REQUIRED_TOOL_ARGS tool) | `plant_field {}` | Rejected via `allOf`/`anyOf` | Rejected | PASS — `registry.ts:255-310,349-372,411-424` |
| Snake_case alias | `reorder_work_order {work_order_id:'…',priority:1}` | Accepted, mirrored at handler | Accepted | PASS — `boundary.test.ts:232-238`, `registry-types.ts:274-315` |
| `undefined` nested arg | `{fieldId:undefined}` | Rejected VALIDATION_ERROR | Rejected | PASS — `dispatcher.ts:998-1012,761-772` |
| `dry_run` on unsupported tool | `{dry_run:true}` on non-dry-run tool | Rejected VALIDATION_ERROR | Rejected | PASS — `tool-validation.ts:43-53`, `dispatcher.ts:980-997` |
| Non-object args (array/string) | `[]` | Rejected VALIDATION_ERROR | Rejected | PASS — `tool-validation.ts:74-77`, `dispatcher.ts:1156-1168` |
| Oversized args > 64 KiB | long string | PAYLOAD_TOO_LARGE | Retriable rejection | PASS — `limits.ts:10`, `dispatcher.ts:921-934` |
| Unknown tool | `no_such_tool_xyz` | UNKNOWN_TOOL (3rd → LIMIT_REACHED) | Retriable rejection | PASS — `dispatcher.ts:936-964` |
| Batch > 12 calls | 13 calls | BATCH_TOO_LARGE, no round charged | Retriable rejection | PASS — `limits.ts:13`, `dispatcher.ts:1561-1570` |
| `end_phase` before last in batch | `[end_phase, get_fields]` | PHASE_ADVANCEMENT_NOT_FINAL | Retriable rejection | PASS — `dispatcher.ts:1571-1585` |
| Batch with a failing call after a good one | `[get_fields, bad_tool]` | First call's mutations rolled back; both envelopes returned | No partial state | PASS — `dispatcher.ts:1586-1617`, `session-snapshot.ts:102-160` |
| Batch with handler throw | forced TypeError in 2nd call | State rolled back, but `harnessErrors` entry remains | No partial state including evidence | GAP — `dispatcher.ts:1391-1394`, `session-snapshot.ts:11-35` |
| Single call with post-mutation handler throw | simulated | State untouched; side seams not explicitly restored | No partial state | PARTIAL (latent) — `dispatcher.ts:823-869,1384-1407` |

## C. Provider payloads

| Input | Example | Actual behavior | Intended behavior | Status / evidence |
|---|---|---|---|---|
| Valid text call | `{"name":"get_fields","args":{}}` | Parsed, dispatched | Accepted | PASS — `prompt.ts:682-729`, `session.ts:799-845` |
| Malformed text JSON | `not json` | `parseError`, no calls dispatched, `malformed` evidence | Explicit rejection | PASS — `prompt.ts:690-693`, `session.ts:815-840` |
| Text entry non-object / missing name / non-object args | `{"calls":[null]}` | `parseError` | Explicit rejection | PASS — `prompt.ts:703-719` |
| Valid native call | `tool_calls:[{function:{name,arguments:'{}'}}]` | Normalized, dispatched | Accepted | PASS — `openrouter.ts:267-288`, `ollama.ts:221-241` |
| Native call with no usable name | `{arguments:'{}'}` | **Silently dropped**; other calls still run | Explicit malformed rejection | GAP — `openrouter.ts:282`, `ollama.ts:236` |
| Native call with invalid JSON arguments | `arguments:'{oops'` | Raw string → later VALIDATION_ERROR; `malformed` flag stays false | Explicit malformed rejection at boundary | GAP — `openrouter.ts:291-297`, `ollama.ts:244-250`, `session.ts:837` |
| Malformed `tool_calls` shape (not array) | `tool_calls:{}` | Treated as no native calls; text fallback | Explicit rejection or clean no-op | PARTIAL — `openrouter.ts:271`, `ollama.ts:225` |
| Provider HTTP/auth/rate-limit failure | status 401/429 | `ProviderError` stable code + retry hint | Typed failure | PASS — `providers/types.ts:132-216` |
| Provider tool call name unknown | `name:'bogus'` | UNKNOWN_TOOL from dispatcher | Retriable rejection | PASS — `dispatcher.ts:936-964` |

## D. Persisted reads

| Input | Example | Actual behavior | Intended behavior | Status / evidence |
|---|---|---|---|---|
| Corrupt JSON artifact | `{` | `PersistedDataError('INVALID_PERSISTED_DATA')` | Typed rejection | PASS — `persisted-json.ts:69-78` |
| Shape-invalid state | `state.clock` missing | `PersistedDataError` | Typed rejection | PASS — `persisted-json.ts:82-138` |
| Invalid phase | `phase: 'dusk'` | `PersistedDataError` | Typed rejection | PASS — `persisted-json.ts:125-136` |
| Hash mismatch | edited `state_json` | `STATE_HASH_MISMATCH` | Typed rejection | PASS — `snapshot-storage.ts:335-342` |
| Shape-valid but invariant-invalid snapshot | negative `cashCents`, duplicate ids | `INVALID_PERSISTED_DATA` via `assertStateInvariants` | Typed rejection | PASS — `snapshot-storage.ts:343-348` |
| Same via migration backfill | as above, `state_hash = NULL` | Shape-only `parsePersistedState`, no invariants | Typed rejection | GAP — `run-store.ts:916-922,945-948,967-972` |
| Score reconciliation mismatch | `profitCents: 49` | `PersistedDataError` | Typed rejection | PASS — `persisted-json.ts:160-168` |
| Score outcome unknown enum | `outcome:'bogus'` | **Accepted** as `FarmScoreBreakdown.outcome` | Typed rejection | GAP — `persisted-json.ts:169-175`; guard exists at `:193-207` |
| Non-string tool call entry | `[1]` | `PersistedDataError` | Typed rejection | PASS — `persisted-json.ts:179-190` |
| Ledger/event row tamper | changed payload, old `row_hash` | `ROW_HASH_MISMATCH` | Typed rejection | PASS — `snapshot-storage.ts:232-264` |
| Grid snapshot with rehashed bad shape | `record` not an object | Cast accepted, passed to `restoreFieldGrid` | Typed rejection | GAP — `grid-snapshots.ts:97-100` |
| Transcript row bad `error_code` | `'NOT_A_CODE'` | Returned raw to caller | Closed-code rejection | GAP — `run-store.ts:540-549` |
| Season manifest invalid | missing attempt contentHash | Raw `TypeError` | `PersistedDataError` | GAP — `season/manifests.ts:245-265` |
| Archive bundle invalid manifest | bad root hash | Generic `Error` | `PersistedDataError` | GAP — `archive.ts:314-320,341-347` |
| Run manifest invalid JSON | `{` | `PersistedDataError` propagates (catch checks only `SyntaxError`) | `false` per documented contract | GAP — `run-manifest.ts:75,106-118` vs `persisted-json.ts:69-77` |

## E. Summary counts (source-derived, not executed)

- PASS: catalog schema/range/shape; declared-schema tool rejection; alias parity;
  batch guards and rollback; text provider calls; persisted state/score/tool-call/
  hash/invariant paths.
- GAP: catalog raw JSON reads + TypeError paths (F-01); native provider malformed
  calls (F-02); generated-tool open dispatch schema (F-03); persisted score
  outcome, season/archive/grid manifests, transcript code (F-04/F-05/F-06);
  harness-error rollback and single-call seam rollback (F-07/F-08);
  migration reads (F-09).
