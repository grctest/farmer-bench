# Gate 2 — Immediate and stateful

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#recordSprayResidue]]` (229), `[[src/farmbench/engine/sprayer-hygiene.ts#recordContamination]]` (296), `[[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]` spray branch |
| Persisted state | `extendedSystems` hygiene: per-machine `residueProductId`/`residueMode`, `contaminationByMachine`, `contaminationByField`; `calibrationDays.sprayer`; work-order `overapplyPct`/`overlapPct` stamps |
| Observation | `UNCLEANED_CHANGEOVER` refusal; `SPRAYER_UNCALIBRATED`; hygiene alerts |
| Evidence class | source-verified |

Assessment: passes. Residue is written to persisted hygiene state per machine;
contamination accrues per machine *and* per field so cleaning one unit cannot
erase another's field debit (`contaminationFactor`, `sprayer-hygiene.ts:343-357`).
Uncalibrated spraying stamps the order and posts a real waste cost.
