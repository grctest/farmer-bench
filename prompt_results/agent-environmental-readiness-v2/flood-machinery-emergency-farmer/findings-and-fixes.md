# Findings and fixes — flood-machinery emergency farmer

Severity order: Critical / High / Medium / Low. All claims source-verified; no runtime probe was run for this lens.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a flood response

**Evidence:** `lifecycle-drivers-environmental.ts#machineLens` (`:457-471`) backs id `flood-machinery-emergency-farmer` (`:954-960`) with `SOUND`/`WORN` patches. `scenario-library.ts#runLensCounterfactual` (`:788`) uses `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `flood_response` driver comparing careful response vs neglect on cash, condition, NAV and incident losses.

## F-02 — High — `coldStore` is a dead seam

**Evidence:** `StructureState.coldStore` is declared (`emergency-response.ts:20-25`) and stamped true by `power_outage/check_cold_chain` (`:196-205`) but is read nowhere in `engine/` or `tools/` (grep). `applyFloodAssetExposure` (`infrastructure-assets.ts:1142-1214`) treats all structures identically and `observe.ts` never publishes the flag.
**Fix:** give cold stores a distinct damage/protection factor, stamp it on flood `sandbag`, and publish it in `infrastructure.structures`.

## F-03 — Medium-High — Nightly incident loss is one-shot despite `lossPerDayCents`

**Evidence:** `emergency-response.ts#advanceIncidentsNight:425` returns early unless `status === 'open'`; after the first overdue night it sets `status: 'escalated'`, `lossPosted: true` (`:450-455`), so no further losses accrue. The playbook still publishes `lossPerDayCents: 22_000` (`:42`).
**Fix:** post per-night losses with a cap, or rename the field and disclose one-shot semantics; publish `lossPosted`/`lastLossDay`.

## F-04 — Medium-High — Flood protection lasts one night and cannot be renewed through the incident

**Evidence:** `applyFloodAssetExposure` clears `floodSafe`/`floodProtected` on first use (`infrastructure-assets.ts:1157-1201`) while `respondToIncident` rejects duplicate actions (`emergency-response.ts:336-338`). Multi-day floods (event duration ticks, `events.ts:360-372`) therefore damage protected assets on later nights.
**Fix:** key protection to the flood event id/day window already stamped in the clear path (`:1160-1168`) and allow a priced renewal action.

## F-05 — Medium — Playbook mitigation is blanket; `pump` has no modeled effect

**Evidence:** `applyPlaybookAssetEffect` (`emergency-response.ts:170-205`) sets `floodSafe`/`floodProtected` on **all** machines/structures, while a targeted `protect_flood_assets` tool exists (`tools/registry/infrastructure.ts:729`). `pump` costs 3,000 cents (`:51`) but has no effect branch. Severity input is discrete (`events.ts:89-98,641`), not `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`).
**Fix:** scope playbook actions to selected asset ids, give `pump` a water-level/damage effect, and use `eventMagnitude` for damage severity.

## What is confirmed working (not findings)

- Trigger calibration: `major_flood` 10–15 y (`calibrated-weather.ts:296-304`), catalog flood 0.08, `EVENT_MAGNITUDES.flood` 0.65–1.25 (`events-breadth.ts:26`).
- Auto incident open on triggered flood with dedupe and enabling tool (`events.ts:552-581`; `emergency-response.ts:265-315`).
- Real response costs and state flags (`emergency-response.ts:318-409`), nightly loss posting through the shared Night pass (`labor-system.ts:689`), asset damage with canonical resale writes and NAV haircut (`infrastructure-assets.ts:1142-1214`; `scoring.ts:285-347`).
- Observation publishes incidents, flood-protected counts and structure cause/damage (`observe.ts:1955-1963,2032-2044`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
