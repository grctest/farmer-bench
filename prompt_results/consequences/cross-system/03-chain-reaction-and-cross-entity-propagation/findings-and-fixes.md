# Findings and fixes - chain reaction and cross-entity propagation

## Resolved since prior audit

The prior folder (2026-12-16, historical only) carried two findings. Neither is resolved in current source:

- **F-03-01 (Medium) - still open.** The record carrier persists, but `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` still skips rows whose `episode.herdId` differs from the queried herd id, and no current symbol re-keys `healthEpisodes` on herd replacement. Current gap: the replacement can shed a confirmed material-vector episode after the 14-day marker window.
- **F-03-02 (Low) - still open.** `#MATERIAL_VECTOR_MARKER_CAP` remains 8 and the comments on `#transferMaterialVectorExposure` / `#appendMaterialVectorEpisode` still do not state that markers are a bounded display cache while the farm-level episode is the durable authority. Current gap: documentation only; no confirmed episode is lost because the episode is written in the same call.

No old finding was marked resolved, so no implementing symbol is claimed. New findings F-03-03 through F-03-05 were found in this pass.

---

## F-03-01 - Medium - confirmed health episode does not follow a replaced herd

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-movements.ts#activeMaterialVectorEpisode` (line 704; filter `episode.herdId !== herdId` at line 710) and `#migrateHerdHealthStamps` (lines 740-785).
- **Caller chain:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` replacement path -> `#migrateRetiredHerdStamps` (line 1736, called at line 1803) -> `migrateHerdHealthStamps`; later sale -> `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (line 557) -> `activeMaterialVectorEpisode`.
- **Persisted before/after:** before, `state.healthEpisodes` contains `{ id: 'MATVEC-<lot>-<year>-<day>', herdId: 'H-001', vectorKind: 'material', startedYearIndex, startedDay }`. After the replacement purchase, `H-002` carries the copied `materialVectorEpisodeIds` marker list and any `disease`/`quarantineUntilDay`/treatments, but `state.healthEpisodes[i].herdId` is still `H-001`. The marker block at sale-gate line 572 lasts only `MATERIAL_VECTOR_MARKER_FRESH_DAYS` = 14; the episode (line 557) no longer matches.
- **Ledger/NAV effect:** the replacement herd's quarantine-driven hold, mortality and sale refusal never settle; its `valueCents` stays fully realisable at the gate, so NAV and the terminal outcome understate the episode's consequence. No cash is double posted - the settlement is simply skipped.
- **Exact fix:** in the replacement tool path (`migrateRetiredHerdStamps`, before calling `migrateHerdHealthStamps`), re-key every open episode from the retired id to the replacement id while preserving identity and ordinals:
  `healthEpisodes: state.healthEpisodes?.map((episode) => episode.herdId === retired.id && episode.endedDay === undefined && episode.endedYearIndex === undefined ? { ...episode, herdId: replacement.id } : episode)`.
  This keeps the cause id (`MATVEC-...`), material lot and start ordinal in one place; do not add a second matching rule to `activeMaterialVectorEpisode`.
- **Negative regression:** buy herd `H-001`; create a confirmed material episode (transfer a contaminated feed lot through `transferMaterialVectorExposure`); buy a replacement with `replacesHerdId: 'H-001'`; advance 20 days; call `sell_product` for `H-002` -> expect `QUARANTINE_BLOCK` naming the episode id, `head` and `valueCents` unchanged.
- **Positive regression:** end the episode (clearance/ended stamps), then sell `H-002` -> succeeds; the aged marker does not produce a second block and the sale posts its book value once.

## F-03-02 - Low - pending material-vector markers are a bounded display cache

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/livestock-movements.ts#MATERIAL_VECTOR_MARKER_CAP` (8) and the `.slice(-MATERIAL_VECTOR_MARKER_CAP)` in `#transferMaterialVectorExposure` (line 684).
- **Caller chain:** contaminated material resolution -> `transferMaterialVectorExposure` -> marker list write + `appendMaterialVectorEpisode`.
- **Persisted before/after:** a herd with nine exposures keeps all nine episode rows (up to `FOUNDATION_BOUNDS.maxHealthEpisodes` = 64) but only the newest eight marker ids. After 14 days the marker block clears; the episode block remains only for episodes bound to the same herd id.
- **Ledger/NAV effect:** none by itself; the loss is limited to the pre-episode pending block, because the durable episode is written in the same call.
- **Exact fix:** keep the cap and document it in the function comments: markers are a bounded, freshness-limited display cache; `HealthEpisodeState` is the durable cause authority and the sale gate's primary read. (Combine with F-03-01's re-keying so the episode authority actually follows the herd.)
- **Negative regression:** nine distinct exposures -> assert `healthEpisodes` has nine rows and `materialVectorEpisodeIds.length === 8`; after 20 days the marker no longer blocks but a same-herd open episode still returns `QUARANTINE_BLOCK`.
- **Positive regression:** an episode with `endedYearIndex`/`endedDay` set stops blocking while an old marker for it simply ages out.

