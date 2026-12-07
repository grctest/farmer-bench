# Gate 7 — Recoverable at real cost

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Re-pass, `weedSpeciesTreatmentChargeCents`, `calibrate_equipment`, `repair_machine`, `manage_shop`, lay-up, replacement |
| Handler | machinery-repair `repairToolEntries`; machinery-logistics `calibrateToolEntry`; treatment charge (`pests.ts`) |
| Engine mutation | seedbank down; condition up; calibration stamp |
| Scheduler / Night caller | ledger posting |
| Persisted state | treated seedbank, repaired condition |
| Observation | result data |
| Recovery action | listed above |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repairs/crop_protection debit, cash credit |
| Exact source symbol | `repairMachine`, `calibrateToolEntry` |
| Evidence class | source-verified |

Recovery is bounded and paid; history (seedbank, resistance) is not erased by a treatment. Calibration stamps feed `mechanicalSeedbankAfter` through the pass efficacy.
