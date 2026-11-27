# Stage 5: Cold chain

## Verdict

**Partially functional.** There is no public manage_fridge action; grid/generator state reaches efficacy through powerAvailable inside the Night pass.

## Public surface and trace

- **Public tool / action:** husbandry_task task=vaccinate; run_herd_diagnostic kind=vaccinate; manage_herd_work action=status; advanceHerdWorkNight
- **Exact schema / aliases:** No fridge mutation tool in current registry.
- **Registration & availability predicate:** herdWorkToolEntries (status), herd-health registry (vaccinate).
- **Handler:** checkVaccineFridge (herd-work.ts:414) invoked by advanceHerdWorkNight (:438).
- **Engine mutation:** Fridge temperature/excursions mutate when powerAvailable(state) is false; vaccineEfficacy = max(0,1-0.1*excursions).
- **Scheduler / Night caller:** advanceHerdWorkNight (labor-system.ts:700) owner path; skips only powered farm with no seam.
- **Persisted state & invariants:** extendedSystems.herdWork.fridgeTempC/fridgeExcursions.
- **Observation / alert:** status reports fridgeTempC/excursions/efficacy; herdWorkAlerts for excursions.
- **Ledger / NAV settlement:** No direct cash; efficacy affects vaccination outcomes.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Status only; no fridge control tool (source-verified). |
| Reachable | Outage path materializes seam (source-verified). |
| Executed | Night caller live (source-verified). |
| Effective | Efficacy degrades with excursions (source-verified). |
| Observable | Status/alerts (source-verified). |
| Settled | No cash (source-verified). |
| Repeatable | Recovery requires restoring power via power tools (source-derived). |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| vaccineEfficacy re-exported by herd-work and consumed by animal-care/herd-health | source-verified | herd-work.ts:29; animal-care.ts:32, :515 |
| advanceHerdWorkNight uses powerAvailable | source-verified | herd-work.ts:419-450 |
| No manage_fridge tool name in registry | source-verified | src-wide search |

## Notes

No additional stage-specific notes.
