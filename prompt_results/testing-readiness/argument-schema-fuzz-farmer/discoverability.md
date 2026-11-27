# Discoverability

**Verdict: partially guarded.** Rejections often name an enabling tool or redirect, and the provider schema is exhaustive in key count — but the 116–269-property schemas and raw `UNKNOWN_*`/`error` codes make the actionable path hard to find, and several advertised keys are irrelevant to the specific tool.

## Intent

`lat.md/tool-catalog.md#Markets and logistics`: "`sell_product` is livestock-only: a crop product now returns a validation rejection with `redirect: ['sell_spot', 'settle_elevator']` instead of an opaque `NOT_FOUND`, and all of its accepted product aliases are normalized before settlement." `lat.md/machinery-labor.md#Inputs and upkeep`: "labor-tool rejections name the enabling tool." `lat.md/tools.md#Observations`: opportunities carry `tool`, `label`, `requires`; phase-lock rejections report `lockedUntilPhase`; a `paused_operator` order alert names `repair_machine` and `activate_work_order`. `lat.md/providers.md#Fidelity and perturbation` says the text prompt lists at most 200 tool names while "native tool schemas carry the complete surface."

## Reality (code-traced)

- `src/farmbench/runner/dispatcher.ts:973-992` adds `enablingTool:'buy_livestock'` for unsatisfied livestock prerequisites; `:1006-1027` adds `enablingTool:'hire_worker'` for labor tools with no crew; `:936-971` lists `alternatives` for owner-capability blocks; `:851-879, 1029-1044` supplies `lockedUntilPhase`.
- `src/farmbench/tools/registry/markets.ts` — `sell_product` crop rejection carries `redirect:['sell_spot','settle_elevator']` (observed); the selling tools themselves resolve the path.
- `src/farmbench/tools/registry.ts:524-584` `exportToolSchemas` emits an `inputSchema` for all 387 tools; `:366-370` adds `title`/`description` from the tool definition; `:554-568` injects a `dry_run` property for machinery/labor/markets/finance domains (`:187-192` `DRY_RUN_DOMAINS`, 109 tools accept it).
- `src/farmbench/providers/prompt.ts` caps the text `Available tools:` line at 200 names (per `lat.md/providers.md`); the provider relies on native schemas for the rest. With 116–269 properties per schema, a native caller must sift a large generic key set to find the few keys its handler reads.
- `src/farmbench/tools/input-schema-fallbacks.ts:145-152` is why: every generated schema merges all 117 `COMMON_TOOL_ARG_KEYS` regardless of the tool's domain.

## Probe evidence (seed 1)

| Probe | Result | Classification |
|---|---|---|
| `sell_product {product:'corn'}` | `VALIDATION_ERROR`; `reason:'crop products are sold through the crop-sale tools'`; `redirect:['sell_spot','settle_elevator']` | guarded |
| `start_work_order {operation:'irrigate_run', field_id:'F-001'}` | `VALIDATION_ERROR`; `enablingTool:'irrigate_field'` | guarded |
| `assign_task {}` with no crew | `PHASE_NOT_ALLOWED`; `enablingTool:'hire_worker'` | guarded |
| `manage_livestock {action:'feed'}` with probe-only `livestock:[]` | `TOOL_NOT_AVAILABLE`; `enablingTool:'buy_livestock'` | guarded |
| `get_soil_report {field_id:'F-NOPE'}` | `VALIDATION_ERROR`, `reason:'field does not exist'` — no `enablingTool` needed (not a gating case) | guarded |
| `get_observation {totally_unknown_key:1}` | `OK` — silent ignore; no signal that the key was bogus | partially guarded |
| `store_grain {binId:'S-001', lotId:'L-001'}` | `VALIDATION_ERROR`; echoed `structureId:''` — advertised `binId` silently ignored | **unguarded** (see `alias-normalization.md`) |
| Generated provider schema property count | min 116 / max 269 / avg 128.7 for 377 tools; e.g. read-only `get_observation` has 125 properties, most irrelevant | partially guarded |
| `get_profit_levers {}` | `OK`; publishes revenue/cost levers with prerequisite tools (per `lat.md/tool-catalog.md`) | guarded |
| Unknown tool | `UNKNOWN_TOOL` → 3rd call `LIMIT_REACHED` with `lockedUntilPhase` | guarded |
| `sell_spot` no quote | `INVALID_SALE` with `reason`, but `status:'error'` and no `enablingTool`/`action:'dry_batch'` hint | **partially guarded** |
| `manage_livestock` with a real but missing herd id | `UNKNOWN_ID` — no canonical `NOT_FOUND` and no hint to `buy_livestock` (that hint only fires when the whole domain is absent) | partially guarded |

`ELEVATOR_REJECTED` is documented in `lat.md/marketing-channels.md#Elevator and freight` and the rejection data includes moisture, but v2 `crops-only-farmer/stage-5-harvest-and-storage.md:24` (F-10) and `stage-2-acquisition.md:27` still find no `enablingTool:'manage_storage'`/`action:'dry_batch'`. Code-traced at `src/farmbench/tools/registry/markets.ts:356-364`; this audit did not drive a wet-lot sale, so it is carried as a v2 finding rather than a new probe result.

## Cross-relevance

- `agent-readiness-v2/README.md:19-21` — opportunities with labels/prerequisites are FIXED, but the four-item slice never rotates; discoverability of newly active levers remains limited (outside this lens).
- `agent-readiness-v2/crops-only-farmer/stage-6-marketing.md:9,23-25` — `sell_product` redirect FIXED (confirmed); `scheduleHaulBooking` is `UNKNOWN_TOOL` (not in registry) — a stale prompt/doc name, not a schema-fuzz defect; broad generated schemas noted (confirmed).
- `agent-readiness-v2/identity-preserved-contract-grain-farmer/stage-6-settlement.md:23` (no `enablingTool` on `MALTING_SPEC_REQUIRED`/`PLANTING_BLOCKED`) and `honey-farmer/stage-2-establishment.md:22,28` (`STAND_PLAN_REQUIRED` dead end with no enabling tool) — both still open in v2 and consistent with the general pattern that `enablingTool` is added only for a few dispatcher-level gates, not per handler code.
- `agent-readiness-v2/cow-farmer/stage-7-sale.md:19` (hidden `auction`/`processor_delivery` actions absent from schemas/descriptions) — schema-coverage/discoverability overlap; not re-probed here.
- `agent-readiness/implementation-status.md:14-23, 124-128` — prompt guidance and observation opportunities were added; this audit confirms the schema surface itself is still noisy.
