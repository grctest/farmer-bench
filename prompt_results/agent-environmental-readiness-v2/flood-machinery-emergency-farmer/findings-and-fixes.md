# Findings and fixes — flood-machinery emergency farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Profit lens is a 1-day machine-condition proxy, not a flood response

**Evidence (source-verified):** `machineLens` (`lifecycle-drivers-environmental.ts:457-471`) backs id `flood-machinery-emergency-farmer` (`:954-960`) with `SOUND`/`WORN` patches. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** add a 365-day `flood_response` driver comparing careful response vs neglect on cash, condition, NAV and incident losses.

## F-02 — High — `coldStore` is a dead seam

**Evidence (source-verified):** `StructureState.coldStore` is declared (`emergency-response.ts:23`) and stamped true by `power_outage/check_cold_chain` (`:196-205`) but is read nowhere in `engine/` or `tools/` (verified by grep). `applyFloodAssetExposure` (`infrastructure-assets.ts:1142-1244`) treats all structures identically and `observe.ts` never publishes the flag.
**Fix:** give cold stores a distinct damage/protection factor, stamp it on flood `sandbag`, and publish it in `infrastructure.structures`.

## F-03 — Medium-High — Nightly incident loss is one-shot despite `lossPerDayCents`

**Evidence (source-verified):** `advanceIncidentsNight` (`:412-467`) returns early unless `status === 'open'` (`:425`); after the first overdue night it sets `status: 'escalated'`, `lossPosted: true`, `lastLossDay` (`:450-455`), so no further losses accrue. The playbook still publishes `lossPerDayCents: 22_000` (`:42`).
**Fix:** post per-night losses with a cap, or rename the field and disclose one-shot semantics; publish `lossPosted`/`lastLossDay` in the incident view.

## F-04 — Medium-High — Flood protection lasts one night; the damage path ignores `floodProtectedThroughDay`

**Evidence (source-verified):** `applyFloodAssetExposure` clears `floodSafe`/`floodProtected` on first use (`infrastructure-assets.ts:1157-1170,1186-1200`) even though `protectAssetsFromFlood` stamps `floodProtectedThroughDay` (`:1091,1102,1113`). It dedupes only via `lastFloodDamageEventId === eventId` (`:1171,1201`). `respondToIncident` rejects duplicate actions (`emergency-response.ts:336-338`), so after the first night a protected asset is no longer protected and takes damage on night 2; `events.ts:636-656` calls the exposure pass each night while the flood is active and the incident open.
**Partial mitigation this pass:** the `floodProtectedThroughDay` stamp and `lastFloodDamageEventId` dedupe are new since the prior audit, but they do not restore multi-night protection — the core finding still reproduces.
**Fix:** key protection to the flood event id/day window actually stamped (`floodProtectedThroughDay`/`floodProtectedYearIndex`) and allow a priced renewal action.

## F-05 — Medium — Playbook mitigation is blanket; `pump` has no modeled effect

**Evidence (source-verified):** `applyPlaybookAssetEffect` (`emergency-response.ts:171-206`) sets `floodSafe` on **all** machines and `floodProtected` on **all** structures (`:176-195`), while a targeted `protect_flood_assets` tool exists. `pump` costs 3,000 cents in the playbook but has no effect branch in this function. Severity comes from `eventSeverityMagnitude`, not `EVENT_MAGNITUDES.flood` (`events-breadth.ts:26`).
**Fix:** scope playbook actions to selected asset ids, give `pump` a water-level/damage effect, and use `eventMagnitude` for damage severity.

## Confirmed working (not findings)

- Trigger calibration: major_flood 10–15 y, catalog flood 0.08, `EVENT_MAGNITUDES.flood` 0.65–1.25 (source-verified).
- Auto incident open on triggered flood with dedupe and enabling tool (source-verified).
- Real response costs and nightly loss posting through the shared Night pass (source-verified).
- Asset damage with canonical resale writes and NAV haircut (`infrastructure-assets.ts:1142-1244`; `scoring.ts:285-347`) (source-verified).
- Observation publishes incidents, flood-protected counts and structure cause/damage (source-verified).

## Previously-reported items that no longer reproduce / are partially mitigated

- No finding is fully resolved. F-04 is **partially mitigated** by new `floodProtectedThroughDay`/`lastFloodDamageEventId` fields, but still reproduces because the damage path ignores the through-day.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
