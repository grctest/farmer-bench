# Findings and fixes — argument / schema fuzz farmer

Severity legend: **High** = provider/dispatch contract mismatch or unreliable error identity that can mislead an agent or silently accept malformed input; **Medium** = concrete gaps or fragile invariants with a workaround; **Low** = hygiene / type-level caveats. All fixes below are **prose proposals only** — no code was edited.

## F1 (High) — Dispatch validation is permissive for 364 of 377 generated tools while every provider schema is closed

**Where.** `src/farmbench/tools/registry.ts#validationSchemaFor` (`:203-221`) builds `additionalProperties` only when `closed=true` and leaves every declared property as `{}`; `#TOOL_REGISTRY` (`:349-395`) assigns that schema as `validationInputSchema` to 377 generated tools. Only the 13 tools in `#REQUIRED_TOOL_ARGS` (`:239-282`) get a closed schema via `withRequiredArgs` (`:320-344`). By contrast `#fallbackInputSchema` (`:224-237`) and `#exportToolSchemas` (`:524-584`) are closed (`additionalProperties:false`) with typed properties from `toolArgSchema` (`src/farmbench/tools/input-schema-fallbacks.ts:154-169`). `src/farmbench/runner/tool-validation.ts#validateToolArgs` (`:39-60`) uses `validationInputSchema ?? inputSchema`.

**Evidence.** Enumeration: 387 closed provider schemas, 13 closed dispatch schemas, 364 permissive dispatch schemas. Seed-1 probes: `get_observation {totally_unknown_key:1}` → `OK`; `manage_consultation {action:123}`, `{fieldId:['a']}`, `{quantity:{nested:true}}` reached handlers (which returned their own `VALIDATION_ERROR`); `record_ancillary_income {amountCents:'not-a-number'}` reached the handler and returned `NO_OFFER` rather than a type error; `get_observation {zones:Array(3000)}` → `OK`. No crash or state corruption was observed, but malformed input is silently accepted at the boundary.

**Proposed fix.** Make `#validationSchemaFor` reuse the same closed per-tool schema used for the provider view: for generated tools set `validationInputSchema = fallbackInputSchema(name, domain)` (already keyed by `tool.name` and merged with `COMMON_TOOL_ARG_KEYS`, so known aliases remain valid), then layer the existing `#withRequiredArgs` `allOf`/`anyOf` requirements on top. If a staged rollout is required, add a per-domain flag in `registry.ts` and flip domains one at a time, with `tests/unit/tools` assertions that an unknown key and a wrong-typed declared key both produce `VALIDATION_ERROR` issues for every generated tool. Keep `dry_run` typed boolean and present for `DRY_RUN_DOMAINS`. Update `lat.md/tool-domains.md#Schema fallbacks`, which currently says validation "enforces the dispatch schema for every generated tool" without distinguishing the two views.

**Cross-relevance.** Sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md` records the same defect (its counts were 385/375; now 387/377). `agent-readiness-v2/crops-only-farmer/stage-1-orientation.md:23` (F-17) notes broad generated schemas; `implementation-status.md:113-116` calls the fallback "closed" (true only for the provider facade).

## F2 (High) — `canonicalToolCode` is dead code; legacy codes never reach the canonical vocabulary

**Where.** `src/farmbench/tools/tool-codes.ts#canonicalToolCode` (`:478-484`) and `#LEGACY_TOOL_CODE_ALIASES` (`:54-62`) are referenced nowhere outside `tool-codes.ts` (verified by grep over `src/`). `src/farmbench/runner/dispatcher.ts#envelope` (`:514-535`) calls `#requireToolResultCode` (`:470-475`, membership check only) and passes the raw code; the final envelope at `:1264` does likewise.

**Evidence.** `manage_livestock` with no matching herd returns `UNKNOWN_ID` (status `rejected` only because `toolStatusForCode` has a known-`UNKNOWN_*` branch, `registry-types.ts:272`); unknown tool returns `UNKNOWN_TOOL`; `get_soil_report {field_id:'F-NOPE'}` returns `VALIDATION_ERROR` instead of `NOT_FOUND`. `lat.md/tool-domains.md#Result codes` and `lat.md/error-model.md#Tool result codes` explicitly claim canonicalization happens.

