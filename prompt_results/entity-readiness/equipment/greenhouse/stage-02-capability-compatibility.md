# Stage 2 — Capability and compatibility

**Stage verdict: Partially functional.** The seam supports mode/setpoint control, scouting and beneficial releases, and protected structures provide physical shelter. But `setGreenhouseClimate` has no crop/structure compatibility gate beyond the seam's existence, `releaseGreenhouseBeneficials` has no active-crop or species relevance check and silently coerces an invalid id (GH-03), and there is no failed-controller state to remove an unsupported control (GH-02). `buildObservation` does distinguish a seam-bearing field from a structure asset (it emits a `greenhouse` sub-view), but under-reports the seam (GH-06).

Evidence class: **source-verified** unless noted.

## Evidence matrix

| Claim / mechanism | Exact symbol | Evidence | Gate |
|---|---|---|---|
| Climate control = vent/heat/closed + setpoint + humidity | `engine/greenhouse-climate.ts#setGreenhouseClimate` (`:93-125`) | source-verified | Exposed, Executed |
| Setpoint bounds: mode enum, 2–40 °C, 30–95 % RH | `greenhouse-climate.ts:102-114`; invariant bounds `invariants-extra.ts:861-874` | source-verified | Reachable |
| Scouting supported on a seam | `greenhouse-climate.ts#scoutGreenhouse` (`:277`) | source-verified | Executed |
| Beneficial release supported on a seam | `greenhouse-climate.ts#releaseGreenhouseBeneficials` (`:321`) | source-verified | Executed |
| Invalid beneficial id silently defaults to lady_beetle | `tools/registry/greenhouse.ts:96-99` | source-verified | Reachable (GH-03) |
| No active-crop / species-to-crop gate | `greenhouse.ts:94-117`; `engine/beneficials.ts#cropRelevantPestIds` (`:166`) unused by this tool | source-verified | Effective (GH-03) |
| Climate cannot exist on a structure-less field via the tool | `greenhouse-climate.ts:69-71` | source-verified | Reachable |
| Caller cannot forge climate state | no `state`/`climate` argument read in handler; setpoints written only by `setGreenhouseClimate` | source-verified | Reachable |
| Observation distinguishes seam vs structure | `observe-views.ts:1412-1420` (field `greenhouse` view) vs `:2396-2405` (`protectedStructures` view) | source-verified | Observable |
| Observation under-reports setpoints/disease | `observe.ts:592-596`; gap GH-06 | source-verified | Observable |
| No failed-control state | `field-state.ts:47-57` has no fault field | source-verified | Executable (GH-02) |

## Full trace

- **Public tool/action + exact schema:** `manage_greenhouse` action `climate` with `fieldId|field_id`, `mode ∈ {vent,heat,closed}`, `setpointC` (default 18), `targetHumidityPct` (default 70) (`greenhouse.ts:56-78`); action `scout` with `fieldId` (`:79-93`); action `beneficials` with `fieldId`, `beneficialId|beneficial` (`:94-117`). Provider schema admits `mode`, `setpointC`, `targetHumidityPct`, `beneficialId`, `beneficial`, `beneficial_id`, `fieldId`, `field_id`, `action` (`input-schema-fallbacks.json`).
- **Registration / availability predicate:** single `manage_greenhouse` entry (`registry.ts:118`, `:432-441`), phase `M/A/E` (`registry-types.ts:118`), no `available`/`prerequisite`; `invokeTool` validation at `dispatcher.ts:1156,1169`.
- **Handler:** `greenhouse.ts:56-117`. `climate` calls `setGreenhouseClimate` with defaulted `numberArg` values; `beneficials` calls `releaseBeneficials` (paid, crop_protection ledger) then `releaseGreenhouseBeneficials` (climate count); `scout` calls `scoutGreenhouse`.
- **Engine mutation:** `setGreenhouseClimate` patches mode/setpointC/targetHumidityPct via `withClimate` (`greenhouse-climate.ts:115-124`); `scoutGreenhouse` writes `stickyCount` + scout stamps (`:301-317`); `releaseGreenhouseBeneficials` increments `beneficialReleases` (`:327-334`); the paid release path writes `field.beneficials` (`beneficials.ts:103-117`).
- **Scheduler/Night caller:** compatibility state is consumed at night by `advanceGreenhouseNight` (`labor-system.ts:602`) and in settlement by `agronomy.ts:995-997`; no compatibility re-check at night (a climate-less field has no seam to advance).
- **Persisted state + invariants:** `field-state.ts:47-57`; `assertGreenhouseState` enforces bounded values only (`invariants-extra.ts:849-876`). Beneficial release records bounded by `MAX_BENEFICIAL_RELEASES_PER_FIELD` (`beneficials.ts:55,86`), climate count bounded only ≥0 (`:871`).
- **Observation/alert:** seam sub-view `observe-views.ts:1412-1420`; structure view `:2396-2405`; `manage_greenhouse status` includes mode, setpoints, humidity, diseaseFactor, stickyCount, beneficialReleases (`greenhouse.ts:118-155`).
- **Ledger/NAV settlement:** setpoints themselves post nothing (`greenhouse-climate.ts:123` cost 0); beneficial release posts `crop_protection/cash` once (`beneficials.ts:103-115`); scouting posts `utilities/cash` once via `chargeGreenhouseEnergy` (`greenhouse-climate.ts:301-306`). Neither affects NAV directly; disease suppression reaches crop quality (`agronomy.ts:995`).

## Seven gates

Exposed **pass** (all handler actions admitted; `verb` alias missing GH-11). Reachable **partial** (invalid id coerced, no crop gate GH-03). Executed **pass**. Effective **partial** (scouting advisory GH-04; no crop relevance GH-03). Observable **partial** (seam distinguished but under-reported GH-06). Settled **pass** (single postings). Repeatable **partial** (no fault/recovery GH-02).

Top findings: **GH-03 (High)**, **GH-02 (High)**, **GH-06 (Medium)**, **GH-11 (Low)**.
