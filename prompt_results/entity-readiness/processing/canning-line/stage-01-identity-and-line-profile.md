# Stage 1 — Identity and line profile

Verdict: **Pass**. All statements in this document are **source-verified** (no runtime probe).

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | Single registry entry `get_value_added_status`, phase `*`, read-only | source-verified | `src/farmbench/tools/registry/value-added-processing.ts#valueAddedToolEntries` order 146.2 (`:178-184`); assembled once at `src/farmbench/tools/registry.ts:163`; duplicate names throw at `:908-917` |
| Reachable | `get_value_added_status` in every phase; `build_processing_line` in M/A/E; both admitted (no placeholder/`agentSafe:false`) | source-verified | `registry.ts#providerVisibleTools :968-970`, `#isAgentAdmitted :962-964`, `#availableToolsForState :1054-1088` |
| Executed | Profile read from state on every status call | source-verified | `registry/value-added-processing.ts:187-303` |
| Effective | `canning`: 3,200,000¢ capital, 240 kg/day, 14 min/kg, 310¢/kg energy, 0.9 yield, 365-day shelf life, `preserved` grade, `produce` input aliases, 1,200¢/kg price | source-verified | `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.canning :83-105` |
| Observable | `profiles: PROCESSING_LINES` published with owned lines and capacity used | source-verified | `registry/value-added-processing.ts:239-241`; `engine/observe-alerts.ts#valueAddedObservation :2304-2341` |
| Settled/durable | Line id and kind persisted in `extendedSystems.valueAdded.lines` and mirrored to a structure (see stage 2) | source-verified | `value-added-processing.ts#ValueAddedState :668-678`, `#buildProcessingLine :794-809` |
| Bounded | `MAX_PROCESSING_LINES = 6` bounds records (8 published profiles, so at most six owned) | source-verified | `value-added-processing.ts#MAX_PROCESSING_LINES :288`; `state/invariants-extra.ts#assertValueAddedState :961-968` |
| Repeatable | Line state has no year reset; persists across ticks and year boundary | source-verified | no writer resets `valueAdded` outside `value-added-processing.ts` (grep of `src/farmbench/engine` found none) |

## Complete trace

- **Public tool/action and exact schema.** `get_value_added_status` (field_work, phase `*`, `readOnly: true`, no arguments beyond the generated identity/filter set). Provider schema from `registry.ts#exportToolSchemas :1157-1203` over `input-schema-fallbacks.ts#fallbackArgKeysFor :1401-1420`.
- **Registration / availability predicate.** One entry in `valueAddedToolEntries` at order 146.2; `TOOL_REGISTRY` spread once (`registry.ts:163`); `TOOL_BY_NAME` frozen index throws on duplicate (`:908-917`); phase index includes `*` in all five windows (`:983-999`); state filter keeps admitted tools (`:1054-1088`).
- **Handler.** `registry/value-added-processing.ts:187-303` maps owned lines to `{label, capacityKgPerDay, usedTodayKg, resaleValueCents, resaleSettlement}` from `PROCESSING_LINES` and state, maps batches to age/shelf-life remaining/spoilage share, and publishes `profiles: PROCESSING_LINES` plus `finishedLots` priced through `finishedGoodPriceCentsPerKg`.
- **Engine mutation.** None (read-only). Profile constants are the authority for capacity, capital, yield, shelf life and price.
- **Scheduler/Night caller.** Not applicable in this stage; the Night caller is traced in stage 4.
- **Persisted state and invariants.** `extendedSystems.valueAdded` is optional and canonically omitted (`ValueAddedState :668-685`); `assertValueAddedState` is invoked from `state/invariants.ts#assertStateInvariants :158`.
- **Observation/alert.** `engine/observe-alerts.ts#valueAddedObservation :2304-2341` publishes each line's `capacityKgPerDay`, `usedTodayKg`, `remainingKg`, `yieldRatio`, `shelfLifeDays`, `salePriceCentsPerKg`, `capitalCents` and input aliases; `valueAddedAlerts` handles pending expiry (stage 7).
- **Ledger/NAV settlement.** Capital posting and NAV structure are traced in stage 2; inventory lots are summed once by `engine/scoring.ts#computeNav :771-803`.

## Notes / limits

- The profile is a const table, not a catalog row; `salePriceCentsPerKg` is explicitly a provisional register (`value-added-processing.ts:49-55`). It is still the single engine authority (stage 5).
- `CANONICAL_OPENING_ID = standard` and the four openings are described in `lat.md/state-model.md#Opening scenarios`; no opening pre-installs a canning line, so build reachability starts from cash only (stage 2).
- No runtime probe: a 365-day dispatcher run was not executed.
