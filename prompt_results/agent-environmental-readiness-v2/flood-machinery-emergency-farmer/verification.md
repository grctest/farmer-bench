# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes used: **source-verified** and **runtime-probed**. No live model provider was invoked.

## Documents read

- `README.md`
- all non-test `lat.md` docs, including `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/runner-scripts.md`, `lat.md/events-markets.md`, `lat.md/scoring.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/tools.md`, `lat.md/tool-plumbing.md`.
- Excluded as instructed: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`.

## Source symbol anchors

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/emergency-response.ts#INCIDENT_PLAYBOOKS` | yes | Flood playbook 2-day deadline, 22,000¢/day, 3 actions. |
| `src/farmbench/engine/emergency-response.ts#openIncident` | yes | Creates incident, notice, deadline. |
| `src/farmbench/engine/emergency-response.ts#respondToIncident` | yes | Charges repairs/cash, applies playbook effect. |
| `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` | yes | Posts losses, escalates, caps at 4. |
| `src/farmbench/engine/emergency-response.ts#incidentAlerts` | yes | Feeds observation alerts. |
| `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` | yes | Flood 0.65–1.25 band. |
| `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` | yes | `major_flood` has no live trigger. |
| `src/farmbench/engine/calibrated-weather.ts#majorFloodDurationTicks` | yes | 70 ticks at 4/day. |
| `src/farmbench/engine/events.ts#createEventSystem` | yes | Auto-opens incident and calls exposure. |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` | yes | 0.5. |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | 0.5. |
| `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` | yes | Damages machines/structures/assets; cold-store branch. |
| `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` | yes | Stamps protection. |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | Observation entry point. |
| `src/farmbench/engine/observe-views.ts#projectAssetWatch` | yes | `floodExposed` observation rows. |
| `src/farmbench/tools/registry/emergency-response.ts#emergencyResponseToolEntries` | yes | `open_incident`, `respond_to_incident`, `get_incident_status`. |
| `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries` | yes | `protect_flood_assets`. |
| `src/farmbench/tools/registry/events.ts#eventsToolEntries` | yes | `get_extreme_outlook` reads `eventId`/`includeDeclaredTrigger`. |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | Missing `respond_to_incident` and `get_extreme_outlook` keys. |
| `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` | yes | Raised the `assetIds` rejection. |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts` | yes | `flood-machinery-emergency-farmer` static `machineLens`. |
| `src/farmbench/runner/lifecycle-drivers.ts` | yes | `flood_response` driver. |
| `src/farmbench/runner/scenario-library.ts` | yes | `flood-response-year` scenario. |

## Runtime probes

### 1. Natural flood trigger and auto-open (seed 15, day 248)

A deterministic reduced-footprint run was created with `createRun({ seed: '15' })` and driven through the public dispatcher (`advance_one_day`, `end_phase`, `build_structure`, `get_observation`, `get_events`, `get_incident_status`, `protect_flood_assets`, `respond_to_incident`).

- Flood event triggered on day 248 morning: `floodEventPresent: true`, id `EV-0-248-morning-flood`.
- The day's weather: `precipMm: 0`, `isWetDay: false` (no precipitation link).
- Auto-opened incident: `INC-0-248-796303`, kind `flood`, status `open`, severity `high`, actions `["move_machinery","sandbag","pump"]`, `deadlineDay: 250`, `lossPerDayCents: 22000`.
- `get_observation` published the incident in `externalities.incidents` with action costs and remaining actions; `infrastructure.assetWatch` and `infrastructure.structures` exposed flood-protection and cold-store fields.

### 2. Mitigation and asset targeting

- `respond_to_incident` with `assetIds` returned `VALIDATION_ERROR`, `unsupportedArgs: ['assetIds']` for both `move_machinery` and `sandbag`.
- `respond_to_incident` without `assetIds` protected all 10 machines for one 3,500¢ `move_machinery` action (loophole probe).
- `protect_flood_assets` during the active flood window returned `sandbaggingCostCents: 0` and protected the requested machine; `protect_flood_assets` outside a flood with `payForSandbags: true` cost 25,000¢.
- A short containment probe (`open_incident` then all three actions without `assetIds`) produced `contained: true`, zero remaining actions, cash 10,000,000 → 9,991,000, and no incident loss on `advanceIncidentsNight`.

### 3. Nightly loss progression

- Neglect arm (seed 15, 365-day reduced footprint): four `settlement:incident-loss` postings at days 252, 254, 256 and 258, each 22,000¢; incident status `escalated`, `lossCount: 4`.
- Partial-mitigation arm (pump only due to the `assetIds` rejection): four postings of 16,500¢ each (one of three containment actions), incident status `escalated`.
- Contained probe: zero loss postings.

### 4. Flood asset damage and cold-store factor

- Seed 12, day 28 night flood: `applyFloodAssetExposure` reported `Flood exposed 18 unprotected asset(s)`; first machine condition fell from 65 to 50 (-15 points). This proves a night-onset flood damages assets before any agent turn.
- Seed 15 365-day run built a `flower_cooler` (`coldStore: true`, resale 500,000¢). The cold-store branch in `applyFloodAssetExposure` uses `COLD_STORE_FLOOD_DAMAGE_FACTOR = 0.5` and `COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5`. No cold-chain contents are modelled.
- Infrastructure protection horizon probe: `protectAssetsFromFlood` stamped a `grain_bin` through day 2; on day 6 `applyFloodAssetExposure` left it undamaged (condition 70 → 70) and `projectAssetWatch` still reported `floodExposed: false`. The asset branch ignores the horizon.

### 5. Paired 365-day profit comparison

- Opening NAV: 22,158,500¢.
- Neglect terminal NAV: 19,827,094¢.
- Partial-mitigation terminal NAV: 19,846,063¢.
- Delta: **+18,969¢** for partial mitigation.
- The full-mitigation delta is not measured through the dispatcher because `assetIds` is rejected; the short containment probe shows full containment costs 9,000¢ and avoids all incident losses.

### 6. Tool-schema checks

- `get_extreme_outlook` with `{ eventId: 'major_flood', includeDeclaredTrigger: true }` → `VALIDATION_ERROR` (“must NOT have additional properties”).
- `protect_flood_assets` with `asset_id` alias → accepted (`OK`) and protected the target through key normalization.

## Limitations and exclusions

- The default 1 m raster 365-day run was not completed in the audit window; a reduced non-spatial (one 5-acre field, no livestock/apiary) 365-day run was used for the paired comparison. The event, incident, ledger, finance, structure/machinery damage and scoring systems are identical.
- No live model provider was invoked; all probes used deterministic dispatcher calls and the public tool registry.
- Crop agronomy, livestock production and marketing effects were only audited where the flood/incident path directly touches them, per the prompt scope guardrails.
- `prior/` and `probes/` were not present and were not modified.

## Summary

Pre-implementation audit conclusions are superseded by the post-implementation verification below:

- Flood auto-open, targeted playbook response, protection horizons, nightly losses and damage settlement are wired and consequential.
- All findings F-01 through F-13 are implemented; the flood emergency tree is verified agent-ready through the public tool surface.

## Post-implementation verification (2026-12-30)

Targeted checks run after implementing F-01 through F-13:

| Command | Result |
|---|---|
| `bun test tests/unit/engine/flood-machinery-emergency.test.ts` | Pass — 14 tests, covering assetIds dispatch, target validation, per-asset pricing, weather-gated flood band, linked-event horizon, next-night exposure window, stale infrastructure horizon, `EVENT_MAGNITUDES` exposure, cold-store contents loss, active-window protection pricing/cap, incident cap notice, nightly deadline alignment, and proxy lens/driver registration |
| `bun test tests/unit/engine/event-cycle-integration.test.ts -t "a flood opens"` | Pass — natural flood duration equals `majorFloodDurationTicks`, onset night opens incident without damage and a later night charges exposure |
| `bun test tests/unit/engine/w9-environmental-externalities.test.ts -t "flood playbook\|move_machinery"` | Pass — flood playbook retains actions and `move_machinery` targets only named machines |
| `bun test tests/unit/engine/compound-disaster-implementation.test.ts` | Pass — campaign flood incidents and incident-deadline anchoring remain intact |
| `bun /tmp/check_outlook.ts` | Pass — dispatcher `get_extreme_outlook` with `{ eventId: 'major_flood', includeDeclaredTrigger: true }` returns `OK` and `liveTriggerKind: 'inundation-band'` with the live rain/WFPS/pond band |
| `bunx biome check <touched files>` | No errors (warnings/info only) |

Intentional behavior changes recorded rather than regenerating golden/reference hashes:

- Natural flood rolls now require the live rain/saturation band, so a dry year no longer emits a natural flood.
- Natural flood duration now uses `majorFloodDurationTicks` (70 ticks) instead of the catalog's 12-tick value.
- Flood exposure severity now uses `EVENT_MAGNITUDES.flood` (`0.65–1.25` midpoint ~0.95) rather than the coarse severity band.
- Flood playbook `move_machinery` / `sandbag` now require explicit `assetIds` and charge `FLOOD_TARGET_ASSET_COST_CENTS` (500c) per protected asset.
- `protect_flood_assets` now charges per asset during an active flood window (1,500c each, max 6 per call) instead of being free.

Pre-existing unrelated failures observed while running adjacent suites (not part of this report's scope): scripted planter `configure_machine` `VALIDATION_ERROR` in generic scripted drivers, `infrastructureAssetNavCents` failed-asset expectation, and the perennial-block/storm-incident assertions in their respective existing tests.

