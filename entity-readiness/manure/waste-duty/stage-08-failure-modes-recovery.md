# Stage 08 — Failure modes and recovery — waste duty

Gate classification: **Rejection codes Pass; Recovery Partial (F-13, F-14, F-17)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: missed collection notice once/year | `waste-system.ts:315-345` |
| source-verified: expired dead-stock path | `livestock-husbandry.ts:1380,1448`; `animal-care.ts:570-645` |
| source-verified: spill containment/report gates | `waste-system.ts:154-170`, `automation.ts:244-252` |
| source-verified: `NOT_COLLECTED`, `VALIDATION_ERROR` registered | `tools/tool-codes.ts`, `operations.ts:138-150` |
| source-verified: fines capped at cash | `automation.ts:269-280` (no negative cash from inspection) |

## Full implementation trace

Public tool/action: `collect_waste`, `contain_spill`, `record_spill`, `perform_animal_care action:dispose`.

Schema/registration: codes registered → domain rejections.

Availability: failure arms leave state unchanged.

Handler → engine mutation: `collect_waste collected:false` returns `NOT_COLLECTED`; late containment marks spill missed; fines posted once via markers.

Scheduler/Night: `advanceWasteNightTick` and `advanceWasteInspectionNight` settle consequences.

Observation/alert: specific rejection data; no enabling tool on penalty notices.

Ledger/NAV/settlement: guard paths post nothing; fines capped at cash.

Invariants: waste seam validated.

Evidence class: source-verified; no runtime probe.

## Conclusion

All enumerated failure modes have non-destructive handling and no cash mint; recovery is incomplete because the notice fine and rider cover are never applied and the collection readout is caller-controlled.
