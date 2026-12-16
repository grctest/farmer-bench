# Findings and fixes - staleness signalling

**Verdict: READY-WITH-GAPS.** Dating is one inclusive authority, the imagery alert warns before expiry and names the refresh tool, and sensor noise is live. Boundary coverage and provenance are missing.
Evidence: source-verified; runtime-probed: none.

## High

### F1 - No committed boundary coverage for expiry

- Evidence: `src/farmbench/engine/info-state.ts#infoNotExpired` is inclusive
  (info-state.ts:329) and shared by imagery, sensors, subscriptions, advice,
  consultation and market advice; `src/farmbench/engine/imagery.ts#imageryAlerts`
  warns at `days <= 2` (imagery.ts:364-380). No test in the tree pins either
  boundary (source grep found only unit-level dating helpers).
- Impact: an off-by-one in the one shared predicate would silently shift every freshness decision in the game.
- Fix: add the boundary tests in stage 8.

## Medium

### F2 - Alert names only the refresh tool

- Evidence: `enablingTool: 'order_imagery'` (imagery.ts:378), no apply tool or
  order/field id in the row.
- Fix: emit refresh and apply hints plus target ids.

### F3 - Day-0 wording reads as expired

- Evidence: message "expires in 0 day(s)" while `infoNotExpired` treats day 0 as
  valid (imagery.ts:372-377; info-state.ts:329).
- Fix: "expires today (still usable)".

### F4 - Stale-order refusal lacks an enabling tool

- Evidence: `applyImageryPrescription` returns `PRECONDITION_FAILED` for a
  stale order (`src/farmbench/engine/imagery.ts`; `lat.md/crops.md#Precision
  imagery and decision support`).
- Fix: add `enablingTool: 'order_imagery'`.

### F5 - Sensor noise is not attached to readings

- Evidence: `sensorNoiseMultiplier` aggregates farm-wide
  (info-sensors.ts:203-264) and is consumed by the info tool
  (info-economy.ts:679, 982); no per-reading provenance.
- Fix: publish the effective multiplier with each uncertain value.

## Low

### F6 - `offsetInfoDays` clamps rather than rejects

- Evidence: info-state.ts:340 (`offsetInfoDays` clamps at absolute day zero).
- Fix: throw on underflow.

### F7 - Validity is derived, not persisted

- Evidence: `imageryDaysToExpiry`/`infoNotExpired` read order date + band
  (imagery.ts:97).
- Fix: persist the derived `validUntil` stamp at order time for inspection.

## Verified working (not findings)

- `infoNotExpired` is inclusive and reused across every dated artifact
  (info-state.ts:329).
- Imagery alerts fire before expiry, not only after
  (imagery.ts:364-380).
- Sensor noise is live with a 0.15 floor (info-sensors.ts:203-264;
  info-economy.ts:679).
- A stale reading cannot be applied (pre-charge refusal in
  `applyImageryPrescription`).
