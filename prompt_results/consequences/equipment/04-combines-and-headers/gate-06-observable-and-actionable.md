# Gate 6 — Observable and actionable

| Field | Value |
|---|---|
| Public tool/action | `get_machinery_status`, work-order/field status, `get_upkeep` |
| Engine symbols | `COMBINE_SETTINGS_LOSS`, `SERVICE_DUE`, `MACHINE_FIRE`, `MACHINE_SPILL`, `IMPLEMENT_STRUCTURAL_BREAK` notices; `[[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]]` for moisture context |
| Enabling tool | `configure_machine`, `repair_machine`, `schedule_maintenance`, `get_machinery_status` |
| Evidence class | source-verified |

Assessment: notices exist and name enabling tools. Gap: a never-calibrated combine
gets no `COMBINE_SETTINGS_LOSS` notice because the debit itself is skipped
(FB-EQ04-01).
