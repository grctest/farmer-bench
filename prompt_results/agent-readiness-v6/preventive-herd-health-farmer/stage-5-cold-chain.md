# Stage 5 - Cold chain (Night fridge, efficacy, power recovery)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | No dedicated tool; the fridge is an engine seam read through `get_herd_status` and power status. |
| Reachable | pass | Runs at Night through `src/farmbench/engine/labor-system.ts#createLaborSystem` (line 547 calls `advanceHerdWorkNight`). |
| Executed | pass | `advanceHerdWorkNight` -> `checkVaccineFridge`: unpowered raises `fridgeTempC` by 4 (max 20) and counts an excursion; powered returns to target + 0..2 noise. |
| Effective | pass | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` = `max(0, 1 - excursions * 0.1)` and is consumed by vaccination outcomes. |
| Observable / recoverable | pass | A fridge excursion alert is emitted; restoring power (grid or generator) returns the temperature to target. Efficacy loss is permanent by design. |
| Settled / durable | pass | The seam persists on `extendedSystems.herdWork`; materialized on first outage even without a muster record. |
| Repeatable / economical | pass | Owner-only Night path; no cash charge. |

## Trace

- Tool/read: `get_herd_status`, `get_power_status`.
- Night caller: `createLaborSystem` -> `advanceHerdWorkNight`.
- Engine: `checkVaccineFridge`, `powerAvailable`, `vaccineEfficacy`.
- Constants: `VACCINE_FRIDGE_TARGET_C`, `VACCINE_FRIDGE_EXCURSION_C`.
- Persisted state: `fridgeTempC`, `fridgeExcursions`.
- Observation/alert: `herdwork:fridge` alert.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found. The only gap is the read-path synthesis noted in stage 1 (PHH-8).
