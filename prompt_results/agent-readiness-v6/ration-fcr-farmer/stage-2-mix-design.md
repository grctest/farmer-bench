# Stage 2 — Mix design — ration-and-FCR farmer

**Stage verdict: Fully functional by source.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `order_input` | product, quantity | inputsToolEntries | lots with integer quantities and cost | storage persistence | lot ids observable | source-verified |
| `mix_tmr` | components, rationId | inputsToolEntries with livestock-only gate | creates `tmr-ration` lot from at least two feed lots | none | mixed lot observable | source-verified |
| `manage_livestock action=feed` | components, rationId, quantityKg, phase, transitionDays, bunkCmPerHead | manageLivestock | `feedLivestock` debits each component lot with integer shares | gain via `evaluateRation` → `herdDiscipline` → `advanceHerdForTick` | rejects short lots without partial debit | source-verified |

## Complete trace

`mix_tmr` is livestock-gated in `availableToolsForState` (`LIVESTOCK_ONLY_TOOLS`); feed calls debit real lots with integer-share allocation and reject short lots without partial inventory consumption. `evaluateRation` results reach gain through `herdDiscipline`, so scoring is not purely response text. No blocker.
