# Stage 7 - Notice seam

Do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

## What works

This is by design and documented: standing rules are "free intents; a purchased asset is the priced equipment that executes them" (`lat.md/scheduler.md#Capital automation`). The code is honest about it:

- `no_execution_seam` is recorded when a non-irrigation rule has no matching serviced asset, together with an `AUTOMATION_RULE_ADVISORY` notice that names the fix (`buy_automation`) or the ambiguity (`set_automation` with `assetId`) (`src/farmbench/engine/automation.ts:700-730`).
- `power_unavailable` is recorded (with a notice) when the asset exists but power/backup cannot carry it (`:731-745`).
- `asset_already_executed_tonight:<id>` is recorded when an earlier rule used the asset (`:746-755`).
- Only `irrigation_timer` proposes a work order (`createWorkOrder` for `irrigate_run`, `:620-660`), and it also reports `needs_activation` with `activate_work_order` when it cannot auto-activate.

So on an uncapitalised farm, five of six kinds emit the advisory and one proposes work; with capital and unambiguous bindings, four kinds execute real effects, `security` remains notice-only (`FB-08-01`), and the ambiguous shared kinds may still advise (`FB-08-02`).

## What is broken or missing

- **`FB-08-02` (Low): shared rule kinds make unbound rules ambiguous.** `overnight_work_continuation` is served by three asset kinds (`auto_scraper`, `grain_dryer_controller`, `egg_collector`) and `security` by two (`generator_auto_transfer`, `security_camera`) (`src/farmbench/engine/automation-profiles.ts:91-171`). `assetForRule` returns undefined when more than one candidate matches (`src/farmbench/engine/automation-assets.ts:372-396`), so an unbound rule of those kinds executes nothing even when the farm owns and services the assets - it only advises. `lat.md/scheduler.md#Capital automation` says "an enabled explicit or legacy-kind rule binds exactly one asset", which does not hold for these kinds.
- The advisory code `no_execution_seam` is used for two different situations - "no asset at all" and "several assets, none unambiguous" - distinguished only by prose, not by a code.
- The irrigation rule's advisory (`needs_activation`) is a real work-order proposal; the other kinds never propose work, so the agent's only lever for them is capital purchase plus exact binding.

## How to fix

- Split the advisory code: `no_serviced_asset` vs `ambiguous_asset_binding`, and include `candidateAssetIds` in the data.
- Correct the doc to say a legacy-kind rule binds an asset only when exactly one candidate resolves.
- Consider letting a rule with `fieldId`/`herdId` disambiguate by linked asset (it already tries `linkedId`), and otherwise require `assetId` at registration for multi-asset kinds.

## Evidence

- `src/farmbench/engine/automation.ts:620-755`; `src/farmbench/engine/automation-assets.ts:372-420`; `src/farmbench/engine/automation-profiles.ts:91-171`.
- `lat.md/scheduler.md#Standing night automations`; `lat.md/scheduler.md#Capital automation`.
- Runtime: not re-probed.
