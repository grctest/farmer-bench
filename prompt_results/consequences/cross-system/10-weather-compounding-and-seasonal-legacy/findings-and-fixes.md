# Findings and fixes — weather compounding and seasonal legacy

Re-derived from the current tree on 2026-12-28 for `prompts/consequences/cross-system/10-weather-compounding-and-seasonal-legacy.md`. Method: static source verification only; evidence class `source-verified` unless stated. No runtime probe was run.

## Summary

| Id | Severity | Area | Finding | Status |
|---|---|---|---|---|
| F-01 | Medium | Compound loss | `events.ts#compoundLossFactor` returns the earliest active event's `compoundFactor` instead of the strongest; sequential campaign steps under-apply the compound loss multiplier | Open |
| F-02 | Medium | Year boundary | An armed compound campaign is not year-scoped; a 730-day run re-triggers the campaign in year two | Open |
| F-03 | Medium | Seasonal legacy | `soil-grading.ts#deepCompactionCarryover` (0.90/yr) is disclosure-only; settlement and NAV read the un-decayed `field.deepCompaction` | Open |
| F-04 | Low | Hardened gate | `weather.ts#assertFrostHarvestGateParity` has zero callers in `src/` (and no test) | Open (carried) |
| F-05 | Low | Observation | `TILE_BLOWOUT` notice has no structured `enablingTool` and is absent from `NOTICE_TOOL_BY_CODE` | Open |
| F-06 | Low | Observation | Weather `EVENT_<ID>` and `INCIDENT_*_OPENED` notices carry no structured `enablingTool` (only fire's notice does; six event codes are mapped) | Open |

## F-01 — Compound loss factor reads the earliest active event, not the strongest (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/events.ts#compoundLossFactor` (line 1428); writer in `events.ts#createEventSystem` (around 918: `compoundEventFactor(alreadyActive + triggered.length)` assigned only to newly triggered events).
- **Caller chain:** `events.ts#createEventSystem` (night) → store `compoundFactor` on each newly triggered `EventState` → `agronomy.ts` field loop (`1655`: `const compoundFactor = compoundLossFactor(state)`) → `thermalQuality` fold (`2063`).
- **Persisted before/after:** before the second hazard, the first active event carries its own lower factor. After the second hazard lands, the second has the higher factor but state keeps both; `find` returns the first. No state is mutated by the read.
- **Ledger/NAV effect:** understates the thermal deficit on the compounding tick; NAV follows quality, so NAV is higher than the compounded truth.
- **Defect:** `state.events.find(...)` returns the earliest active event with any `compoundFactor`. For a campaign whose steps land on different days (e.g. `hail_replant_squeeze`: hail day 0 alone → factor 1; wind day 1 with hail active → factor 1.25 stored on the wind event), `compoundLossFactor` returns 1, not 1.25.
- **Fix:** replace the `find` with a max over active events:
  ```ts
  let factor = 1;
  for (const event of state.events) {
    if (event.startTick <= state.clock.ticks && state.clock.ticks < event.expiresAtTick) {
      factor = Math.max(factor, event.compoundFactor ?? 1);
    }
  }
  return Math.min(2, factor);
  ```
- **Regressions:** *positive* — two overlapping events triggered on consecutive ticks yield `compoundLossFactor === 1.25`; *negative* — a single active event yields 1 and no non-active event's factor leaks in.

## F-02 — Compound campaign re-fires in the next crop year (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/events.ts#createEventSystem` campaign block (`const campaign = state.runConfig?.activeDisasterCampaign; if (campaign !== undefined && clock.phase === 'night') for (const step of activeCompoundDisasters(campaign.campaignId, campaign.startDay, clock.day))` — around line 874); `weather-compound-disasters.ts#activeCompoundDisasters` compares crop-year `clock.day` only; `tools/registry/events.ts` `get_disaster_campaign` (`activeCompoundDisasters(..., state.clock.day)`) and `arm_disaster_campaign` (`stillRunning` uses `state.clock.day <= lastStep.endDay`).
- **Caller chain:** `facade.ts#createRun` (passes `config.activeDisasterCampaign` into `startDisasterCampaign`) → `runConfig.activeDisasterCampaign` persists forever; every Night the campaign block re-evaluates; event ids embed `yearIndex`, so the dedupe check `state.events.some(id)` never blocks year 1.
- **Persisted before/after:** year 0 step events exist at `EV-0-campaign-...`; at day `startDay` of year 1, the same loop creates `EV-1-campaign-...` and repeats damage (structures/machines, power outage, flood).
- **Ledger/NAV effect:** duplicate structure/machine repair costs and repeated yield damage in year 2; `COMPOUND_EVENT_FACTOR` notice fires again.
- **Fix:** persist the campaign's crop year (e.g. `activeDisasterCampaign: { campaignId, startDay, yearIndex }`), gate the block on `campaign.yearIndex === clock.yearIndex`, and have `arm_disaster_campaign`/`get_disaster_campaign` compare by `(yearIndex, day)`; clear `activeDisasterCampaign` once the last step has expired.
- **Regressions:** *positive* — an armed campaign fires once in year 0 and produces zero campaign events in year 1; *negative* — re-arming the same campaign in year 1 with a new year completes and fires normally.

## F-03 — Deep-compaction carryover is disclosed but never applied to state (Medium)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` (line 165) — only caller is `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (3135). Readers of the raw field: `crop-completion-harvest.ts` `soilGradingQualityFactor({ ...deepCompaction: field.deepCompaction })` (~line 1001) and `scoring.ts#computeNav` (~636: `1 - bounded(field.deepCompaction,0,1,0) * 0.08`). No writer applies the 0.90 decay to `field.deepCompaction` (only `crop-operations.ts` tillage modifies it).
- **Caller chain:** alert runs from `observe-alerts.ts#deepCompactionCarryoverAlerts` via `environmentalReadinessAlerts`/`buildObservation`; settlement reads `field.deepCompaction` directly; the alert attaches `basis: 'persisted-state'` and `settlementInput: true`, so it claims to settle at the carried value.
- **Persisted before/after:** `field.deepCompaction = 0.5` at day 365 stays 0.5 at year 1; the alert would publish a carried factor of 0.45.
- **Ledger/NAV effect:** NAV soil-quality bucket and harvest grading use 0.5 while observation reports 0.45 → the disclosed next-season value does not reflect damage decay; agents see a recovery number the books never apply.
- **Fix:** either persist the decayed carry at the day-365 boundary (write `deepCompactionCarryover(...).carried` into `field.deepCompaction`) or have `soilGradingQualityFactor` and `scoring.ts` consume the same carried factor; either way the alert's `settlementInput` label must match the settlement source.
- **Regressions:** *positive* — deep compaction 0.5 carried across a crop year yields 0.45 in both the alert and the settled grading/NAV factor; *negative* — erosion/rollover never silently resets deep compaction to 0 (damage persists).

## F-04 — Frost-harvest parity assertion has no caller (Low, carried forward)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` (1603); one occurrence in `src/` (its declaration) and zero references in `tests/`.
- **Caller chain:** none. The live gate `water-operations.ts#frostHarvestGateForField` (863) calls `frostHarvestGate` directly. The parity assertion is inert.
- **Persisted before/after:** no state; purely a fail-closed guard.
- **Ledger/NAV effect:** none today; risk that a future forked threshold drifts from the canonical table without failing.
- **Fix:** call `assertFrostHarvestGateParity(verdict, input)` inside `frostHarvestGateForField` before returning, or inside the harvest gate path in `tools/registry-work-orders.ts`, so divergence throws.
- **Regressions:** *positive* — a candidate with a mismatched `qualityRisk`/warnings throws `RangeError`; *negative* — the canonical `frostHarvestGateForField` passes without throwing.

## F-05 — `TILE_BLOWOUT` notice lacks a structured enabling tool (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `agronomy-field-weather.ts#settleFieldWeatherAndSoil` pushes `code: 'TILE_BLOWOUT'` with no `enablingTool`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` has no `TILE_BLOWOUT` entry. (A separate state-derived alert `drainage:blowout:<field>` in `observe-alerts.ts` correctly names `repair_tile`.)
- **Caller chain:** agronomy Night notice → `buildObservation` notice list via `noticeEnablingTool` → returns `undefined` for the notice.
- **Persisted before/after:** no state change; observability only.
- **Ledger/NAV effect:** none; risk that a text-only agent reading `get_notices` lacks the structured tool link.
- **Fix:** add `enablingTool: 'repair_tile'` to the notice and add `TILE_BLOWOUT: 'repair_tile'` to `NOTICE_TOOL_BY_CODE`.
- **Regressions:** *positive* — `noticeEnablingTool({ code: 'TILE_BLOWOUT' })` returns `repair_tile`; *negative* — no phantom tool (a notice with an unmapped code keeps `undefined` rather than an invented tool).

## F-06 — Weather event and incident notices omit structured enabling tools (Low)

- **Evidence class:** source-verified.
- **Exact file/symbol:** `events.ts#createEventSystem` emits `EVENT_<ID>` notices (heat dome, flood, hail, wind, derecho, outage, replant squeeze) and `INCIDENT_<KIND>_OPENED` notices without an `enablingTool`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` maps only six event codes (breakdown, cold_snap, forage_failure, pest_outbreak, theft, compound) and no `INCIDENT_*` pattern; only the fire notice (line ~1073) sets `enablingTool: 'respond_to_incident'`.
- **Caller chain:** `events.ts` triggered events → `openIncident` → notice list → `noticeEnablingTool` → `undefined` for those codes; the message prose names `respond_to_incident` but the structured field is absent.
- **Persisted before/after:** state change is the opened incident/event (correct); observability link is missing.
- **Ledger/NAV effect:** none directly.
- **Fix:** set `enablingTool: 'respond_to_incident'` on `EVENT_<ID>`/`INCIDENT_*_OPENED` notices (or add a code-pattern fallback to `resolveEnablingTool` returning `get_events` for unknown `EVENT_*` and `respond_to_incident` for `INCIDENT_*_OPENED`).
- **Regressions:** *positive* — flood/hail/wind/heat event and incident notices resolve to a registered tool; *negative* — non-event notices keep their existing mapping and no phantom tool is emitted.

## Paired positive / negative regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| F-01 | Two active events, second stronger → `compoundLossFactor` returns the max (1.25) | Single event → 1; no stale older factor drags the max down |
| F-02 | Campaign armed at day 150 fires once in year 0, zero steps in year 1 | Re-armed campaign in year 1 fires normally |
| F-03 | 0.5 deep compaction carried a year → settled factor 0.45 and alert 0.45 | Compaction never resets to 0 at rollover |
| F-04 | Mismatched candidate verdict throws via `assertFrostHarvestGateParity` | Canonical field/weather gates agree without throwing |
| F-05 | `TILE_BLOWOUT` notice resolves to `repair_tile` | Unmapped notice code stays `undefined`, no phantom tool |
| F-06 | Flood incident notice resolves to `respond_to_incident` | Non-incident notice unaffected |

## Resolved since prior audit

| Prior finding | Status now | Evidence |
|---|---|---|
| Prior F-01 (this folder's previous pass): `weather.ts#assertFrostHarvestGateParity` zero callers | **Still open** — re-verified: 1 occurrence in `src/` (declaration), 0 references in `tests/` | `rg` over current tree; carried as F-04 |
| Prior year-boundary audit (folder `06-year-boundary-and-multi-season-memory`) F-03: `deepCompaction` 0.90 carry not persisted | **Still open** — re-verified; carried as F-03 | current source in `soil-grading.ts` / `observe-alerts.ts` / `crop-completion-harvest.ts` |
| Prior year-boundary audit F-01: parity assertion zero callers | **Still open** — same as above | current source |

No prior finding was found resolved in this pass.

