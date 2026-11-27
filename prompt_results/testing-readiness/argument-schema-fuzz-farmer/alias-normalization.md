# Alias normalization

**Verdict: partially guarded.** The 20 declared snake→camel ID aliases normalize deterministically and copied keys never fail validation, but normalization happens *after* dispatch validation, and advertised non-ID aliases that are not in `TOOL_ARG_ALIASES` are silently ignored by handlers.

## Intent

`lat.md/tool-domains.md#Argument normalization`: "Tool arguments are normalized at the invoke boundary so persisted aliases do not become validation failures." `src/farmbench/tools/registry-types.ts:189-220` documents `TOOL_ARG_ALIASES` as mirroring snake_case id aliases to camelCase "without overwriting an explicitly supplied camelCase value, and without deleting the original key"; `:222-246` `normalizeToolArgKeys` is the implementation. `lat.md/tool-domains.md#Schema fallbacks` adds that validation "tolerat[es] aliases that the fallback inventory has not enumerated yet."

## Reality (code-traced)

- `src/farmbench/tools/registry-types.ts:199-220` — `TOOL_ARG_ALIASES` has **20** entries: `herd_id`, `premises_id`, `colony_id`, `field_id`, `crop_id`, `product_id`, `machine_id`, `operator_id`, `work_order_id`, `order_id`, `lot_id`, `loan_id`, `policy_id`, `worker_id`, `contract_id`, `supplier_id`, `program_id`, `zone_id`, `implement_id`, `animal_id`. `dry_run` is deliberately excluded (`:194-195`).
- `src/farmbench/tools/registry-types.ts:227-246` — `normalizeToolArgKeys` copies only when the snake value is a non-empty string and the camel value is absent/empty/mistyped; returns the input unchanged when there is nothing to mirror.
- `src/farmbench/runner/dispatcher.ts:1061` — `validateToolArgs(tool, args ?? {})` validates the **raw** args; `:1135` — `tool.invoke(..., normalizeToolArgKeys(args), ...)` applies normalization only when calling the handler. **Validation precedes normalization.**
- All 20 alias keys (and 19 of 20 camel targets; `implementId` is absent from `ALL_TOOL_ARG_KEYS` but present in `COMMON_TOOL_ARG_KEYS`) are covered by the provider/validation key sets, so in practice aliases pass validation because both spellings are *declared*, not because normalization ran first. This is a fragile invariant: adding an alias to `TOOL_ARG_ALIASES` without adding both spellings to the key sets would reintroduce "persisted aliases become validation failures".
- `src/farmbench/tools/registry/scheduler.ts:74-97` — the hand-written work-order schemas declare `id`, `workOrderId`, `work_order_id`, `orderId` with an `anyOf`, so aliases are accepted on those closed schemas too.
- `src/farmbench/tools/registry/finance.ts:880-894` (`get_upcoming_obligations`) and `:934-948` (`project_cash_flow`) declare both `horizonDays` and `horizon_days`; `src/farmbench/tools/registry/labor.ts:441-450` declares `seasonPhase` and `season_phase`.

## Probe evidence (seed 1)

| Probe | Input | Result | Classification |
|---|---|---|---|
| `plant_field` snake | `{field_id:'F-001', crop:'corn', seed_units:40, machine_id:'utility_tractor_75', operator_id:'W-owner'}` | `OK` | guarded |
| `plant_field` camel | `{fieldId:'F-001', cropId:'corn', seedUnits:40, machineId:'utility_tractor_75', operatorId:'W-owner'}` | `OK` | guarded |
| `plant_field` copied keys | `{field_id:'F-001', fieldId:'F-999', crop:'corn', seed_units:40}` | `UNKNOWN_FIELD` with `fieldId:'F-999'` — camel wins, no validation failure | guarded |
| `buy_livestock` copied aliases | `{species:'cow', head:2, herd_id:'H-1', herdId:'H-2'}` | `OK` | guarded |
| `get_upcoming_obligations` snake / camel / both | `{horizon_days:30}` / `{horizonDays:30}` / `{horizonDays:10, horizon_days:30}` | all `OK` | guarded |
| `normalizeToolArgKeys` unit | `{field_id:'F-1', fieldId:'F-2', herd_id:'H-1'}` | `{field_id:'F-1', fieldId:'F-2', herd_id:'H-1', herdId:'H-1'}` — original keys retained, explicit camel wins | guarded |
| `store_grain` with advertised `binId` | `{action:'store', lotId:'L-001', binId:'S-001'}` | `VALIDATION_ERROR`, `structureId:''` — advertised key silently ignored by handler (`src/farmbench/tools/registry/storage.ts:1011` reads only `structureId`) | **unguarded (silent default)** |
| `store_grain` with advertised `bin_id` | same with `bin_id` | `VALIDATION_ERROR`, `structureId:''` — same | **unguarded (silent default)** |
| `store_grain` with `structure_id` (not advertised) | `{action:'store', lotId:'X', structure_id:'Y'}` | `VALIDATION_ERROR`, `structureId:''` — no alias mapping exists | guarded (key not advertised) |
| `start_work_order` / `get_fields` copied-key behavior | both spellings declared in schemas | accepted | guarded |

The `binId`/`bin_id` case is the concrete mismatch: both keys are present in every generated provider schema via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:46-47`), but they are not in `TOOL_ARG_ALIASES`, and `store_grain`'s handler only reads `structureId`. A strict native caller sending the advertised `binId` gets a rejection whose echoed data shows `structureId:''` rather than an actionable "unknown/alias" error.

## Cross-relevance

- `agent-readiness-v2/cow-farmer/stage-2-acquisition.md:17-18` — "Legacy argument aliases still mislead. `TOOL_ARG_ALIASES` maps `lot_id -> lotId`, not `inventoryLotId`, and has no `quantity -> quantityKg/quantityL`." Confirmed: those pairs are absent from `TOOL_ARG_ALIASES`. The schema advertises all of them, so a snake `inventory_lot_id` is not mirrored (and not advertised) — residual of that finding.
- `agent-readiness-v2/value-added-direct-marketing-farmer/stage-6-marketing.md:37` proposes a migration alias for `send_to_processing` via `TOOL_ARG_ALIASES`; that table is tool-argument aliases only, not tool-name aliases, so the proposed fix would need a different mechanism.
- `agent-readiness-v2/crops-only-farmer/stage-4-tending.md:36` asks for a schema-vs-handler parity test; the `binId` case is a concrete test candidate.
- Sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md:26-38` confirms deterministic alias mirroring and copied-key behavior; this document adds the post-validation ordering and the `binId` silent-default case.
