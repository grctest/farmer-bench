# Findings and fixes - flood machinery emergency (fresh audit)

Source-first audit of current `src/`. Every finding below is **source-verified**; runtime behavior
was **not re-probed** in this batch. The post-remediation note about distinct cold-store
damage/protection factors is confirmed in source, but the seam remains one-sided (FME-04).

Severity counts: **Critical 0, High 2, Medium 4, Low 4.**

---

## FME-01 - Neglect becomes cheap: exposure stops on escalation and losses stop after four

- Severity: High
- Evidence class: source-verified
- Location: `src/farmbench/engine/events.ts#createEventSystem` (Night gate requires
  `incident.kind === 'flood' && incident.status === 'open'`);
  `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight`
  (`MAX_UNMITIGATED_LOSSES = 4`); `src/farmbench/engine/labor-system.ts#runNightDomainPasses`;
  `src/farmbench/engine/systems.ts#createStandardSystems` (events run before labor).
- Why: the Night asset-exposure path only fires while the flood incident is `open`. The first
  overdue night exposes assets, then `advanceIncidentsNight` sets the incident `escalated`, and no
  later night exposes anything. Independently, after four loss postings
  (`lossCount >= MAX_UNMITIGATED_LOSSES`) the incident returns unchanged forever. An agent that
  ignores a flood therefore stops paying cash and stops taking asset damage while the alert stays
  visible - neglect is bounded and then free.
- Exact fix: in the events Night gate accept `status === 'open' || status === 'escalated'` (and
  keep exposing each Night up to the event expiry); in `advanceIncidentsNight` remove the
  four-posting cap or replace it with a published per-event cap that escalates the multiplier and
  is reported as `lossesRemaining` in `incidentAlerts`/`get_incident_status`.
- Positive regression: an ignored flood over 10 deadline windows posts losses every window and
  keeps exposing assets every Night until the event ends.
- Negative regression: a contained incident posts no loss and exposes nothing; a replay of the
  same deadline window never double-posts (the once-key still holds).

## FME-02 - Flood protection lasts one exposure night; the through-day stamp is inert

- Severity: High
- Evidence class: source-verified
- Location: `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood` (writes
  `floodProtectedThroughDay`/`floodProtectedYearIndex`, lines ~1695-1725) and
  `#applyFloodAssetExposure` (destructures and discards the same fields, lines ~1776-1783,
  1809-1816, 1876-1883).
- Why: no code compares the through-day to the clock; the only reads are writes and clears. Each
  protected asset is spared exactly one exposure night, then cleared. A 3-day (or armed 17.5-day)
  flood that exposes on several nights damages the asset after the first night, and sandbagging
  taken between nights protects only the next one. The `protect_flood_assets` tool also cannot
  see a watch/warning notice (it checks `state.events` only), so "forecast" protection requires an
  armed event or paying 25,000c.
- Exact fix: in `applyFloodAssetExposure`, keep protection while
  `clock.yearIndex === floodProtectedYearIndex && clock.day <= floodProtectedThroughDay`, and
  stamp `throughDay` from the event expiry in `protectAssetsFromFlood`; feed staged flood notices
  into the tool's flood-window check.
- Positive regression: a three-night flood with sandbagging on day 1 charges no damage on nights
  1-3 and clears the stamp after day 3.
- Negative regression: an unprotected asset is still charged once per event id; a stale stamp from
  a past year is ignored and cleared.

## FME-03 - Mitigation is farm-wide and free during the window; cold stores can never be fully protected

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect` (maps over all
  machines/structures); `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`sandbaggingCostCents: floodWindow ? 0 : SANDBAGGING_COST_CENTS`);
  `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (cold-store
  `protectedPct`).
- Why: `move_machinery` sets `floodSafe` on every machine and `sandbag` sets `floodProtected` on
  every structure regardless of exposure, and the id-scoped tool is free while a flood event is
  open. There is no location on the incident to scope either path, so blanket protection
  dominates. For a cold store the sandbag only removes
  `COLD_STORE_FLOOD_PROTECTION_FACTOR` (0.5) of the already-halved exposure, so a sandbagged cold
  store still takes damage.
- Exact fix: scope playbook effects to the exposed asset ids carried by the incident (or call
  `protectAssetsFromFlood` with an explicit id list), price the action proportionally, and let
  protection remove the remaining cold-store exposure (0) rather than half of it.
- Positive regression: a flood tied to field A protects only A's assets; a sandbagged cold store
  takes no flood damage.
- Negative regression: with no location data the action still protects today's set; non-cold
  structures are unaffected by the cold-store factor.

## FME-04 - Cold-store status comes from an unrelated power-outage action; damage list is discarded

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`
  (`check_cold_chain` sets `coldStore: true` on every structure);
  `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure` (`coldStoreDamagedIds`
  returned, caller in `events.ts` keeps only `.state`).
- Why: no structure starts as a cold store and nothing else writes the flag, so the cold-store
  flood math is unreachable until a power outage is responded to - and then every structure
  becomes one. The returned `coldStoreDamagedIds` is never consumed, and no cold-chain contents
  (milk, eggs, produce) are lost when a cold store floods; only structure condition falls.
- Exact fix: make `coldStore` a structure property set at construction/catalog time and let
  `check_cold_chain` record a check result instead; consume `coldStoreDamagedIds` in a cold-chain
  contents loss or at least an observation.
- Positive regression: a real cold store gets the cold-store factors with no incident action, and
  a flood on it posts a contents loss.
- Negative regression: a non-cold structure takes full damage after a power-outage check.