**Proposed fix.** Call `canonicalToolCode(code)` at the dispatcher seam — in `#envelope` before `toolStatusForCode`/`requireToolResultCode`, and in the final envelope at `:1264` (or centralize so both use one normalized value). Keep `LEGACY_TOOL_CODE_ALIASES` as the single mapping and add a contract test asserting `UNKNOWN_ID` and `UNKNOWN_TOOL` envelopes carry `code:'NOT_FOUND'`, `UNKNOWN_ACTION` carries `VALIDATION_ERROR`, `INSUFFICIENT_FUNDS` carries `INSUFFICIENT_CASH`, `TOOL_NOT_AVAILABLE` carries `PHASE_NOT_ALLOWED`. Alternatively, if raw codes are intentionally retained for compatibility, delete the doc claim and expose `canonicalToolCode` through `src/farmbench/public/ops-runner.ts` so consumers can normalize explicitly.

**Cross-relevance.** No v2 scenario records dead canonicalization; the error-code inventory in `agent-readiness-v2/risk-first-insurance-farmer/findings-and-fixes.md:62` enumerated handler codes but not the canonicalization gap.

## F3 (High) — Genuine rejection codes map to `status:'error'`

**Where.** `src/farmbench/tools/registry-types.ts#toolStatusForCode` (`:263-280`) consults `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` (`:402-430`, 27 codes); any other non-boundary, non-canonical code becomes `error`.

**Evidence.** 321 registered codes → 83 `rejected`, 235 `error`, 1 each `ok`/`queued`/`partial`; most of the 235 are informational codes used only inside `data`, but real top-level rejections are among them. Probe: `sell_spot` evening with no quote → `INVALID_SALE`, `ok:false`, `status:'error'`. Code-traced: `ELEVATOR_REJECTED`, `STAND_PLAN_REQUIRED`, `SKILL_TOO_LOW`, `MALTING_SPEC_REQUIRED`, `PLANTING_BLOCKED`, `CROP_NOT_MATURE`, `NO_CAPABLE_EQUIPMENT` are also absent from `DOMAIN_REJECTION_CODES`.

**Proposed fix.** Expand `DOMAIN_REJECTION_CODES` with the actionable rejection codes that handlers actually return as top-level `code` (start with the seven above, then generate the candidate list by static extraction of `code:` literals from `src/farmbench/tools/**` and a sample of dispatcher runs), keeping `HARNESS_ERROR` as the only harness code and leaving informational `*_OK`/`*_RECEIVED`/`*_DEFERRED` codes out. Add a test that asserts a representative rejection from each affected domain has `status:'rejected'` and that `HarnessError` remains `error`. Do not reclassify the informational codes that only appear in `data`.

**Cross-relevance.** v2 `certified-organic-ecosystem-farmer/findings-and-fixes.md:17,68-70` (CE-7) and `risk-first-insurance-farmer/findings-and-fixes.md:62-63` (RF-11) proposed `DOMAIN_REJECTION_CODES`; the six CE-7 codes and RF-11 codes are now in it — **stale/fixed**. The residual set above is new to this audit. `identity-preserved-contract-grain-farmer/stage-6-settlement.md:23` overlaps for `MALTING_SPEC_REQUIRED`.

## F4 (Medium) — Per-tool fallback entries lag handler argument surfaces

**Where.** `src/farmbench/tools/input-schema-fallbacks.json` (generated) → `TOOL_ARG_KEYS_BY_NAME` (`input-schema-fallbacks.ts:11-13`); `fallbackArgKeysFor` (`:145-152`) merges `COMMON_TOOL_ARG_KEYS` (`:24-142`).

**Evidence.** 48 tools have no per-tool entry and 10 have only `action`; after the common-key merge none is literally `action`-only, but domain-specific keys are missing. Confirmed gaps: `record_block_yield` lacks `yieldScore` (and `blockId`) although `src/farmbench/tools/registry/perennial-blocks.ts#record_block_yield:200` reads `yieldScore` and defaults it to `NaN`; `harvest_perennial_block` lacks `blockId`; `mix_tmr` lacks `components`, `grainLotId`, `proteinLotId`, `mineralLotId`, `rationId`, `transitionDays` although `src/farmbench/tools/registry/inputs.ts:373-400` reads them; `get_protected_structure_status` lacks `structureId`.

