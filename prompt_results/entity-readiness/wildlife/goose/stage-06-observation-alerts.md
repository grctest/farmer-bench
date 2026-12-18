# Stage 6 — Observation and alerts

**Verdict: partially functional.** The per-field advisory projection is honest, but the status tool leaks hidden-derived economics (WLD-G1) and alerts/recommendations fire in the 59-day dead window (WLD-G4).

Evidence basis: **source-verified**; no runtime probe.

## Complete trace

| Trace item | Exact source detail | Class |
|---|---|---|
| Public actions | `scout_wildlife` (91.1), `get_wildlife_status` (91.3, readOnly, phase `'*'`), `get_observation` | source-verified |
| Registration | `wildlifeToolEntries` (`registry/wildlife.ts:27–286`); `get_wildlife_status` has no `available`/`prerequisite` gate, so always callable | source-verified |
| Handler — scout | `registry/wildlife.ts:37–128`: returns seeded noisy `values`, cost, `seamActive`, `damageModelActivated`; ignores caller `noiseMultiplier` and echoes it in `ignoredArgs` | source-verified |
| Handler — status | `registry/wildlife.ts:190–283`: `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, `activationNotice`, `recommendations` (only with fresh observation and no active control), `controls[]` with efficacy/decision | source-verified |
| Seeded noisy observation | `src/farmbench/engine/wildlife.ts#wildlifeObservation` (232–269): noise on `'wildlife'` stream, clamp 0.5–2, all-zero draw stays zero; `#recordWildlifeObservation` (771–826) appends bounded record and creates seam | source-verified |
| Age/stale | `#WILDLIFE_OBSERVATION_MAX_AGE_DAYS = 30`; `#freshWildlifeObservation` (533–548); `#observedWildlifePressureStatus` (586–622) returns `pressure:null`, `stale:true` when no fresh record; `#wildlifeObservationConfidencePct` (571–578) publishes 100@age0 → 0@30 | source-verified |
| Catalogue disclosure | `get_observation.catalogues.wildlife` (observe.ts:629–656) publishes all species incl. goose peak/spread/window/damage and every control's targets/cost/efficacy/persistence | source-verified |
| Per-field advisory projection | `src/farmbench/engine/observe-alerts.ts:3931–3970` publishes `wildlifeObservation{pressure, observationAgeDays, confidencePct, stale, basis:'advisory-projection', settlementInput:false, enablingTool:'get_wildlife_status'}`; type at `observe.ts:1203–1217`; enabling tool validated at 4610–4618 | source-verified |
| Alerts | `src/farmbench/engine/wildlife.ts#wildlifeAlerts` (829–880): for fresh obs with pressure ≥0.3 emits `wildlife:<field>` event with species and enabling tool (`install_wildlife_control` if no active control else `scout_wildlife`), severity high at ≥0.55; `wildlifeCropDamageComplaint` (625–638) adds `crop_damage` complaint at ≥0.55; fanned into observation with `basis:'advisory-projection'`, `settlementInput:false` (`observe-views.ts:5041–5045`) | source-verified |
| Hidden-truth leak | `get_wildlife_status` `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, clock, field))` (204–208) drives `recommendations`/`controls[].economicPayback` from hidden pressure on a stale sighting; `fieldDamageFactor` (219) publishes exact hidden-derived factor | source-verified — WLD-G1 |
| Dead-window signal | `#wildlifePressure` positive to day 209; `#wildlifeVulnerableOnDay` closes at 150 — alerts/recommendations still fire 151–209 | source-verified — WLD-G4 |
| Ledger/NAV | Reads only; no posting | source-verified |

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | Three registered tools; catalogue in `get_observation` | source-verified | pass |
| Reachable | Status phase `'*'`; scout/install `M/A/E` | source-verified | pass |
| Executed | Handlers call live helpers; alerts fanned into observation | source-verified | pass |
| Effective | Discloses species, pressure, threshold, controls, next enabling tool | source-verified | partial — stale case misreports |
| Observable/recoverable | Advisory projection honest; status surface leaks hidden truth and exact factor | source-verified | partial — WLD-G1 |
| Settled/durable | Read-only; `settlementInput:false` on observation and alert projections | source-verified | pass |
| Repeatable/economical | Deterministic; dead-window signal misleads spend | source-verified — WLD-G4 | partial |

**Note:** `buildObservation`'s per-field `wildlifeObservation` is deliberately honest (null pressure when stale). The leak is confined to the dedicated `get_wildlife_status` tool and the install payback fallback; both are reachable by an agent, so they count against the observation gate.
