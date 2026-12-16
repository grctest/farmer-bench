# Gate 5 - Persistent

| Trace field | Evidence |
|---|---|
| Public tool/action | none; year rollover |
| Persisted state | `sprayerHygiene` machines/residue/contamination, field `sprayResistance`, `herbicideCarryover`, `sprayHistory`, REI/PHI stamps, machine condition/calibration |
| Year-boundary reader | `agronomy.ts#fieldMoaResistance` resets the same-mode streak at year boundaries but keeps accumulated pressure; `application-constraints.ts` carryover plant-back reads persisted stamps |
| Clamps | resistance/carryover 0..1 (invariant) |
| Observation | field status resistance/carryover alerts |
| Recovery | rotation, cleanout, recalibration |
| Buyer/disposal gate | refusal follows the persisted value |
| Ledger/NAV | no reset posting |
| Exact source symbol | `agronomy.ts#fieldMoaResistance` |
| Evidence class | source-verified |

**Verdict: PASS with one defect.** Residue and resistance survive, but stored
product expiry is truncated at the year boundary (F-03-01).
