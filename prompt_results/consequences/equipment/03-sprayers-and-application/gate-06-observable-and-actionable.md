# Gate 6 — Observable and actionable

| Field | Value |
|---|---|
| Public tool/action | `manage_sprayer` status, `get_machinery_status`, field status |
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts]]` (931), `[[src/farmbench/engine/crop-interventions.ts#reiEntryOutcome]]` (455), `[[src/farmbench/engine/work-windows.ts#workWindowGate]]` (304) |
| Enabling tool | cleanout (`manage_sprayer clean`), `calibrate_equipment`, `repair_machine` |
| Evidence class | source-verified |

Assessment: passes for the hygiene/calibration/REI/work-window alerts. Changeover
refusal names `manage_sprayer clean` (`sprayChangeoverRefusal`,
`sprayer-hygiene.ts:265-273`), so the enabling action is explicit.
