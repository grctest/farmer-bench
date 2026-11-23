# Boundary-by-boundary acceptance / rejection matrix

"Actual" is the source-verified behavior at the time of the audit; "Status" is
`PASS` (matches documented intent), `GAP` (diverges), or `INFO`. All input cases
are malformed/adversarial examples; valid behavior is unchanged.

## A. Catalog loads

| Input case | Expected (design intent) | Actual behavior | Code / evidence | Status |
|---|---|---|---|---|
| Well-formed catalog JSON | accepted, typed, hashed | `validateCatalogValue` narrows; bundle hash printed by `bun run catalog` | `catalog/validate.ts:28-49`; catalog gate `hash 55ee8970…` | PASS |
| Unknown key in crop/market/etc. row | rejected by closed schema | Ajv `additionalProperties:false` rejects → `FarmBenchValidationError` | `catalog/schemas.ts` (many), `validate.ts:48` | PASS |
| Wrong type / out-of-range row | typed rejection | Ajv strict validation throws `FarmBenchValidationError` in loaders using `validateCatalogValue` | `validate.ts:38-48`; `validate.test.ts:37-51` | PASS |
| Wrong type in `calendar.json` | typed rejection | `parseCalendarCatalog` throws raw `TypeError` | `catalog/calendar.ts:71-81` | GAP (F-02) |
| Wrong type in `human-baselines/cohorts.json` | typed rejection | raw `TypeError` | `catalog/human-baselines.ts:28-36` | GAP (F-02) |
| Wrong type in `grain-handling.json` | typed rejection | raw `TypeError` | `catalog/grain-handling.ts:100-108` | GAP (F-02) |
| Duplicate id / bad cross-reference | typed rejection | raw `TypeError`/`RangeError` across loaders | e.g. `calendar.ts:87`, `grain-handling.ts:115-124`, `source-register.ts:1454` | GAP (F-02) |
| `Bun.file().json()` syntax error | typed rejection | raw `SyntaxError` from `Bun.file(...).json()` before parser runs | e.g. `calendar.ts:64-66`, `human-baselines.ts:20` | GAP (F-02) |

## B. Tool arguments

| Input case | Expected | Actual behavior | Code / evidence | Status |
|---|---|---|---|---|
| Non-object args (string/array) | `VALIDATION_ERROR` | `hasValidArgShape` rejects before handler | `tool-validation.ts:74-77`; `dispatcher.ts:1148-1160`; `boundary.test.ts:111-119` | PASS |
| Declared tool: missing required field | `VALIDATION_ERROR` + issues | closed `inputSchema` rejects | `dispatcher.ts:1161-1171`; `boundary.test.ts:129-138` | PASS |
| Declared tool: mistyped field | `VALIDATION_ERROR` | closed typed schema rejects | `boundary.test.ts:139-143` | PASS |
| Declared tool: unknown field | `VALIDATION_ERROR` | `additionalProperties:false` rejects | `boundary.test.ts:144-148` | PASS |
| Required-alternative generated tool missing `field_id`/`fieldId` | `VALIDATION_ERROR` | closed dispatch schema + `anyOf` required rejects | `registry.ts:251-294,332-356,399-406` | PASS |
| Generated tool: unknown key | `VALIDATION_ERROR` | **accepted** — `validationSchemaFor` omits `additionalProperties:false` for non-required tools | `registry.ts:216-233,387-394` | GAP (F-01) |
| Generated tool: wrong type for known key | `VALIDATION_ERROR` | **accepted** — property fragments are `{}`; handler then defaults via `numberArg`/`stringArg` | `registry.ts:227`; `registry-types.ts:171-174,291-298` | GAP (F-01) |
| `dry_run: true` on unsupported tool | `VALIDATION_ERROR` | explicit check in `validateToolArgs` | `tool-validation.ts:43-53`; `schema-handler-parity.test.ts:177-186` | PASS |
| snake_case alias `field_id`/`lot_id` | accepted, normalized | in advertised key vocabulary; normalized at invoke | `registry-types.ts:206-240,247-288`; `boundary.test.ts:155-161` | PASS |
| Args > 64 KiB | `PAYLOAD_TOO_LARGE` | rejected before validation | `dispatcher.ts:921-934`; `dispatcher-payload.test.ts:41-49` | PASS |
| Args non-JSON-serializable | `VALIDATION_ERROR` | `JSON.stringify` catch | `dispatcher.ts:905-920` | PASS |
| Batch length 13 (> 12) | `BATCH_TOO_LARGE`, retriable, no mutation | single rejection envelope, `chargeRound:false`, before snapshot | `dispatcher.ts:1483-1492`; `limits.ts:13` | PASS |
| `end_phase` before last batch element | `PHASE_ADVANCEMENT_NOT_FINAL`, retriable | rejected before snapshot | `dispatcher.ts:1493-1507` | PASS |
| Batch with failing second call | earlier call's mutations rolled back | full snapshot/restore incl. grid + store | `dispatcher.ts:1508-1539`; `session-snapshot.ts:67-149`; `invoke-batch-rollback.test.ts:17-59` | PASS |
| Handler throws `ToolInputError` | `VALIDATION_ERROR` | `classifyToolError` → `VALIDATION_ERROR`, `harness:false` | `tool-codes.ts:581-583`; `boundary.test.ts:66-69` | PASS |
| Handler throws raw `TypeError` on bad input | `VALIDATION_ERROR` | `HARNESS_ERROR`, `harness:true` | `tool-codes.ts:587-589`; `boundary.test.ts:57-65` | GAP (F-04) |

