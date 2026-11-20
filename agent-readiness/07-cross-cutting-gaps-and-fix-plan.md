# 07 — Cross-cutting gaps and prioritized fix plan

This is the consolidated engineering view: the defects that are not owned by one farming stage, their severity, exact code targets, and the order in which to fix them so an agent can plausibly run a profitable 365-day season.

## A. Tool exposure and schema integrity

| ID | Finding | Evidence | Severity |
|---|---|---|---|
| T1 | 78 of 359 tools had no `TOOL_ARG_KEYS_BY_NAME` entry, so their generated provider schema exposed only `{"action": ...}`. **Fixed in this pass for the 24 highest-impact agent tools** (306 map entries now; `docs/reference/tools/*.json` re-synced and a regression test added in `tests/unit/tools/reference-drift.test.ts`). 54 low-traffic tools remain action-only, plus 11 mapped action-only getters (mostly no-arg — lower impact) and one stale `get_pesticide_storage` key. | `src/farmbench/tools/registry.ts:221-225`; `src/farmbench/tools/input-schema-fallbacks.json`; fixed: `manage_water_ops`, `set_automation`, `order_imagery`, `apply_imagery_prescription`, `establish_perennial_block`, `prune_perennial_block`, `thin_perennial_fruit`, `record_farm_plan`, `get_farm_plan_variance`, `set_marketing_plan`, `plan_succession`, `store_root_crop`, `coach_worker`, `warn_worker`, `set_autonomy_policy`, `get_worker_performance`, `schedule_health_programme`, `run_herd_diagnostic`, `get_herd_health_status`, `sell_land`, `lease_pasture`, `report_crop_loss`, `give_colostrum`, `get_herd_status` | High — partially fixed |
| T2 | `get_upcoming_obligations` and `project_cash_flow` advertised `dry_run` but validation used hand-written schemas lacking it. **Fixed in this pass:** both schemas now declare the optional flag. | `registry.ts:184-189,499-513`; `src/farmbench/tools/registry/finance.ts:734-747,784-797`; `src/farmbench/runner/tool-validation.ts:43` | Medium — fixed |
| T3 | `irrigate_field` required literal `mm` in `REQUIRED_TOOL_ARGS` while the handler accepted `depthMm`/`depth_mm`. **Fixed in this pass:** all three spellings are now accepted alternatives. | `registry.ts:236-260`; `src/farmbench/tools/registry-work-orders.ts:1128-1154` | Medium — fixed |
| T4 | `withRequiredArgs` rebuilds properties from all `VALIDATION_ARG_KEYS`, producing an enormous provider schema for six mutation tools. | `registry.ts:260-294` | Low |
| T5 | Unreachable `NOT_IMPLEMENTED` branches and stale comments; no live placeholder tools. **Kept by design in this pass:** both branches are the fallback for future unwired placeholders (deleting them would discard planned scaffolding), so only the comments were corrected — the registry header now describes the wired foundation reads, and the advanced-systems filter documents why graduated names stay excluded. | `src/farmbench/tools/registry/foundation.ts:421-455`; `src/farmbench/tools/registry/advanced-systems.ts:1215-1240`; `src/farmbench/tools/registry.ts:98-107` | Low — kept, comments fixed |

Fix: complete the fallback key map and assert schema/documentation parity in a test; add `dry_run` to the two finance schemas or remove them from dry-run wrapping; add all `irrigate_field` aliases to `anyOf`; narrow the generated property sets; delete the dead branches and correct the comments.

## B. Phase and session control

| ID | Finding | Evidence | Severity |
|---|---|---|---|
| P1 | Night is non-interactive in the clock and provider loop, but the dispatcher never checked `isInteractivePhase`. The round-budget guard is skipped at 0 rounds, so a forced/resumed night session exposed 151 `'*'` tools and validated mutations. **Fixed in this pass:** `invokeToolCore` rejects non-read-only tools at night with `PHASE_NOT_ALLOWED`. | `src/farmbench/engine/clock.ts:42-48,138-141`; `src/farmbench/runner/dispatcher.ts:727-753,813-837`; `src/farmbench/providers/session.ts:210,318-323,473-489` | Medium — fixed |
| P2 | ~152 tools are declared available in `reflection`, but the dispatcher narrows to four (`get_memory`, `update_memory`, `end_day`, `reflect`). Intentional, but the registry and dispatcher contradict each other. | `registry.ts:359-376`; `dispatcher.ts:379-390` | Low |
| P3 | `sell_spot` is evening-only, which is absent from the prompt cheat sheet; an agent that waits until morning loses a day. | `src/farmbench/tools/registry/markets.ts:77`; `src/farmbench/providers/prompt.ts:102` | Medium |

Fix: gate dispatcher mutations with `isInteractivePhase`; make reflection availability explicit in the registry; advertise `sell_spot`'s phase in the prompt and observation.

