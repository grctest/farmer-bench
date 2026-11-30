# Stage 7 — Failure modes and recovery (rabbit)

Scope: enumerate out-of-season sighting, stale observation, four-control cap, insufficient cash, habituation and duplicate control and verify specific non-destructive rejection plus recovery. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Failure | Source symbol | Evidence class | Result |
|---|---|---|---|
| Out-of-season sighting | `wildlife.ts:216-221` + all-zero shortcut `:234-239` | source-verified | curve 0 by day 170; damage window closes at 91 |
| Stale observation | `freshWildlifeObservation` (`:489-505`) | source-verified | null pressure + age; hidden damage continues |
| Four-control cap | `:132,615-617` | source-verified | `RECORD_CAP_EXCEEDED` before ledger |
| Insufficient cash | `wildlife.ts:622-624`; scout `tools/registry/wildlife.ts:48-57` | source-verified | `INSUFFICIENT_FUNDS`, no state change |
| Habituation / expiry | `controlEfficacy` (`:261-281`), active filter `:609-611` | source-verified | decays to 0, expired ignored for cap and suppression |
| Duplicate control | `:612-614` | source-verified | `DUPLICATE_CONTROL` before ledger |
| Below-threshold purchase | `:633-635` | source-verified | `BELOW_ECONOMIC_THRESHOLD` by default |

## Complete trace

| Field | Value / source symbol |
|---|---|
| Public tool/action + schema | `scout_wildlife`, `install_wildlife_control` (with `advisoryOnly`), `get_wildlife_status` |
| Registration / availability | three tools, single entries, M/A/E + read-only status |
| Handler | `tools/registry/wildlife.ts:35,118,158` |
| Engine mutation | all guards precede ledger posting and control/observation writes |
| Scheduler/Night caller | none |
| Persisted state / invariants | no mutation on rejection; cash from ledger only on success |
| Observation / alert | status discloses staleness, active controls, efficacy; alert names enabling tool |
| Ledger/NAV settlement | no cash movement on any rejection path |
| Evidence class | source-verified (no runtime probe) |

## Stage-specific trace

At day 100 the rabbit band is still `1 − |100−60|/110 ≈ 0.636`, but `wildlifeVulnerableOnDay` rejects it because the window ends at 90, so no damage applies. A 31-day-old record remains in the 12-record array but is excluded from fresh reads. A fifth active control is refused even for another product. Duplicate `repellent` is refused while efficacy > 0 and allowed after the 30-day expiry. Below-threshold purchases now fail closed by default, so the previously advisory-only rejection is genuinely active.

## Findings

None open. Resolved: WLD-rabbit-05, WLD-rabbit-08, WLD-rabbit-09. See `findings-and-fixes.md`.

## Regression scenarios

- Positive: after expiry, reinstalling `repellent` succeeds and posts cost once.
- Negative: duplicate / 5th-control / insufficient-cash leaves cash and ledger byte-identical.
- Probe status: **not run**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `agronomy.ts`, `application-constraints.ts`, `community.ts`, `emergency-response.ts`, `events.ts`, `observe-alerts.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
