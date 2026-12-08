# Gate 6 — Observable and actionable

| Field | Value |
|---|---|
| Public tool/action | `get_machinery_status`, work-order/field status, `get_upkeep` |
| Engine symbols | `COMBINE_SETTINGS_LOSS`, `SERVICE_DUE`, `MACHINE_FIRE`, `MACHINE_SPILL`, `IMPLEMENT_STRUCTURAL_BREAK` notices; `[[src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct]]` for moisture context |
| Enabling tool | `configure_machine`, `repair_machine`, `schedule_maintenance`, `get_machinery_status` |
| Evidence class | source-verified |

Assessment: notices exist and name enabling tools. The earlier gap (a
never-calibrated combine getting no `COMBINE_SETTINGS_LOSS` notice) is
invalidated: settlement applies the 2% base rotor loss for an overdue combine
even without settings and emits the notice (`crop-completion-harvest.ts:802-816`,
`:1595-1610`); the machinery-side pass is skipped because the lot is stamped
(`machinery-system.ts:1521`).
