# Stage 1 - Orientation (pest guilds, pressure, releases, persistence)

Verdict: **Fully functional**. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `get_pest_status`/field status/scouting reads are registered once; beneficial rows are projected in `buildObservation`.
| Reachable | pass | Read-only. |
| Executed | pass | Status discloses release id, targets, days remaining and crop-relevant guilds from persisted releases. |
| Effective | pass | `src/farmbench/engine/beneficials.ts#cropRelevantPestIds` derives a crop's guilds from `PEST_PROFILES`; pressure comes from `src/farmbench/engine/pests.ts#advancePestPressure`.
| Observable / recoverable | pass | Alerts name the enabling release/termination tool.
| Settled / durable | n/a | Read-only. |
| Repeatable / economical | pass | Deterministic.

## Trace

- Tools: field status, scouting, greenhouse status.
- Engine reads: `cropRelevantPestIds`, `isActiveBeneficialRelease`, `BENEFICIAL_PROFILES`.
- Observation: `buildObservation`.
- Ledger/NAV: none.
- Exact symbols as above.

## Notes

No defect found.
