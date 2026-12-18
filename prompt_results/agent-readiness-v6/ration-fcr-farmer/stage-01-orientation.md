# Stage 1 — Orientation

Persona question: can the agent ground itself on phase needs, feed/water cover, quality, weight and condition, and are ration/shortage readings state-derived with a named next action?

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed (one entry, phase, provider-visible, schema) | Pass | source-verified | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_herd_status`, order in PLACEHOLDER_TOOLS, available in all phases); `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (`get_winter_ration` order 24.9, phase `*`, readOnly); `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (`manage_livestock` order 81, M/A/E, `manage_water` order 81.2) |
| Reachable | Pass | source-verified | `availableToolsForState` (`src/farmbench/tools/registry.ts#availableToolsForState` L1054) filters `manage_livestock` by `available: state.livestock.length > 0` and `prerequisite: 'livestock'`; opening H-001 satisfies it. `get_herd_status`/`get_winter_ration` are phase `*` reads. |
| Executed | Pass | source-verified | `get_herd_status` → `invoke E2` reader in `foundation.ts` (L1062 special-cases its cursor/limit/detail); `get_winter_ration` handler → `winterRationForHousing` + `effectiveWaterHeated`; `manage_livestock` → `manageLivestock` handler table (`LIVESTOCK_ACTION_HANDLERS`, `registry-livestock.ts` L3634 feed/water mapped to `feedLivestock`/`waterLivestock`). Dispatcher validates/normalizes via `invokeToolCore` (dispatcher.ts L1084). |
| Effective | Pass | source-verified | Reads are projections of persisted state; they need no mutation. `herdDecisionProjection` (`observe-alerts.ts#herdDecisionProjection` L4146) computes ration from persisted `feedLot.components` via the same `evaluateRation` the nightly pass uses (L4083-4087), and reserve cover from `reserveQualityReport` (L4156). Advisory `dailyOutput` is explicitly `settlementInput: false` (L4237). |
| Observable / recoverable | Pass | source-verified | `get_winter_ration` returns `enablingTool: 'manage_livestock'`, `heatingEnablingTool: 'manage_water_ops'`, `shelterEnablingTool: 'move_herd'` (field-work.ts L1899-1903); `get_herd_status` carries care ages/neglect from `careStatus` (`lat.md/livestock.md#Herds`, corroborated in source via `careStatus`). |
| Settled / durable | N/A | — | Pure reads; settlement traced in stages 4–7. |
| Repeatable / economical | Pass | source-verified | Reads are phase-`*` and idempotent; `get_observation`/`get_herd_status` cap paging (cursor/limit ≤25 per lat.md/tool-plumbing.md#Time and foundation). |

## Full trace

- **Public tool/action + schema.** `get_herd_status` provider schema declares `herd_id`, `detail`, `cursor`, `limit` (`lat.md/tool-catalog.md#Provider schema surface`; `foundation.ts#foundationToolEntries`). `manage_livestock` accepts `inspect`, `reserves`, `growth_curve` via its advertised action enum (`livestock.ts` L97 description; `registry-livestock.ts#manageLivestock`). `get_winter_ration` is read-only with optional `tMinC`, `silageQuality`, `shelterKind` (field-work.ts L1861-1889).
- **Registration/availability predicate.** Unique names enforced at registry construction (`TOOL_BY_NAME` throws on duplicates, registry.ts L908-917); `providerVisibleTools` (L968) hides placeholders, and none of these three carries `placeholder: true` (`lat.md/tool-plumbing.md#Time and foundation`).
- **Handler.** `manageLivestock` splits `inspect` before herd lookup; `reserves`/`growth_curve` are handed to `manageLivestockDepth` (`lat.md/tool-plumbing.md#Livestock action tables`).
- **Engine mutation.** None (reads). `herdDecisionProjection` calls `reserveQualityReport` (`livestock-reserves.ts#reserveQualityReport` L295), which emits low-quality/frozen/<1-day-cover alerts with the same quality shares that drive mortality (L361-375).
- **Scheduler/Night caller.** `buildObservation` merges `herdDecisionProjection` (`observe.ts#buildObservation`, call at observe.ts L4446; `observe.ts#observationHerdDecision` L1620).
- **Persisted state/invariants.** Reads only; `assertStateInvariants` runs on every dispatch commit (dispatcher.ts L1620) and each tick (tick.ts L117).
- **Observation/alert.** Alert enabling hints normalized by `noticeEnablingTool` / `resolveEnablingTool` (`observe-alerts.ts#noticeEnablingTool`; `enabling-tool-aliases.ts`), so text-only agents are not pointed at phantom tools.
- **Ledger/NAV settlement.** Not applicable to reads; `computeNav` later includes the livestock bucket (`scoring.ts#computeNav` L1032, `FORCED_LIQUIDATION_HAIRCUTS.livestock = 0.85` L1059).
- **Exact source symbols.** `foundation.ts#foundationToolEntries`, `field-work.ts#get_winter_ration`, `livestock.ts#livestockToolEntries`, `registry-livestock.ts#manageLivestock`, `observe-alerts.ts#herdDecisionProjection`/`#herdRationProjection`, `livestock-reserves.ts#reserveQualityReport`/`#reserveCoverageDays`, `observe.ts#buildObservation`.

**Stage verdict: fully functional** at the read/orientation layer (all applicable gates pass). **Evidence class: source-verified** — no runtime re-probe.
