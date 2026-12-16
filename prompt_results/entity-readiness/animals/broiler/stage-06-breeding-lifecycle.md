# Stage 6 - Breeding and lifecycle timing: too early, too late

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_poultry` (`poultryToolEntries`) | source-verified | pass |
| Reachable | `registerPoultryCycle`, `setIncubatorEggs` (max 500 eggs/batch, 12 batches) | source-verified | pass |
| Executed | 21-day `INCUBATION_DAYS` enforced in `advanceHatcheryNight`; `BROILER_GROWOUT_DAYS = 63` | source-verified | pass |
| Effective | `placeChicks` capacity-checked; growth curve reaches market weight 3.5 kg at 63 days (`SPECIES_GROWTH_CURVES.broiler`) | source-verified | pass |
| Observable | `poultryFlockObservation` publishes batch/rearing state and next actions | source-verified | pass |
| Settled | Egg cost 120c/egg, 0.85 fertility; no daily accrual for meat (live-sale-only) | source-verified | pass |
| Repeatable | `setIncubatorEggs` compacts terminal batches so a second batch can start | source-verified | pass |

**Verdict.** Pass at source for the hatchery seam and 63-day curve. The prompt's "~9 weeks" horizon fits inside 365 days with room for a second batch; exact batch profitability was not re-probed.