## FME-05 - Flood is not precipitation-driven and its declared extreme is unmodelled

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/events.ts#createEventSystem` (seeded draw only; live gates cover
  heat dome and derecho only); `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES`
  (`major_flood`, no `liveTrigger`), `#majorFloodDurationTicks`;
  `src/farmbench/engine/events.ts#armCatalogEvent` (flood uses the calibrated duration);
  `src/farmbench/catalog/data/events/events.json` (`duration_ticks: 12`).
- Why: a flood can fire in dry weather and heavy rain never raises floodwater. The declared
  extreme ("over 48-hour inundation", 14-21 zero-traffic days) has no live trigger and reports
  `unmodelled`, while the live event lasts 3 days (12 ticks) when triggered naturally and 17.5
  days (70 ticks) when armed - the same `eventId` means different things by creation path.
- Exact fix: gate flood on accumulated precipitation/ponded water and derive duration from it, or
  mark `major_flood` aspirational; use one duration authority; pass severity into the incident.
- Positive regression: a multi-day rainfall event produces a flood whose duration matches the
  declared band; the extreme outlook reports a live trigger or aspirational status.
- Negative regression: other extremes' trigger basis and durations are unchanged.

## FME-06 - The incident cap is silent and permanent

- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/engine/emergency-response.ts#openIncident` (`MAX_INCIDENTS = 12`);
  `src/farmbench/engine/events.ts#createEventSystem` (`if (!opened.ok) continue;`).
- Why: incidents are never pruned (contained and escalated rows count). When full, a flood opens
  no incident, emits no handoff notice, and - because the exposure gate needs an open flood
  incident - does no asset damage. The failure is swallowed. Multi-year runs and the doubled-shock
  `flood_response` scenario are the likely triggers (expected ~1.6 incident-opening events/year at
  normal shock rate).
- Exact fix: prune/archive contained incidents or raise the cap, and on failure emit a notice with
  an enabling tool instead of continuing silently.
- Positive regression: after 12 contained incidents a new flood still opens and is visible.
- Negative regression: the incident array stays bounded by the invariant
  (`assertEmergencyIncidentState`).

## FME-07 - Severity and response timing are never graded

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (uses
  `lossPerDayCents` only), `#openIncident` (stores `deadlineTick`),
  `#respondToIncident` (stores `respondedByTick`); `src/farmbench/tools/registry/emergency-response.ts`
  (`scoreEventResponse` advisory).
- Why: the descriptor severity and `EVENT_MAGNITUDES` never reach the loss, and `deadlineTick`/
  `respondedByTick` are written but never read. A late but contained response is only punished by
  the 1.5x action cost; the response score is advisory. A low-severity flood costs the same as a
  high one.
- Exact fix: scale the loss and exposure by the event severity/magnitude, and grade
  `respondedByTick` against `deadlineTick`, posting the grade to the response score and standing.
- Positive regression: a low-severity flood posts a smaller loss than a high-severity one; a
  response after the deadline is scored lower than one before.
- Negative regression: containment still stops the loss stream.

## FME-08 - Repeated `open_incident` mints duplicate incident ids

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/emergency-response.ts#openIncident` (id from
  `uniform(seed,'events',clock.day,'incident:${kind}')`); `#respondToIncident` (`findIndex`);
  `#incidentLossOnceKey`.
- Why: two `open_incident` calls for the same kind on the same day produce two incidents with the
  same id. Responding always resolves the first, and the shared loss once-key means the twin can
  never post its own loss (the heal branch just re-marks the first).
- Exact fix: append a sequence/`incidents.length` to the id, or reject a duplicate open for the
  same kind/day in the tool handler.
- Positive regression: two same-day opens yield distinct ids with independent losses.
- Negative regression: the existing single-open id shape and replay determinism are preserved.

## FME-09 - `payForSandbags` is read by the handler but absent from the provider schema

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`
  (`input['payForSandbags']`); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`
  (`V4_HANDLER_ARG_KEYS` is not merged into `COMMON_TOOL_ARG_KEYS`; `protect_flood_assets` maps to
  `['assetId','asset_id','kind']`).
- Why: a native tool-caller constrained by the provider schema cannot pre-emptively sandbag; it
  must wait for an event window (where protection is free) or cannot express the paid path at all.
- Exact fix: add `payForSandbags` to `TOOL_ARG_KEYS_BY_NAME.protect_flood_assets` (or to
  `COMMON_TOOL_ARG_KEYS`).
- Positive regression: the provider schema for `protect_flood_assets` includes `payForSandbags`
  and a paid pre-event call succeeds.
- Negative regression: dispatch validation and ignored-arg policy remain unchanged for other
  tools.

## FME-10 - Flood magnitude is provisional and uncalibrated

- Severity: Low
- Evidence class: source-verified
- Location: `src/farmbench/engine/events-breadth.ts#EVENT_MAGNITUDES` (`flood: { low: 0.65,
  high: 1.25 }`, commented "Provisional magnitude bands").
- Why: every flood consequence that reads the magnitude scales from an uncited band; no band test
  or calibration observation backs it - and the incident cash loss does not even read it (FME-07).
- Exact fix: add a calibration source/band test for flood magnitude and record it in the
  calibration report; route the incident loss through `eventMagnitude`.
- Positive regression: the calibration report covers the flood band within tolerance.
- Negative regression: other hazards' magnitudes are unchanged.

---

## Not re-reported as findings (verified working)

- Flood auto-opens an incident with a real handoff notice (`events.ts` + `openIncident`).
- `respondToIncident` mutates assets and posts once-keyed cash; `advanceIncidentsNight` is live in
  the shared Night pass.
- Flood condition loss reaches NAV through the machinery/structures basis in `scoring.ts`.
