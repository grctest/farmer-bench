# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat/vaccinate via `manage_livestock` | source-verified | pass |
| Reachable | `recordTreatment`; withdrawal gate | source-verified | pass |
| Executed | `advanceHerdDisease`; `herdWelfare` | source-verified | pass |
| Effective | A sick or dead dog stops contributing: `predation.ts` skips dogs with `guardianWalkReduction <= 0` | source-verified | pass |
| Observable | Clinical-sickness flag | source-verified | pass |
| Settled | No reproduction path can be created (no `BREEDING_WINDOWS` entry) | source-verified | pass |

**Verdict.** Partial: health removes protection at source; the bite-liability posting (`guardianDogBiteProbability`/`postGuardianDogLiability`) was not re-probed.