**Proposed fix.** Add per-tool entries for these four tools in the generator that produces `input-schema-fallbacks.json`, add `yieldScore` and `blockId` to `COMMON_TOOL_ARG_KEYS` if they are broadly used, regenerate both files together, and add a schema-vs-handler parity test that extracts string-literal argument keys from each handler (`stringArg`/`numberArg`/`asRecord()[...]` reads) and asserts they are present in `exportToolSchemas()[name].inputSchema.properties`. Prioritize mutations over reads.

**Cross-relevance.** `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-4-yield-path.md:28` (N-03, `yieldScore`) — still open. `agent-readiness-v2/cow-farmer/stage-2-acquisition.md:18` (`mix_tmr` keys, F9 residual) — still open. `agent-readiness-v2/crops-only-farmer/stage-4-tending.md:36` proposes the parity test. `implementation-status.md:35` removed a stale `get_pesticide_storage` key but did not close these.

## F5 (Medium) — Alias normalization runs after validation, making "aliases never become validation failures" an undocumented invariant

**Where.** `src/farmbench/runner/dispatcher.ts:1061` validates raw `args`; `:1135` passes `normalizeToolArgKeys(args)` to the handler. `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`:199-220`) has 20 entries; `normalizeToolArgKeys` (`:227-246`).

**Evidence.** All 20 alias spellings are currently present in `ALL_TOOL_ARG_KEYS`/`COMMON_TOOL_ARG_KEYS`, so both spellings are declared in provider and dispatch schemas and no failure was observed: `plant_field` snake/camel/copied-key probes all returned `OK`; `normalizeToolArgKeys` retained originals and let explicit camel win. The risk is latent: adding a `TOOL_ARG_ALIASES` entry without adding both spellings to the key sets would make a persisted snake key fail closed-schema validation before normalization.

**Proposed fix.** In `invokeToolCore`, compute `const normalizedArgs = normalizeToolArgKeys(args ?? {})` once, validate **that** value, and pass it to `tool.invoke`, while keeping the idempotency key/`failureKey` on the original `args` so call identity does not change. Alternatively, keep the current order but add a module-load assertion in `registry.ts` that every `TOOL_ARG_ALIASES` key and target appears in `ALL_TOOL_ARG_KEYS` or `COMMON_TOOL_ARG_KEYS`, and document the ordering in `lat.md/tool-domains.md#Argument normalization`.

**Cross-relevance.** Sibling `adversarial-exploit-farmer/schema-and-aliases.md:16` records the ordering but treats it as acceptable; this finding adds the latent-regression argument. `agent-readiness-v2/cow-farmer/stage-2-acquisition.md:17` shows the alias table is already incomplete for non-ID pairs.

## F6 (Medium) — Advertised non-ID aliases are silently ignored by handlers

**Where.** `src/farmbench/tools/input-schema-fallbacks.ts:46-47` advertises `bin_id`/`binId` on every generated schema; `src/farmbench/tools/registry/storage.ts:1011` `store_grain` reads only `structureId`.

**Evidence.** `store_grain {action:'store', lotId:'L-001', binId:'S-001'}` and the `bin_id` variant both return `VALIDATION_ERROR` with echoed `structureId:''` — no signal that the advertised key was ignored. `structureId` is in the schema, so a native caller can discover the right key only by trial.

**Proposed fix.** Either extend `TOOL_ARG_ALIASES` with `binId → structureId` and `bin_id → structureId` (and audit other `*_id`/`Id` pairs for the same mismatch), or change `store_grain` to read `stringArgAny(input, 'structureId', 'binId', 'bin_id')` and include the resolved id in the rejection data. Prefer the alias-table route if the normalization ordering from F5 is fixed first. Add a dispatcher probe for each advertised `*_id` alias on mutation tools.

**Cross-relevance.** `agent-readiness-v2/cow-farmer/stage-2-acquisition.md:17` records the related `inventoryLotId`/`quantity` alias gap; `agent-readiness-v2/value-added-direct-marketing-farmer/stage-6-marketing.md:37` proposes a tool-name migration alias via `TOOL_ARG_ALIASES`, which is the wrong mechanism (that table is argument aliases) — correct that proposal when touching this code.

## F7 (Low) — Provider schemas are bloated to 116–269 properties per tool

**Where.** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:145-152`) merges 117 common keys into every generated tool; `src/farmbench/tools/registry.ts#exportToolSchemas` (`:524-584`) publishes them.

