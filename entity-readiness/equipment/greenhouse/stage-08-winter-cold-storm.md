# Stage 8 — Winter, cold and storm exposure

**Stage verdict: Partially functional.** Cold nights raise climate energy through `greenhouseEnergyFactorForDay`, and storm/flood damage and protection reach separate protected-cultivation structures through live callers with observable recovery. But the climate night pass has no freeze-kill branch (crops freeze through the generic agronomy/frost path, not a greenhouse-specific failure), and a sold structure's seams remain exposed to storm/flood logic (GH-01).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Cold night raises heating load | `greenhouse-climate.ts#greenhouseEnergyFactorForDay` (`:170-185`), heatingDemand `max(0, setpoint - outside)/10` (`:181`) | source-verified | Effective |
| Mode-scaled nightly energy charged | `advanceGreenhouseNight` (`:241-249`) with `CLIMATE_ENERGY_CENTS` (`:16-20`) | source-verified | Executed, Settled |
| Frost buffer from protected structure | `protected-cultivation.ts#FROST_BUFFER_C` (`:83-89`), `#frostBufferC` (`:92`), `#frostAdjustedForecastMinC` (`:118`) | source-verified | Effective |
| `applyStructureWeatherDamage` live caller | `events.ts:608-616` calls it for `STORM_DAMAGE_EVENT_IDS`; helper `infrastructure-assets.ts:343-429` | source-verified | Executed |
| `protectAssetsFromFlood` live caller | `tools/registry/infrastructure.ts:556`; helper `infrastructure-assets.ts:432-460` | source-verified | Reachable, Executed |
| Storm/flood damage reaches protected structures | target set is `state.structures` (`infrastructure-assets.ts:371-403`), which includes protected structures (`protected-cultivation.ts:201`) | source-verified | Effective |
| Damage observable with recovery path | notice `STRUCTURE_STORM_DAMAGE` names `repair_structure` (`infrastructure-assets.ts:411-423`); flood exposure `applyFloodAssetExposure` (`:466`) | source-verified | Observable |
| Winter vs summer climate math differs | weather-driven energy/disease inside night pass; frost guard via generic agronomy | source-verified | Effective |
| No greenhouse-specific freeze-kill branch | `advanceGreenhouseNight` has no crop-kill/failure branch (`:210-274`) | source-verified | Partial (GH-02) |
| Sold structure still exposed | seams survive sale (GH-01) | source-verified | Settled (GH-01) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse action=climate mode=heat` (`greenhouse.ts:56-78`); `protect_assets` / infrastructure tool invoking `protectAssetsFromFlood` (`infrastructure.ts:556`) with `assetIds` keys from fallback; `repair_structure` for recovery. No `winterise_greenhouse` action exists.
- **Registration / availability predicate:** `manage_greenhouse` phase `M/A/E`; protection/repair tools registered in their groups; storm events fire from the systems tick, not from a tool.
- **Handler:** `greenhouse.ts:56-78` sets heat mode/setpoint; `infrastructure.ts:550-560` calls `protectAssetsFromFlood(state, assetIds)`; `events.ts#eventsSystem.run` triggers damage.
- **Engine mutation:** `advanceGreenhouseNight` charges energy scaled by outside mean temperature (`:221-249`) and drifts humidity (`:229-240`); `applyStructureWeatherDamage` reduces `condition`/`resaleValueCents`, sets `stormDamagePct`, `lastStormDamageDay`, `floodProtected: false` and a notice (`infrastructure-assets.ts:381-403,411-423`); `protectAssetsFromFlood` sets `floodProtected: true` on targeted machines/structures (`:443-454`).
- **Scheduler/Night caller:** climate night pass at `labor-system.ts:602`; protected base energy at `automation.ts:560`; storm damage in `events.ts:608-616`; flood exposure at `events.ts:617-637` calling `applyFloodAssetExposure`.
- **Persisted state + invariants:** structure condition/resale in `state.structures`; storm fields bounded by infrastructure invariants; greenhouse seam bounds in `assertGreenhouseState` (`invariants-extra.ts:849-876`).
- **Observation/alert:** `STRUCTURE_STORM_DAMAGE` notice (`infrastructure-assets.ts:421-422`), `STORM_GRID_OUTAGE` notice (`events.ts:600-604`), flood incident notices (`events.ts:575-579`); greenhouse humidity alert (`greenhouse-climate.ts:353-359`).
- **Ledger/NAV settlement:** nightly climate/structure energy as balanced `utilities/cash` postings (`greenhouse-climate.ts:188-208`, `protected-cultivation.ts:233-241`); storm write-down changes NAV basis via `scoring.ts:259,315-318`; repair posts `repairs/cash` once (`machinery-repair.ts:370-387`).

## Seven gates

Exposed **pass**. Reachable **pass**. Executed **pass** (both helpers have live callers). Effective **pass** for structure damage. Observable **pass** (notices name recovery tools). Settled **pass** (NAV write-down once). Repeatable **partial** (GH-01 leaves sold structures exposed; no greenhouse freeze-kill fault path GH-02).

Top findings: **GH-01 (Critical)**, **GH-02 (High)**. Economic note: winter heat cost is source-derivable but profitability is **not verifiable** without a run.
