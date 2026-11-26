# Stage 3 — Best and worst field conditions

Scope: dry/firm field, dried windrow, rain forecast, wet/muddy field, forced work. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Dispatcher probes **not authorized**; runtime not re-probed.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: trafficability pause and weather wear multipliers are live; the agent sees windrow moisture and forecast through `manage_forage status` and weather/forecast tools. The published cut-window helper has no caller and no combustion/wet-bale failure is modelled (stage 4).
- Economic result: forced work costs extra wear/fuel via price hooks; entity profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Untrafficable field refuses/pauses a bale order | source-verified | `runScheduler` field gate `src/farmbench/engine/scheduler/index.ts:549-566`; override via `trafficOverride` `:361-365` | pass |
| `weatherWearMultiplier`: mud ×2.5, frozen ×1.6, forced ×1.5 | source-verified | `MUD_WEAR_MULTIPLIER` `machinery.ts:79`, `FROZEN_WEAR_MULTIPLIER` `:81`, `FORCED_WORK_WEAR_MULTIPLIER` `:89`, function `:95-118` | pass |
| Forced work priced (fuel uplift 0.15 mud / 0.05 frozen / 0.1 forced) | source-verified | `terrainFuelUplift` `machinery.ts:120-140`; scheduler uses `forcedWorkWeatherContext` `scheduler/index.ts:1563-1576` | pass |
| `GROUNDED_CONDITION` / `machineGrounded` refuse grounded baler | source-verified | `machinery.ts:332,401-403`; activation `tools/registry-work-order-activation.ts:118-128` | pass |
| Agent sees windrow moisture + forecast before committing | source-verified | `manage_forage status` `tools/registry-work-order-forage.ts:103-163` emits `moisturePct`, `cureAdvice`; `buildObservation` forecast subjects `observe.ts:387-394` | pass |
| 1.5 m pass is a real window decision (capacity from catalog width) | committed-artifact intent vs source | prompt §3.3/§3.5 vs `implementWidthM` default 6 in `tools/registry-work-orders.ts:316-326` | **fail** (BALER-004) |
| Published cut-window advice has a live consumer | committed-artifact intent vs source | `forageCutWindow` `engine/forage.ts:582-595` — grep finds no caller | **fail** (BALER-011) |

## Full trace

- **Public tool/action + exact schema** — `manage_forage action=status` / `schedule` `tools/registry-work-order-forage.ts:33-167`; fallback keys `['action','operation','cropId','storageId','fieldId']` (`tools/input-schema-fallbacks.json`). `start_work_order` with `trafficOverride`/`implementWidthM`/`speedKmh` keys present in `activate_work_order` schema family [source-verified].
- **Registration / availability predicate** — `manage_forage` order 24.85, domain `field_work`, phase `M/A/E` (`tools/registry-work-order-forage.ts:29-36`); no prerequisite predicate requiring an active windrow [source-verified].
- **Handler** — `createOperationWorkOrder` bale-straw residue floor `MIN_BALE_RESIDUE_KG_HA` (`tools/registry-work-orders.ts:282-297`); forage schedule requires `isForageCropId`/`isForageStorageId` (`registry-work-order-forage.ts:48-66`) [source-verified].
- **Engine mutation** — `beginForageCut` starts windrow at 55–88% moisture from seeded humidity (`engine/forage.ts:261-275`); `advanceCuring` dries by temperature/humidity and adds 9 points on rain (`forage.ts:305-333`); `baleForage` requires `status === 'ready'` (moisture <= target 18) unless salvage (`forage.ts:461-484`) [source-verified].
- **Scheduler / Night caller** — `advanceForageNight` runs from the shared Night pass `engine/labor-system.ts:597`; scheduler pauses bale orders on untrafficable ground (`scheduler/index.ts:549-566`); Night machinery pass computes weather context and wear `engine/machinery-system.ts:160-260` [source-verified].
- **Persisted state + invariants** — `ForageFieldRecord.moisturePct/qualityPct/rainHits/status` on `extendedSystems.forage` (`forage.ts:123-176`); bounded caps 24 fields/lots/tests (`forage.ts:115-117`); validator `state/invariants-extra.ts:744-748,1051-1079` [source-verified].
- **Observation / alert** — `manage_forage status` cure advice and `forageAlerts` (`forage.ts:768-815`) surface ready windrows and rain hits; weather forecast subjects in `buildObservation` (`observe.ts:387-394`) [source-verified].
- **Ledger / NAV settlement** — forced work fuel/wear posted by `postWorkOrderCosts` (`scheduler/index.ts:1212-1247`); no rain-damage cash charge at night, only quality/moisture state (`forage.ts:319-324`) [source-verified].
- **Exact source symbols** — `weatherWearMultiplier`, `terrainFuelUplift`, `machineGrounded`, `GROUNDED_CONDITION` (`machinery.ts:95-118,120-140,401-403,332`); `runScheduler` trafficability gate (`scheduler/index.ts:549-566`); `forageCutWindow`, `advanceCuring` (`forage.ts:582-595,305-333`).
- **Evidence class** — [source-verified] code; [committed-artifact] prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | status/schedule tools registered once [source-verified] |
| Reachable | Pass | windrow state is state-derived; no hidden caller label for moisture |
| Executed | Partially | scheduler pauses wet-field work; cut-window advice has no caller |
| Effective | Partially | weather wear/fuel multipliers live; field capacity not tied to 1.5 m baler (BALER-004) |
| Observable + recoverable | Pass | moisture/rainHits/cureAdvice and forecast exposed [source-verified] |
| Settled + durable | Pass | windrow/lot state persists in extendedSystems.forage [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-004 (High), BALER-011 (Medium), BALER-003 (Critical, stage 4). See `findings-and-fixes.md`.