**Evidence.** min 116 / max 269 / avg 128.7 properties across 377 generated tools; read-only `get_observation` carries 125. The text prompt compensates by capping `Available tools:` at 200 names (`lat.md/providers.md#Fidelity and perturbation`), but native callers still receive the full noisy schema.

**Proposed fix.** Generate per-tool key sets from handler signatures in `#TOOL_ARG_KEYS_BY_NAME` (F4's parity test can be the source), keep only genuinely shared keys in `COMMON_TOOL_ARG_KEYS`, and set `additionalProperties:false` consistently (which F1 already requires). Verify with `provider schema parity` tests so a future status tool cannot regress to an `action`-only schema.

**Cross-relevance.** `agent-readiness-v2/crops-only-farmer/stage-1-orientation.md:23` (F-17) — still open.

## F8 (Low) — `ToolFailureData` is intersected with `TData` on the failed branch

**Where.** `src/farmbench/runner/dispatcher.ts:264-268` (`{ok:false, data: TData & ToolFailureData}`).

**Evidence.** All failure probes returned at least one failure field (`issues`, `reason`, `enablingTool`, domain data), and both narrowing guards worked — so this is a static-typing caveat only: a caller opting into a concrete `TData` sees `TData` fields typed as present on failures too.

**Proposed fix.** Document the intersection in `lat.md/public-api.md#Tool envelopes` and in the exported JSDoc, or change the failed branch to `data: ToolFailureData & Partial<TData>` if source compatibility permits; add an `expect-type` assertion in the public API test suite.

## What held (do not regress)

- 387 registered tools, 387 provider-visible, 387 closed provider schemas, 0 placeholders, no duplicate names (`registry.ts:397-407` throws on duplicates).
- Shape validation (`hasValidArgShape`), `undefined`-value rejection, JSON-serializability check, 64 KiB `MAX_ARGS_BYTES`, and 3-strike `LIMIT_REACHED` with `lockedUntilPhase` all produced stable `VALIDATION_ERROR`/`PAYLOAD_TOO_LARGE`/`LIMIT_REACHED` envelopes.
- Required-argument alternatives on the 13 high-value tools: `{}` and blank alternatives both rejected with structured `issues[]`; snake and camel spellings both satisfied the groups; copied keys never failed validation.
- Hand-written closed schemas (`get_fields`, `get_inventory`, `get_work_orders`, `get_notices`, `get_upcoming_obligations`, `project_cash_flow`, `get_hire_market`, `pause`/`cancel`/`reorder_work_order`) enforced types, minimums, maximums and `additionalProperties:false`.
- `classifyToolError` + `requireToolResultCode` + `pushHarnessError` kept handler throws and unregistered codes as bounded `HARNESS_ERROR` envelopes; no probe generated a harness fault or a thrown exception.
- Phase/availability gating, `enablingTool` on livestock/labor prerequisites, `redirect` on crop `sell_product`, `enablingTool:'irrigate_field'` on controlled irrigation work orders, and the evening-only `sell_spot` path all behaved as documented.
- Both envelope narrowing guards agreed with `ok` on every probed result; failure data always carried a reason/issues/enabling/domain payload.
- Out-of-range strings/arrays were rejected or handled without crashing (`PAYLOAD_TOO_LARGE` at 70 KB; 31 KB array reached the handler and returned `UNKNOWN_ZONE`).
- Two v2 "new critical" items were re-checked and are stale/fixed in this tree: `manage_sprayer clean` snapshot crash (`src/farmbench/engine/sprayer-hygiene.ts:293-306` now uses `...rest`; probe `register`→`clean`→`status` all `OK`), and the CE-7/RF-11 six-code `toolStatusForCode` gap (`DOMAIN_REJECTION_CODES` present).

## Suggested verification after fixes (not run — analysis only)

```sh
bun run check
bun run farmbench smoke --seed 1
bun test tests/unit/tools tests/unit/runner
```

Add a provider-schema-vs-dispatch parity suite that, for all 387 tools, asserts: (a) `validationInputSchema.additionalProperties === false`; (b) every `exportToolSchemas()[name].inputSchema.properties` key is accepted by `validateToolArgs` with its declared type and rejected with a wrong type; (c) unknown keys are rejected; (d) every handler-read argument key appears in the exported properties.
