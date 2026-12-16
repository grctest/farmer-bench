# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat; mastitis treatment via `manage_dairy`; vet | source-verified | pass |
| Reachable | `recordTreatment`; withdrawal gate | source-verified | pass |
| Executed | `mastitisRiskFromMissedMilking`, `mastitisRiskFromBedding` derive risk from persisted session/SCC/bedding; `mastitisSccUplift` raises SCC | source-verified | pass |
| Effective | HPAI added to dairy pathogens with a calibrated milk hold (14 days documented) | source-verified (pathogen row) / historical (hold) | partial |
| Observable | `milkOutletBlock` derives OK/WITHDRAWAL/TEMPERATURE/SCC once; `tankDumpNotice` | source-verified | pass |
| Settled | Positive antibiotic screen rejects milk; paid treat clears once per phase | source-verified | pass |

**Verdict.** Partial: the mastitis/SCC/dump chain is live at source; the HPAI hold duration is documented, not executed.