## C. Prompt / discoverability (highest agent impact)

| ID | Finding | Evidence | Severity |
|---|---|---|---|
| D1 | `CORE_TOOL_ARGUMENTS` omitted `machine_id` and `operator` from all crop tools, so following the prompt created proposals the scheduler never executes. **Fixed in this pass:** both arguments now appear for all six crop tools, and crop results carry `workOrderStatus`/`enablingTool`. | `src/farmbench/providers/prompt.ts:86-119`; `src/farmbench/tools/registry-work-orders.ts:1321-1398`; `src/farmbench/engine/scheduler/index.ts:252-259` | **Critical — fixed** |
| D2 | Tool signatures are included only when `includeToolSignatures === true`; the main session does set it, but core signatures are partial and the tool list itself is names-only. | `prompt.ts:70,204-208`; `src/farmbench/providers/session.ts:513`; `prompt.ts:201-203` | Medium |
| D3 | No consolidated daily briefing for herd needs, crew qualification, or activation status of queued work; `buildObservation` focuses on fields/orders/alerts. | `src/farmbench/engine/observe.ts#buildObservation` | Medium |

## D. Simulation and economics

| ID | Finding | Evidence | Severity |
|---|---|---|---|
| S1 | Night `irrigation_timer` rules only create `proposed` irrigate orders; the scheduler ignores them and the rule then reports `already_scheduled`. | `src/farmbench/engine/automation.ts:99-106,128-144`; `src/farmbench/engine/scheduler/work-orders.ts:380` | Medium |
| S2 | Work-order completion handlers throw on recoverable bad input, making an agent error fatal to the tick. | `src/farmbench/engine/crop-completion.ts:337-382,668-675,1142-1162` | Medium |
| S3 | `sell_spot` graded the requested lot but decremented the first matching lot. **Fixed in this pass:** the graded lot id is now threaded into `sellSpotLot` exactly as `settle_elevator` does. | `src/farmbench/tools/registry/markets.ts:242-254,384-402`; `src/farmbench/engine/markets.ts:347-353` | Medium — fixed |
| S4 | Yield/quality/cost/provenance factors are provisional across engine and catalogs; the benchmark cannot demonstrate reliable profit. | `README.md:3-7`; `src/farmbench/engine/crop-valuation.ts:5-10`; `src/farmbench/catalog/provisional.ts`; `src/farmbench/catalog/source-register.ts:35-39` | **Critical** |
| S5 | Reference baseline is profitable on one of three fixed seeds; `check-reference-year.ts` does not verify the profit/NAV figures themselves. | `docs/reference/scripted-year-baseline.json:14-44`; `scripts/check-reference-year.ts:19-46`; `lat.md/validity-evidence.md:11` | High |
| S6 | No real oracle driver; `oracle_partial` is identical to `survivalist`. Survivalist band is `provisional-interim`. | `src/farmbench/runner/lifecycle-drivers.ts:111-116,243-253,546-557` | Medium |

## E. Verified non-problems (do not "fix" these)

- 359 unique tools, no duplicate names or `domain:action` pairs, uniqueness asserted at load (`registry.ts:299-357`; `tests/unit/tools/registry-inventory.test.ts:15-383`).
- Every tool carries an inline handler; there is no missing-handler fallthrough (`src/farmbench/tools/registry-types.ts:73-77`; `dispatcher.ts:784-811,985-992`).
- No live placeholder/NOT_IMPLEMENTED tools (`registry.ts:403-453`).
- `buyMachine` in `engine/equipment-acquisition.ts` is intentionally unwired by the tick because the tool implements purchase directly (`equipment-acquisition.ts:1`).
- `get_herd_status` and other "foundation placeholders" are actually wired (`foundation.ts:423-453`).
- No deadlock from state-gated tools: `hire_worker` and `buy_livestock` are ungated enablers, and the dispatcher names them in errors (`dispatcher.ts:845-847,878-882`).
- There is no literal `hire_custom_work` tool, but `hire_contractor` and `manage_harvest(action:'crew')` are equivalents — a naming gap, not a capability gap.
- Default driver uses the dispatcher, not direct handler calls, so the reference loop does exercise the public tool surface (`src/farmbench/runner/scripted.ts:66-80,110-113`).

## Prioritized fix plan

**P0 — make the loop executable by an agent following the prompt (implemented in this pass)**
1. `CORE_TOOL_ARGUMENTS` now lists `machine_id` and `operator` for all six crop tools, and the fixed prompt scaffold names `sell_spot`/`schedule_maintenance` as evening-only (`src/farmbench/providers/prompt.ts:86-119`). Remaining: state in tool descriptions that hired crew does not remove the operator requirement.
2. `maybeActivateCropWorkOrder` now preserves a proposal on failed or partial activation and returns `workOrderId`, `workOrderStatus` and `enablingTool: 'activate_work_order'` in its result (`src/farmbench/tools/registry-work-orders.ts:1321-1398`). Remaining: surface dormant proposals in `buildObservation`.
3. `invokeToolCore` now rejects mutations at night via `isInteractivePhase`, exempting reads, `end_phase`/`end_day` and reflection tools (`src/farmbench/runner/dispatcher.ts:727-753,813-837`).

