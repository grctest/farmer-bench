# Findings and fixes — flood-machinery emergency farmer (re-run)

Severity order High → Medium-High → Medium. All findings re-verified this pass. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a flood response

**[S]** `runner/lifecycle-drivers-environmental.ts#machineLens:460-471` backs id `flood-machinery-emergency-farmer` at `:957-963` with `SOUND`/`WORN` patches and arms `['recovered','submerged']`; no incident, response or nightly progression step exists. **[S]** `scenario-library.ts:795` gives it a one-day horizon. **[C]** committed row (seed 3, `deltaCents: 349952`, identical to cold-start/lay-up) in `docs/reference/scripted-year-baseline.json`.

**Fix:** add a 365-day `flood_response` driver comparing careful response versus neglect on cash, condition, NAV and incident losses.

## F-02 — High — `coldStore` is a dead seam

**[S]** `StructureState.coldStore` is declared (`emergency-response.ts:23`) and stamped true by the `power_outage`/`check_cold_chain` playbook action (`:196-205`), but a repo-wide grep finds **no read** of `coldStore` anywhere in `engine/` or `tools/`. **[S]** `applyFloodAssetExposure` (`infrastructure-assets.ts:1392-1500`) treats all structures identically at `MAX_FLOOD_EXPOSURE_DAMAGE_PCT = 15` (`:107`), and observation never publishes the flag. A protected cold store cannot be distinguished from a barn.

**Fix:** give cold stores a distinct damage/protection factor, stamp it on the flood `sandbag` action, and publish `coldStore` in `infrastructure.structures`.

## F-03 — Medium-High — Nightly incident loss is one-shot despite `lossPerDayCents`

**[S]** `emergency-response.ts#advanceIncidentsNight:451-505` returns early unless `status === 'open'` and the deadline has passed (`:464`), then sets `status: 'escalated'`, `lossPosted: true`, `lastLossDay` (`:489-494`). Subsequent nights take the early-return branch, so no further loss accrues while the playbook still advertises `lossPerDayCents: 22_000` (`:42`).

**Fix:** post per-night losses with a bounded cap, or rename the field and disclose one-shot semantics; publish `lossPosted`/`lastLossDay` in the incident view.

## F-04 — Medium-High (PARTIALLY MITIGATED) — Flood protection lasts one night

**[S]** `protectAssetsFromFlood` (`infrastructure-assets.ts:1320-1365`) stamps `floodProtectedThroughDay` and `floodProtectedYearIndex` (`:1341-1342,1352-1353,1363-1364`), but `applyFloodAssetExposure` clears those flags on first use (`:1407-1420,1437-1450`, with `void _through`/`void _year`) and dedupes only by `lastFloodDamageEventId === eventId` (`:1421,1451,1481`). **[S]** `respondToIncident` rejects duplicate actions (`emergency-response.ts:336-338`), so after night one the asset is unprotected and takes damage on night two; `events.ts:833-856` runs the exposure pass each night while the flood is active and the incident open.

**Fix:** key protection to `floodProtectedThroughDay`/`floodProtectedYearIndex` actually stamped, keep the flag until the window closes, and allow a priced renewal action.

## F-05 — Medium — Playbook mitigation is blanket; `pump` has no modeled effect

**[S]** `emergency-response.ts#applyPlaybookAssetEffect:171-206` sets `floodSafe` on **all** machines and `floodProtected` on **all** structures (`:176-195`) while a targeted `protect_flood_assets` tool exists. `pump` is priced at 3,000 cents (`:51`) but has no effect branch in this function. **[S]** Flood damage severity comes from `eventSeverityMagnitude` (`events.ts:850`), not `EVENT_MAGNITUDES.flood` (`events-breadth.ts:15`).

**Fix:** scope playbook effects to selected asset ids, give `pump` a water-level/damage effect, and use `eventMagnitude` for severity.

## Confirmed working (not findings)

- Trigger calibration: major flood 10–15 years, catalogue flood 0.08, `EVENT_MAGNITUDES.flood` 0.65–1.25 — **[S]** `calibrated-weather.ts`, `events.json`, `events-breadth.ts`.
- Flood auto-opens an incident with dedupe and enabling notice — **[S]** `events.ts:751-784`.
- Response costs and the shared Night loss pass post balanced ledger entries — **[S]** `emergency-response.ts:348+`, `:451-505`.
- Asset damage writes canonical resale basis and NAV haircut — **[S]** `infrastructure-assets.ts:1427-1463`, `scoring.ts:285-347`.
- Observation publishes incidents, flood-protected counts and structure cause/damage — **[S]** observation views.

## Previously-reported items that no longer reproduce / are partially mitigated

- No finding is fully resolved. `F-04` is **partially mitigated** by `floodProtectedThroughDay`/`lastFloodDamageEventId`, but still reproduces because the damage path ignores the through-day and clears protection.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
