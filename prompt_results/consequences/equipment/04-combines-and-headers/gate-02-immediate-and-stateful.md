# Gate 2 — Immediate and stateful

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` `applyCombineLoss` (`machinery-system.ts:1449-1549`), `[[src/farmbench/engine/harvest.ts#hasCombineLossApplied]]` (`harvest.ts:41`) |
| Persisted state | inventory lot `L-<order.id>` quantity/value, `combineLossApplied`; machine condition/hours; header condition |
| Observation | `COMBINE_SETTINGS_LOSS` notice |
| Evidence class | source-verified |

Assessment: passes. Rotor loss reduces lot quantity and dockage reduces lot value,
stamped once (`combineLossApplied: true`), so replay cannot double-apply. Header
wear accrues from the same progressed hours as the combine.
