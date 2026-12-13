# Stage 2 — Renamed tool list

Does `perturbedToolList` give the model consistent renamed names for the phase's tools?

**Partially.** The rename map is simple and reversible (`<name>_v2`,
`runner/perturbation.ts:46-55`, `111-142`), and it is applied to:

- the `Available tools:` text line, through `applyPromptPerturbation`
  (`perturbation.ts:214-220`), and
- the native tool schemas, through `providerToolsForSession`
  (`providers/prompt.ts:1076`).

It is **not** applied to other places where the same tool names appear in the model input:

- the core tool argument cheat-sheet: `renderCoreToolSignatures` receives the perturbation
  but renders `${name}(${args})` with the canonical `name`
  (`providers/prompt.ts:945-990`, used at `641-648`);
- alert `enablingTool`, `requires`, opportunity `tool` and work-order hints embedded in the
  observation (`engine/observe.ts#AlertObservation`, `#OpportunityObservation`);
- `PROMPT_TEMPLATE_LINES` protocol hints that name tools (`sell_spot`,
  `schedule_maintenance`, `repair_machine`, `activate_work_order`, `get_replant_advice`,
  `get_machinery_status`; `providers/prompt.ts:140-152`);
- the previous-batch summary and today transcript, which record canonical names.

## Impact

Translation is permissive: `canonicalToolName` strips `_v2` when present and otherwise
returns the name unchanged (`perturbation.ts:132-141`), so a canonical name from an alert
still dispatches correctly and an aliased name from the available-tools list also
dispatches. The defect is experimental validity, not a broken call: a `renamed` run is not
actually exposed to a consistently renamed interface, so it cannot measure the model's
ability to use renamed tools. An agent that mixes `plant_field` from the cheat-sheet with
`plant_field_v2` from the list sees two names for one tool.

## Fix

Route every model-visible tool mention through one render-time alias function:
`renderCoreToolSignatures` should use `perturbedToolName(name, perturbation)`, and the
observation/enabling-tool strings should be aliased (and translated back) or explicitly
excluded and documented. Add a prompt-level test that no canonical tool name appears in the
`renamed` prompt when it is not also a canonical alias.

**Runtime not re-probed.**