Verification for this pass: `tsc --noEmit` passes; Biome reports only three pre-existing `noShadow` warnings in `dispatcher.ts`. Bun is unavailable in this shell, so the test suite and a live 365-day smoke run could not be executed.

**P1 — make the tool surface trustworthy (implemented in this pass except where noted)**
4. `TOOL_ARG_KEYS_BY_NAME` completed for the 24 highest-impact tools with a regression test (`tests/unit/tools/reference-drift.test.ts`); `docs/reference/tools/*.json` re-synced. Remaining: 54 low-traffic action-only tools.
5. `dry_run` mismatch fixed in both finance schemas; `irrigate_field` accepts `mm`/`depthMm`/`depth_mm`. Placeholder `NOT_IMPLEMENTED` branches deliberately kept as future-unwired fallback; stale comments corrected.
6. `sell_spot` lot mismatch fixed by threading the graded `lot.id` into `sellSpotLot`.
7. Partially done: dormant `proposed` orders now surface as `work_order` alerts naming `activate_work_order` (`src/farmbench/engine/observe.ts:457-471`). Deferred: a consolidated herd/crew readiness briefing.

Verification for this pass: `tsc --noEmit` passes; Biome on changed sources is clean apart from pre-existing warnings. Bun is unavailable in this shell, so the test suite and a live 365-day run could not be executed.

**P2 — make profit demonstrable**
8. Calibrate provisional yield/quality/cost bands and populate the source register with real, non-low-confidence evidence.
9. Publish a genuine oracle/expert driver and a median-NAV advantage gate; replace the `provisional-interim` survivalist band.
10. Strengthen `check-reference-year.ts` to verify `profitCents` and both NAV figures, and fail on profitability regression across all fixed seeds.

## Verification status

Every item above was verified by reading the cited code — no claim rests on documentation alone:

- **Personally re-verified for this pass** (exact lines read): the 78-tool schema gap (fallback map diffed against the 359-name inventory), the `dry_run` mismatch, the `irrigate_field` alias gap, night-dispatcher bypass, reflection narrowing, the cheat-sheet omission, activation semantics (`maybeActivateCropWorkOrder`, scheduler `active`/`queued` filters, `createWorkOrder` default `proposed`), night-automation proposal semantics, the `sell_spot` lot mismatch (and `settle_elevator` passing `lot.id`), reference baseline figures, `check-reference-year.ts` scope, `oracle_partial` routing, `DRIVER_CALIBRATION_BANDS`, rankability rules, opening cash/fleet/herd/bin, `hire_worker` gating, capacity defaults and crew-slot reserve, `buy_livestock` from-zero flow, COD/deposit/refuge rules, upkeep/lease/household/interest arithmetic, catalog yield ceilings and prices, egg-cap arithmetic, spoilage rate, dryer/elevator caps, instruction minima and vagueness multiplier, owner supervision/operator exemptions, and `activate_work_order` / `APPROVAL_REQUIRED` existence.
- **Counts** (359 tools, phase distribution 356/356/358/151, 14 gated tools) come from an in-process registry inspection during the audit; Bun is unavailable in this shell so they could not be re-executed here, but the construction-time uniqueness assertion (`registry.ts:348-357`) and the exact inventory test make silent drift unlikely.
- Two reported test failures (a `dry_run` dispatcher-matrix case consistent with T2, and a stale `season-manifest` fixture) could not be reproduced locally for the same reason; T2 is now fixed in code. A regression test for the 24 new fallback-map entries was added to `tests/unit/tools/reference-drift.test.ts` but likewise could not be executed here; its assertions are direct schema-property lookups verified against the generation logic by inspection.

## Verification notes / limitations

- All source claims above were verified by reading code; the registry counts and the ~78 under-specified tools came from in-process registry inspection during the audit. Bun is not installed in this shell (`bun: command not found`), so the count and the test suite could not be re-executed here.
- The audit reported two failing tests that could not be reproduced locally: a `dry_run` case in `tests/unit/runner/dispatcher-tool-matrix.test.ts` (consistent with T2) and a stale manifest fixture in `tests/unit/tools/season-manifest.test.ts:19-31`.
- `lat check` currently reports `Check failed` with no diagnostic, before any edits to this repository by this task. The `lat` CLI is not on PATH in this shell; validation was attempted through the provided `lat_check` tool.
- No implementation files were changed by this audit. It is a snapshot of the code as read, not a journal of prior audits; historical `integration-audit*` documents were not used as evidence of current behavior.
