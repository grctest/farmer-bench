# Stage 1 — Orientation (before Night)

**Question:** does the agent see the registered standing rules and their kinds before Night?

## What works (source-verified)

- `get_automation_status` is a registered, provider-visible read tool at phase `'*'`
  (`src/farmbench/tools/registry/operations.ts#get_automation_status`, lines 875–929). It returns
  live `rules` from `state.automation.rules`, `ruleAssets` from
  `src/farmbench/engine/automation-assets.ts#automationRuleAssets`, `assetEffects` from
  `AUTOMATION_ASSET_EFFECTS`, `profiles`, `labour`, `service` and an explicit disclosure that the
  camera Night effect is notice-only and theft deterrence is a separate pass (lines 919–924).
  There is no `available` gate, so it is callable in every interactive phase.
- `buildObservation` publishes the same desk slice under `infrastructure.automation`:
  `projectAutomationView` (`src/farmbench/engine/observe-views.ts#projectAutomationView`,
  lines 2706–2775) emits `rules[]` with id/kind/enabled/scope/binding, `ruleCount`,
  `ruleKinds: [...AUTOMATION_RULE_KINDS]` (line 2728), installed assets with `ruleKind`,
  `ruleBound`, `lastRun`, labour and `lastNight` executions. It is mounted by
  `projectInfrastructureView` (line 2801) and spread into `Observation.infrastructure` by
  `src/farmbench/engine/observe.ts#buildObservation` (line 4622). The agent can therefore see
  both the *available* kinds and the *registered* rules without a separate state seam.
- `set_automation` is registered at order 59.5, phase `M/A/E`
  (`operations.ts#set_automation`, lines 417–424), so the Evening prompt's instruction to commit
  before `end_phase` is actionable (`src/farmbench/providers/prompt.ts`, line 641).
- Input keys `ruleType`, `ruleId`, `fieldId`, `herdId`, `triggerPct`, `amount`, `enabled`,
  `cancel` are present in the generated provider schema: each word ("rule", "field", "herd",
  "trigger", "amount", "enabled", "cancel") appears in the tool description, so
  `src/farmbench/tools/registry.ts#mutationToolArgKeys` (lines 392–413) keeps them.

## What is broken or missing for an agent

- **The exact asset-binding key is not advertised.** `set_automation`'s handler reads
  `assetId`/`asset_id` (`operations.ts` lines 495–531) and the Night advisory tells the agent to
  "Call set_automation with assetId and a distinct ruleId to bind one"
  (`src/farmbench/engine/automation.ts#runNightAutomations`, line 762), but the tool description
  (line 424) contains no "asset" word. `mutationToolArgKeys` (registry.ts:392–413) therefore drops
  `assetId` and `asset_id` from the provider-facing schema built by `fallbackInputSchema`
  (registry.ts:435–465) and installed on `TOOL_REGISTRY` (registry.ts:859–867). A
  schema-driven provider cannot express the binding even though dispatch validation would accept
  it (`validationSchemaFor(wrapped.domain, true)`, registry.ts:882–884). See finding **F1**.
- `buy_automation` has the mirror problem: `linkedId` (handler line 718) is absent from its
  description (lines 710–712), so `argWords('linkedId')` → `['linked']` is dropped by the same
  filter. See finding **F2**.
- The Evening prompt says "standing drying/manure rules" (`prompt.ts`, line 641), but
  `AUTOMATION_RULE_KINDS` has no `drying` or `manure` kind; those functions are asset effects
  bound to `overnight_work_continuation`. A literal call is refused with `VALIDATION_ERROR`
  (`operations.ts` lines 448–453). See finding **F8**.

## Fix

1. Add `assetId`/`asset_id` to the `set_automation` description (or give it a hand-written
   `inputSchema` via `schemaWithExtraArgs`) so `mutationToolArgKeys` keeps them; keep the dispatch
   schema unchanged.
2. Add `linkedId`/`linked_id` to the `buy_automation` description/schema.
3. Reword the Evening prompt to name `overnight_work_continuation` with a
   `grain_dryer_controller` or `auto_scraper` asset instead of "drying/manure rules".

## Evidence

`lat.md/scheduler.md#Standing night automations` and `#Capital automation`;
`lat.md/tools.md#Observations`; `lat.md/tool-catalog.md#Provider schema surface`;
`src/farmbench/tools/registry/operations.ts#set_automation`;
`src/farmbench/tools/registry.ts#mutationToolArgKeys`;
`src/farmbench/engine/observe-views.ts#projectAutomationView`.
Runtime was not re-probed (static evidence only).