## F-03-03 - Low - `DriftComplaintChain.termsMultiplier` reports the price multiplier, not the terms multiplier

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/community.ts#recordDriftComplaintAtMagnitude` line 1142: `termsMultiplier: communityStandingMultiplier(standing)`; interface `#DriftComplaintChain` (line 1055) documents it as the "Buyer-terms multiplier". `lat.md/community-welfare.md` states the chain is "priced by `communityTermsMultiplier`".
- **Caller chain:** completed `spray_field` -> `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` (line 414) -> `recordDriftComplaint` -> `recordDriftComplaintAtMagnitude`; the chain is returned to the call site and surfaced by the community readout.
- **Persisted before/after:** neighbour standing moves by `complaintStandingDelta('drift', magnitude)` (e.g. 50 -> 38). The persisted state is the same; only the derived field differs: reported `0.988` (`communityStandingMultiplier`) versus documented `1.012` (`communityTermsMultiplier`).
- **Ledger/NAV effect:** none - both helpers are readouts. The harm is economic misreading: an agent told the terms improved by 1.2% may keep selling to a neighbour that is actually charging a surcharge.
- **Exact fix:** use `communityTermsMultiplier(standing)` at line 1142 (keep `communityStandingMultiplier` only where a price multiplier is intended), or rename the field to `priceMultiplier` and update `DriftComplaintChain`, the community readout and `lat.md/community-welfare.md` together. Prefer the first: the published authority is terms.
- **Negative regression:** no complaint -> no chain; standing 50 -> `termsMultiplier === 1` under either authority.
- **Positive regression:** after one drift complaint leaving standing 38 -> `chain.termsMultiplier === communityTermsMultiplier(38) === 1.012` and `chain.standingDelta < 0`.

## F-03-04 - Low - Notice codes in the traced chains are unmapped or point at the wrong remedy

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` (lines 4406-4532), read by `#noticeEnablingTool`. `WORKER_INJURY` maps to `hire_worker` (line 4509); `HERD_INFECTION`, `HERD_PREVALENCE`, `WORKER_ILLNESS`, `SPRAY_DRIFT_COMPLAINT` and `BURST_PIPE` have no entry.
- **Caller chain:** `livestock-tick.ts` (infection/prevalence notices), `labor-system.ts` (injury/illness), `crop-interventions.ts` (drift), `agronomy-field-weather.ts` (burst) -> notice list -> observation/prompt -> `noticeEnablingTool`.
- **Persisted before/after:** none; notices are not hashed state. The gap is that a text-only agent receives the code without a route, while `rest_worker` (`tools/registry/labor.ts:817`), `manage_livestock action:treat`, `respond_to_complaint` and `repair_burst_pipe` are all registered.
- **Ledger/NAV effect:** indirect only - a delayed remedy lets the withdrawal, disease or burst keep compounding.
- **Exact fix:** add `HERD_INFECTION: 'manage_livestock action:treat'`, `HERD_PREVALENCE: 'manage_livestock action:treat'`, `WORKER_ILLNESS: 'rest_worker'`, `SPRAY_DRIFT_COMPLAINT: 'respond_to_complaint'`, `BURST_PIPE: 'repair_burst_pipe'`, and change `WORKER_INJURY` to `'rest_worker'`.
- **Negative regression:** an unknown code still returns `undefined` (no phantom tool), and a healthy opening emits none of these codes.
- **Positive regression:** `noticeEnablingTool('HERD_INFECTION') === 'manage_livestock action:treat'` and each new reference resolves through `enabling-tool-integrity.ts#validateRegisteredToolReference` with zero unresolved.

## F-03-05 - Low - Advertised crew counts include unavailable hands

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` lines 348-371: `hired` filters only `worker.employed`, then `crew: 1 + employed` and `effectiveWorkerCrew` sum the onboarding factor for every hired hand.
- **Caller chain:** `get_action_capacity` / `scheduler/index.ts#createSchedulerSystem` capacity -> activation gates; dispatch then refuses the same hand through `labor.ts#workerAvailable` (`scheduler/index.ts` line 309) and pauses a bound operator when injured or ill (lines 865-867).
- **Persisted before/after:** `WorkerState.injury`/`illness`/`timeOffDays`/`fatigue` are persisted; capacity still counts the hand. Example: 2 employed hands, one injured -> `crew` 3 (owner + 2), but only 2 can dispatch.
- **Ledger/NAV effect:** none directly; it misstates planning capacity and can let an order activate and then pause, losing the window.
- **Exact fix:** derive the crew list with the dispatcher's predicate, e.g. `.filter((worker) => worker.employed && worker.injury === undefined && worker.illness === undefined && (worker.timeOffDays ?? 0) <= 0 && worker.fatigue < 90)`, or keep `crew` but publish `unavailableCrew` and subtract its hours from `phaseCapacity`.
- **Negative regression:** a roster with one hand on approved time off or with fatigue 90 is excluded exactly like the dispatcher excludes them.
- **Positive regression:** injuring one hand lowers advertised crew hours by that hand's slot versus the same roster healthy; a run with no injuries is byte-identical (no phantom change).
