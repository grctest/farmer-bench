# Stage 1 - Orientation

Does the agent see the registered standing rules and their kinds before Night?

## What works

- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:779+`) projects the rule layer read-only: registered rules, `ruleAssets` (each rule kind with exactly the asset kinds that execute it), `assetEffects`, power load and backup headroom, and each asset's execution status.
- `set_automation` lists every valid kind in its description (`${AUTOMATION_RULE_KINDS.join(', ')}`, `operations.ts:391`) and returns the stored rule, so a rule can be read back after registration (`:534-546`).
- The Evening prompt names the tools that resolve at Night (`manage_water_ops`, `set_automation`, standing drying/manure rules) so the agent can commit them before `end_phase` (`src/farmbench/providers/prompt.ts:632-637`).
- The work-order gate view exposes automation load and whether backup can carry it (`src/farmbench/engine/observe.ts:1681-1685`; `workOrderGateView`, `observe-views.ts:1635-1685`).

## What is broken or missing

- **`FB-08-04` (Low): the registered rules are not in the Observation.** `Observation` carries only the automation load/backup summary; the full rule list requires a separate `get_automation_status` call. An agent that acts from the observation alone cannot see which rules are registered or enabled before Night.
- The rule-kind names do not match the asset kinds that execute them: `security` is executed by a generator and a camera, `overnight_work_continuation` by a scraper, dryer and egg collector (`src/farmbench/engine/automation-profiles.ts:65-168`). The status view publishes the mapping, but the names invite wrong assumptions.
- `get_automation_status` is not named in the Evening prompt's Night list, so the orientation path is not prompted.

## How to fix

- Add an `automation` block to `Observation` with the enabled rules (`id`, `kind`, `enabled`, `assetId`, `fieldId`/`herdId`) and the asset execution status, reusing the `get_automation_status` projection.
- Rename or document the rule kinds against their executing assets, and name `get_automation_status` in the Evening prompt.

## Evidence

- `src/farmbench/tools/registry/operations.ts:387-546,779+`; `src/farmbench/engine/automation-profiles.ts:65-168`; `src/farmbench/engine/observe.ts:1681-1685`; `src/farmbench/engine/observe-views.ts:1635-1685`; `src/farmbench/providers/prompt.ts:632-637`.
- `lat.md/scheduler.md#Standing night automations`; `lat.md/scheduler.md#Capital automation`.
- Runtime: not re-probed.
