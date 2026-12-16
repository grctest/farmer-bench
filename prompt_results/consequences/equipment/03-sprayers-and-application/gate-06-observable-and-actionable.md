# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `manage_sprayer status`, `get_field_status`, `get_crop_guide`, `get_machinery_status`, `get_observation` |
| Handler | `sprayerHygieneToolEntries#status`; `observe-alerts.ts#fieldDecisionProjection` |
| Observation/alert | residue per machine, cleanout days, rinsate/notice counts, contamination factor and storage efficacy published by status; `sprayerHygieneAlerts` (medium/high); label refusals with reasons; `SPRAYER_UNCALIBRATED`; drift complaint notice |
| Recovery action | `manage_sprayer clean`, `refuel`, `calibrate_equipment` |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `sprayer-hygiene.ts#sprayerHygieneAlerts`; `tools/registry/sprayer-hygiene.ts#sprayerHygieneToolEntries` |
| Evidence class | source-verified |

**Verdict: PASS.**
