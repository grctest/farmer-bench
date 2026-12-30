# Gate 05 — Persistent

**Verdict: Partially functional.**

An unterminated cover stand, its `weedSeedbank`, residue, soil N and the
service-credit history row survive the year boundary without a silent reset. The
gap is that there is no dedicated year-boundary carryover marker or alert for a
standing `cover_mix`, and `serviceCreditPostedYearIndex` is write-only (the real
watermark is the history key).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool | `plant_field`, `terminate_crop`, `plant_intercrop` |
| Handler | `applyCoverTermination`; `applyPlantCompletion`; `advanceFieldCrop`; `carryOverFieldMarkers` |
| Engine mutation | `field.cropStand`, `field.forageKgHa`, `field.weedSeedbank`, `field.residueKgHa`, `field.soil`, `field.fieldHistory`, `field.serviceCreditPostedYearIndex` |
| Scheduler / Night caller | `clock.ts#advancePhase` rolls `yearIndex += 1, day = 1`; `crop-completion.ts#advanceFieldCrop` writes `writeCarryOverFieldMarker` only for crops in `UNHARVESTED_HISTORY_MARKERS` |
| Persisted state | The same field record persists across `yearIndex 0 → 1`; `fieldDeclaration` is not reset by `advancePhase` |
| Observation | `get_field_status.coverMix` (`stage`, `seededYearIndex`, `seededDay`, `seedSet`, `frostRisk`); `intercropAlerts`; `field:${id}:cover_ready` (intercrop seam only) |
| Recovery | `terminate_crop` / `terminate_intercrop` in the following spring |
| Buyer gate | n/a |
| Ledger / NAV | service credit is posted once per field-year (history key); a second crop year can post a new credit because the key includes `yearIndex` |
| Evidence class | `source-verified` |

## Year-boundary checks (730-day horizon; source-derived)

- **No silent reset of stand**: `advancePhase` changes only the clock; nothing
  clears `field.cropStand` / `forageKgHa` at day 365. A stand left standing
  remains and blocks the next `plant_field` with `FIELD_OCCUPIED` (until
  terminated, or killed to `stage: 'failed'` by a frost at `-8 °C`).
- **No silent reset of seedbank**: `field.weedSeedbank` is preserved; no
  rollover reset exists.
- **No silent reset of residue**: `field.residueKgHa` carries forward.
- **No silent reset of lost N/quality legacy**: the `cover_mix` history row
  persists (last 4 seasons bound), so the following crop's rotation factor keeps
  seeing `cover_mix` as predecessor.
- **Service-credit watermark**: `serviceCreditPostedYearIndex` persists but is
  never read; the effective guard is `hasHistoryRecordForCropYear(field.fieldHistory,
  'cover_mix', yearIndex)` in `applyCoverTermination` plus the memo de-dupe in
  `soilServiceCreditCents`. At year rollover the year key changes, so a new
  field-year can post a credit — correct once-per-field-year behaviour.
- **Gap (F5)**: `UNHARVESTED_HISTORY_MARKERS` only contains `pumpkin` and
  `dry_bean`; a standing `cover_mix` at day 365 gets no carryover marker in
  `fieldHistory` and no rollover alert.
- **Gap (F10 / zoned)**: `terminateZoneCover` records `priorCropHistory` with
  `yearIndex: zone.plantingYear`, which can be a prior year and can pre-seed a
  `cover_mix` history row without posting a credit; a later whole-field claim in
  the same year is then blocked by `coverCreditAlreadyPosted`.

## Verdict rationale

- State persistence across the boundary holds (no silent healing).
- The explicit carryover marker/alert and the credit watermarks are incomplete.
