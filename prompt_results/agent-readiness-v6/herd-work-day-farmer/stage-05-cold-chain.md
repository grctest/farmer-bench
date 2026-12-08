# Stage 5: Cold chain

Whether fridge warming without power reaches vaccine efficacy, whether vaccination consumers read it, and how the agent recovers.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Verified | No `manage_fridge` action exists; the fridge is read via `manage_herd_work action=status` and warmed by the Night pass (`engine/herd-work.ts:584-597`). |
| Reachable | Verified | `advanceHerdWorkNight` runs from `createLaborSystem` (`engine/labor-system.ts:513`) for every farm. |
| Executed | Verified (symbol) | `checkVaccineFridge` raises temperature when `!powerAvailable` and counts excursions (`:559-581`). |
| Effective | Partial | `vaccineEfficacy = max(0, 1 - excursions*0.1)` (`engine/vaccine-efficacy.ts:6-9`) gates recorded vaccinations in `herd-health-programme.ts:333-355` and is read by the status tool; the optional direct parameter of `advanceHerdDisease` is unwired (`livestock-tick.ts:1102-1132`) but coverage still reaches disease via stored vaccination efficacy (`livestock-disease.ts:97-123`) - HW-03 re-graded Low. |
| Observable | Verified | `status` returns temperature, excursions and efficacy; `herdwork:fridge` high alert (`:632-641`). |
| Settled | Verified | Fridge state persisted in `herdWork`.
| Repeatable | Partial | Power restoration stops new excursions, but `fridgeExcursions` is monotonic and there is no repair/reset action, so efficacy never recovers (HW-04). |

## Trace

- Public tool/action: `manage_herd_work action=status`; `husbandry_task task=vaccinate`; `run_herd_diagnostic kind=vaccinate`.
- Registration/availability: livestock domain.
- Handler: `advanceHerdWorkNight` (Night), status branch.
- Engine mutation: `fridgeTempC`, `fridgeExcursions`.
- Scheduler/Night caller: `createLaborSystem` line 513.
- Persisted state/invariants: `HerdWorkState`.
- Observation/alert: fridge alert.
- Ledger/NAV: none directly.
- Source symbol: `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`.
- Evidence class: source-verified.

## Verdict

Partially functional. Temperature follows power and is visible, and efficacy reaches disease coverage through recorded vaccinations; the remaining defect is that the fridge penalty cannot be recovered in-run (HW-04).
