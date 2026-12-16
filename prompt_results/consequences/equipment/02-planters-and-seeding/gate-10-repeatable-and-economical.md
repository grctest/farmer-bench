# Gate 10 - Repeatable and economical

| Trace field | Evidence |
|---|---|
| Public tool/action | second planting season |
| Engine | planter persists; calibration stamp persists; stand history bounded to four seasons. |
| Persistence | no reset of condition/hours/calibration at rollover. |
| Observation | new-year notices re-emitted with year in id (e.g. `NOTICE-PLANTER-CALIBRATION-<year>-<day>-<order>`). |
| Recovery | all paid paths remain. |
| Buyer/disposal gate | older planter prices lower by `machineAgeYearsAt`. |
| Ledger/NAV | `scoreFarmRun` dual basis. |
| Exact source symbol | `machinery.ts#machineAgeYearsAt` |
| Evidence class | source-verified |

**Verdict: PASS technically.** Economics depend on stand outcome; no harness
fault path found in the second-season loop.
