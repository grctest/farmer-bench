# Stage 6 - Breeding and lifecycle timing

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `breed` action via `manage_livestock`; advanced reproduction tool group | source-verified | pass |
| Reachable | `BREEDING_WINDOWS.cow`: 450 days age, 2.5 condition, 283 gestation days | source-verified | pass |
| Executed | `advanceHerdGestation` is the live Night authority; `advanceReproductionNight` handles timed AI | source-verified | pass |
| Effective | `gestationLossProbability` = 0.01 + 0.06 thin/overconditioned + 0.04 low health + 0.05 disease (cap 0.25), plus THI conception penalty | source-verified | pass |
| Observable | Breeding status, calving due in herd detail view | source-verified | pass |
| Settled | Fractional litter accumulator converges to the published curve | source-verified | pass |
| Repeatable | Pregnancy persists across phases; 283-day gestation fits 365 days | source-verified (arithmetic) | pass |

**Verdict.** Partial-to-pass at source. C-F2 (no fixed-seed proof of in-run calving) remains open; `advanceReproduction` in livestock-growth is advisory with no live caller.
