# Stage 3 — Breeding windows — breeding and genetics farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=breed method=natural\|ai` | method, herd, semen/tank args | registry-livestock-husbandry.ts#breedLivestock | `breedingReady` gates species window and rebreeding delay; costs posted | Night `advanceHerdGestation` moves gestation and scheduled births | scheduled birth ids observable | source-verified |
| `manage_livestock action=pregnancy_check\|parturition` | herd/animal | livestock registries | state-derived results; no caller gestation input | Night birth identity persisted | calf creation from ledger | source-verified |

## Complete trace

Species windows, rebreeding delay and gestation units are enforced by `breedingReady`; semen/tank costs are posted and Night gestation advancement uses scheduled birth identities with cross-year handling. No finding.
