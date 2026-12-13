# Stage 1 - Orientation

Goal: read sessions, resistance, fridge temperature/excursions, vaccine efficacy, weights, condition and drench history, and confirm status names the next session or enabling tool.

## Fixed setup

Seed `1`, `realism_v1`, canonical opening, 365 days. No probe run: runtime not re-probed.

## Evidence matrix

| Gate | Public surface | Registration / handler | Engine truth | Class |
|---|---|---|---|---|
| Status exposed | `manage_herd_work action=status` | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` order 116.1, phase `M/A/E` (`:88-97`); status branch `:223-238` | `herdWorkFor` (`src/farmbench/engine/herd-work.ts:105-116`) returns the optional seam or an empty shape | source-verified |
| Herd-only availability | same | `LIVESTOCK_ONLY_TOOLS` includes `manage_herd_work` (`src/farmbench/tools/registry.ts:942-952`, filtered at `:974`) | hidden until `hasDomain(state,'livestock')` | source-verified |
| Sessions listed | status | `:229` | `HerdWorkState.sessions` bounded to `MAX_HERD_SESSIONS` 24 by the invariant (`src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState`, `:1027-1057`) | source-verified |
| Resistance listed | status | `:230-231` | `drenchResistance` 0..1 per herd, `lastDrenchProduct` | source-verified |
| Fridge listed | status | `:232-233` | `fridgeTempC`, `fridgeExcursions` | source-verified |
| Vaccine efficacy listed | status | `:234` | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` (`:6-9`) = `max(0, 1 - 0.1*excursions)` | source-verified |
| Alerts listed | status | `:235` -> `herdWorkAlerts` (`herd-work.ts:631-674`) | due incomplete sessions and fridge excursion, each with `enablingTool: manage_herd_work` and a deadline day | source-verified |
| Herd read | `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` order 130, phase `'*'` (`:1276-1304`); handler `:1041-1087` | herd projection includes care status, withdrawal, standstill, condition trend | source-verified |
| Welfare read | `get_welfare_report` | `src/farmbench/tools/registry/animal-care.ts#animalCareEntries` order 91, phase `'*'` (`animal-care.ts:855-899`) | `herdWelfare`, `careDutyCoverage`, optional `bcsTrend`, mineral balance | source-verified |
| Condition tracking | `track_condition` | `animalCareEntries` order 91.5, phase `M/A/E` (`animal-care.ts:900-955`) | start seeds/toggles `conditionScoreHistory`; stop deletes it | source-verified |
| Next action named | status/alerts | `herdWorkAlerts` | alert ids include the due session and the fridge excursion, enabling `manage_herd_work` | source-verified |

## Trace

`availableToolsForState` (livestock gate) -> `manage_herd_work` -> `herdWorkFor` -> `herdWorkAlerts` -> status payload. `get_herd_status`/`get_welfare_report` read the same persisted herd and seam; no read mutates state. The status response names the due session and the fridge alert, but it does not name a *restock* tool because none exists (stage 5).

## Verdict

Functional (source-verified).