## C. Provider payloads

| Input case | Expected | Actual behavior | Code / evidence | Status |
|---|---|---|---|---|
| Fenced JSON with valid `calls[]` | accepted, each call validated | structural parse → `invokeBatch` | `prompt.ts:491-538`; `session.ts:776-822` | PASS |
| Non-JSON response text | explicit parse error, no mutation | `parseError: 'response is not valid JSON'` → failure class | `prompt.ts:498-503`; `session.ts:792-804` | PASS |
| Call entry not an object | parse error | returns `parseError` | `prompt.ts:512-515` | PASS |
| Missing/empty `name` | parse error | returns `parseError` | `prompt.ts:517-519` | PASS |
| `args` not an object | parse error | returns `parseError` | `prompt.ts:520-528` | PASS |
| Native call with `arguments: '{bad'` | no handler sees a string payload | adapter keeps raw string; `hasValidArgShape` rejects at dispatch | `openrouter.ts:291-298`; `dispatcher.ts:1148-1160` | PASS (deferred) |
| Unknown tool name from provider | stable `NOT_FOUND`/unknown-tool rejection | dispatcher unknown-tool path + registered codes | `dispatcher.ts:937+`; `boundary.test.ts:212-230` | PASS |
| >12 tool calls in one provider round | `BATCH_TOO_LARGE` retriable | `invokeBatch` batch guard | `dispatcher.ts:1483-1492` | PASS |
| Perturbed/renamed tool call | translated then validated | `translatePerturbedCall` → `invokeBatch` | `session.ts:805-821` | PASS |

## D. Persisted reads

| Input case | Expected | Actual behavior | Code / evidence | Status |
|---|---|---|---|---|
| Valid snapshot with matching hash | accepted | `parseSnapshotRow` returns state | `snapshot-storage.ts:242-258` | PASS |
| Invalid JSON text | `INVALID_PERSISTED_DATA` | `decodeJsonArtifact` throws | `persisted-json.ts:63-72` | PASS |
| Missing `clock` / wrong shape | `INVALID_PERSISTED_DATA` | `requireRecord` throws | `persisted-json.ts:76-85`; `integrity.test.ts:97-125` | PASS |
| Bad `phase` enum | `INVALID_PERSISTED_DATA` | explicit phase check | `persisted-json.ts:119-130` | PASS |
| Tampered `state_json` with stale hash | `STATE_HASH_MISMATCH` | recompute hash mismatch | `snapshot-storage.ts:249-256`; `integrity.test.ts:61-95` | PASS |
| Score not reconciling with NAV | `INVALID_PERSISTED_DATA` | profit reconciliation check | `persisted-json.ts:154-162` | PASS |
| Unknown outcome string | `INVALID_PERSISTED_DATA` | fail-closed enum | `persisted-json.ts:187-201` | PASS |
| Non-string entry in toolCalls | `INVALID_PERSISTED_DATA` | element check | `persisted-json.ts:173-184` | PASS |
| Shape-valid but invariant-invalid state (negative cash, duplicate ids) | typed rejection on read | **accepted** until a later tick / `verify-run` | `persisted-json.ts:131` cast; no invariants call in persistence (F-03) | GAP (F-03) |

## Matrix summary

- `PASS`: the large majority of intended rejections, including all provider
  payload cases, all batch guards, hash tamper detection, and declared-tool
  schema enforcement.
- `GAP`: 3 clusters — catalog error typing (F-02), generated-tool dispatch
  schema openness/typelessness (F-01), persisted-read invariant depth (F-03),
  plus the raw-throw classification nuance (F-04).
- `INFO`: provider adapters deliberately defer schema validation to the tool
  boundary; this is correct by design but worth stating explicitly.
