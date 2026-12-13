# Gate 6 — Observable and actionable

**Gate verdict: PASS for label, hygiene, calibration, drift, REI/PHI and work-window signals; PARTIAL for residue refusal and boom spills (no consumer).**

## Observation inventory (source-verified)

| Consequence | Observation | Fields | Source |
|---|---|---|---|
| Off-label rate / buffer / REI / PHI | `LABEL_VIOLATION` refusal | product, field, blocks, enabling tool | [[src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder]] |
| Uncleaned changeover | `UNCLEANED_CHANGEOVER` with `manage_sprayer clean` | residue mode, machine | [[src/farmbench/engine/sprayer-hygiene.ts#changeoverReason]] |
| Uncalibrated sprayer | `SPRAYER_UNCALIBRATED` notice (only when `calibrationDays` is defined) | error %, overlap %, action | machinery-system |
| Drift complaint | `SPRAY_DRIFT_COMPLAINT` | neighbour, field | crop-interventions |
| Stop-rule breach | `SPRAY_STOP_BREACH` + rebook debit | reasons | crop-operations |
| Expired stock override | `EXPIRED_STOCK_APPLIED` + violation | field | crop-operations |
| Hygiene alerts | `sprayerHygieneAlerts`: residue, uncontained boom spill, expired storage | severity low/medium/high | [[src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts]] |
| Storage status | `manage_sprayer status` lists storage efficacy | product, expiry, efficacy | registry |
| Calibration stamps | `get_machinery_status calibrationDays` raw map | no due flag | machinery status |

## Gaps

- **P3-01:** no observation states that a persisted residue will refuse a sale,
  because no outlet consumes it.
- **P3-02:** a boom spill alert can only be produced by a boom spill that cannot
  be created.
- **P3-03:** a never-calibrated sprayer shows an empty calibration map and no
  over-application notice while its fuel uplift applies.
- `get_machinery_status` does not show `spill`, `lastFireEventId` or
  `fuelContaminationPct`.

## Evidence

Source-verified. Whether an agent acts on these notices: **not re-probed**.
