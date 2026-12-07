# Gate 3 — Progressive and bounded

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor]]` (`CONTAMINATION_EFFICACY_CAP`), `[[src/farmbench/engine/calibration.ts#sprayerOverapplyPct]]` (15%), `[[src/farmbench/engine/machinery.ts#breakdownHazard]]` |
| Persisted state | contamination debits, overapply stamp, condition |
| Evidence class | source-verified |

Assessment: passes. Contamination adds a bounded efficacy debit capped by
`CONTAMINATION_EFFICACY_CAP` (`sprayer-hygiene.ts:308-356`); over-application is a
fixed 15% plus bounded overlap (7.5% when RTK absent); breakdown hazard is capped.
No unbounded accumulation.
