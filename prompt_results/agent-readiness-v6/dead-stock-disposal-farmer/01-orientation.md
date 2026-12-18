# Stage 1 — Orientation: can the agent see deaths, deadlines and the next tool?

**Stage verdict: Partial.** A mortality manager can see movement counts, a compounding preview on `get_herd_status`, and a `disposal` row on `get_observation`, but no tool discloses an inspection preview, and the disposal row's `enablingTool` is a tool with no `dispose` action.

## Evidence matrix

| Claim | Label | Source |
|---|---|---|
| `get_herd_status` is a read-only foundation entry, order 130, phase `*`, and publishes `disposalCompoundingPreview` per herd | source-verified | `src/farmbench/tools/registry/foundation.ts:130-139,432,476` |
| `get_observation` is read-only order 0 phase `*`; `buildObservation` type declares a `sales.disposal` slice with `deadlineHours`, `daysSinceDeath`, `enablingTool` | source-verified | `src/farmbench/tools/registry/observe.ts#observeToolEntries`; `src/farmbench/engine/observe.ts:2321-2329` |
| The disposal slice is populated from death movements and a `dispose` care task, using `deadStockDeadlineHours(severity)` and `enablingTool: 'manage_livestock'` | source-verified | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices:1589-1620` |
| `manage_livestock` has no `dispose` action in its advertised action enum or handler table | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS:3597-3629` |
| `manage_predation action=status` returns predation herds, events, controls, disposal method, bedding/pest counters and alerts | source-verified | `src/farmbench/tools/registry/predation.ts:140-163` |
| `get_waste_status` discloses pickup due date and `nightSweep` with `enablingTool: collect_waste`, but no deadstock deadline and no inspection preview | source-verified | `src/farmbench/tools/registry/operations.ts:74-194` |

## Complete trace

- **Public tools and exact schemas.** `get_herd_status` (`foundationToolEntries`, order 130, phase `*`, read-only; provider keys `herd_id`, `detail`, `cursor`, `limit` per `lat.md/tool-catalog.md#Provider schema surface`). `get_observation` (`observeToolEntries`, order 0, phase `*`). `get_waste_status` (`operationsToolEntries`, order 40, phase `*`, key `collectionDay` validated 1..365; `day` rejected). `manage_predation` (`predationToolEntries`, order 95.4, domain `livestock`, phase `M/A/E`; provider schema includes `action`/`verb`, `herdId`/`herd_id`, `control_id`, `method`, `permit` — committed shard `docs/reference/tools/livestock-8.json` corroborates the generated surface).
- **Registration and availability.** `TOOL_REGISTRY` sorts all domain entries once (`registry.ts#TOOL_REGISTRY:844-905`). `availableToolsForState` (`registry.ts:1054-1078`) gates `husbandry_task` by `available: state.livestock.length > 0` and `prerequisite: 'livestock'`; the eight reads above are phase `*` and always admitted. `manage_predation` has neither an `available` gate nor a `LIVESTOCK_ONLY_TOOLS` entry, so it is advertised in `M/A/E` even with no herd and returns `NOT_FOUND` at runtime.
- **Handler.** `foundation.ts#get_herd_status` invokes `disposalCompoundingPreview(herd, clockOrdinal)` (`:432`) and nests it as `disposalCompoundingPreview` (`:476`). `observe-views.ts#buildSalesObservationSlices` builds the per-herd disposal row (`:1589-1620`). `predation.ts#invoke` case `status` (`:140-163`).
- **Engine mutation.** None — all four are reads; `buildObservation` is cached per state identity/option key (`lat.md/livestock.md#poultry lifecycle` notes shared `cachedObservation`).
- **Scheduler/Night caller.** None during orientation; the preview helper `disposalCompoundingPreview` is a pure read (it calls `staleDisposalClock`, which reads persisted movements/care/health only).
- **Persisted state and invariants.** Read inputs: `herd.movements` (`kind === 'death'`), `herd.care.recentTasks` (`task === 'dispose'`), `herd.healthPct`, `herd.disease`, `herd.predation`. Bounded by `assertLivestock`, `assertPredationState` (`invariants-livestock.ts:396-432`) and `assertWasteState` (`invariants-waste.ts`).
- **Observation/alert.** The `disposal` row is the only disposal deadline surface in `get_observation`; `get_herd_status` supplies the richer `disposalCompoundingPreview` (`code`, `deadlineDays`, `daysLate`, `wouldBeChargeCents`, `entericPressure`, `note`). `DISPOSAL_COMPOUND` notices are written only at Night by `advanceDisposalCompounding` (`:1753-1769`) and carry no `enablingTool`.
- **Ledger/NAV settlement.** None at this stage.
- **Exact symbols.** `observe-views.ts:1615` (`enablingTool: 'manage_livestock'`), `registry-livestock.ts:3597-3629`, `foundation.ts:432,476`, `observe.ts:2321-2329`, `predation.ts:140-163`, `operations.ts:74-194`.

## Residual finding

DS-02 (Medium): the observation row names `manage_livestock`, which has no dispose action; see `findings-and-fixes.md`. The compounding preview's fixed `deadlineDays` is treated in Stage 2.
