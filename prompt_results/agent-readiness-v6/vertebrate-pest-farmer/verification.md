# 62 Verification
Runtime **not re-probed** (no tests/lint/typecheck/lat/scripts/providers). Source-verified claims only.

Symbols live-called: `wildlife.ts#WILDLIFE_PROFILES/WILDLIFE_CONTROLS/wildlifePressure/wildlifeObservation/recordWildlifeObservation/installWildlifeControl/controlEfficacy/wildlifeFieldFactor/freshWildlifeObservation/observedWildlifePressureStatus/wildlifeAlerts/wildlifeCropDamageComplaint/wildlifeTreatmentDecision`, `agronomy.ts#fieldPestQuality` (1613), `observe.ts#buildObservation` catalogue, `community.ts#applyCommunityComplaintEvents/applyWildlifeNightComplaints/recordNeighbourComplaint` via finance Night, `core/rng.ts#RNG_STREAMS` includes 'wildlife' (:72).
Present but no public caller: strict policy path (N62-5); `record_wildlife_observation` appears only in schema fallback table (input-schema-fallbacks.ts:108) — no such registry tool (grep src/: 1 hit, the fallback entry). Dead schema drift, Low (folded into N62-2 fix list in README? recorded here).
Gates: Exposed Pass (3 entries, one each) · Reachable Partial (payback forces scout) · Executed Pass · Effective Partial (M-62-1, N62-4) · Observable Partial (expired blindness) · Settled Pass (ledger/cash, caps in invariants-extra.ts:527-556) · Repeatable Partial (reinstall after expiry OK; scout cap window).
Proposed regressions in findings-and-fixes.md were not run.
