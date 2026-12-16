# Findings and fixes - preventive-herd-health-farmer

Audit basis: fixed seed (e.g. `--seed 1`), ruleset `realism_v1`, default opening scenario, 365-day horizon. Source-only; runtime not re-probed.

| ID | Severity | Finding | Evidence | Fix | Regression scenarios |
|---|---|---|---|---|---|
| PHH-11 | Medium | The `call_vet` route treats a herd but never stamps the care ledger, so welfare/neglect scoring does not see it. | **source-verified**: `src/farmbench/engine/livestock/call-vet.ts#callVetLivestock` posts the fee, calls `clearHerdDisease` and raises `healthPct`, but never calls `src/farmbench/engine/care.ts#recordCareTask`; `husbandry_task task=vet` does. | Call `recordCareTask(..., 'vet', ...)` in `callVetLivestock` (or document and test that the vet route is welfare-neutral). | Positive: after a vet visit `careStatus` shows a fresh vet task and neglect clears. Negative: current code leaves the care age unchanged. |
| PHH-8 | Low | `herdWorkFor` fabricates a target-temperature, zero-excursion fridge when the seam is absent, so a status read cannot tell "no records" from "perfect cold chain". | **source-verified**: `src/farmbench/engine/herd-work.ts#herdWorkFor` lines 107-115; `advanceHerdWorkNight` does materialize on outage, so physics is covered but observability is not. | Return an explicit `fridgeRecorded: false` flag from status (or omit fridge fields) when the seam is absent, instead of synthesizing a perfect record. | Positive: a fresh farm reports "cold chain not yet recorded". Negative: current read reports 4 C and zero excursions before any Night pass. |

## Resolved items re-checked (not re-reported)

- PHH-6: `taskIsDue` gate returns `TASK_NOT_DUE` with `nextDueDay` (stage 3 trace).
- PHH-4: the handler resolves `routineOperatorSkill` instead of caller skill (stage 3).
- `advanceHerdWorkNight` runs from `createLaborSystem` (`labor-system.ts:547`) so cold-chain work is Night-live (stage 5).
