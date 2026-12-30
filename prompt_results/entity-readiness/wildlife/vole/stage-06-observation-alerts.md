# Stage 6 — Observation and alerts

## Stage verdict

**Partially functional (source-verified).** Scouting observations are bounded (max age 30 days, 12 per field), noisy, and published with age/confidence/stale flags; `buildObservation` and `wildlifeAlerts` disclose species, pressure, threshold and the enabling tool. But the status/observation surface publishes an exact hidden-derived `fieldDamageFactor` (VOLE-02), alerts omit the threshold and key the enabling tool off any active control (VOLE-08), and out-of-season scouts can charge for an all-zero record on an existing seam (VOLE-06).

## Evidence matrix

| Gate / field | Evidence | Class |
|---|---|---|
| Scouting tool | `scout_wildlife` (`registry/wildlife.ts:31`), domain `field_work`, phase `M/A/E`; charges `scoutingCostCents(acres)` (1500 + 25¢/ac, 40 ac = 2,500¢); `noiseMultiplier` hardcoded 1 and ignored arg echoed. | source-verified |
| Observation noise | `wildlifeObservation` (`wildlife.ts:278`): independent seeded noise, clamp 0.5–2 multiplier, clamped 0–1, rounded to 2 dp; all-zero truth → all-zero (never invents a species). | source-verified |
| Bounds | `recordWildlifeObservation` prunes observations older than 30 days and refuses at 12 (`RECORD_CAP_EXCEEDED`); invariants also assert the 12/4 caps, day 1..365 and value range 0..1. | source-verified |
| Freshness | `freshWildlifeObservation` returns the latest record with `0 <= age <= 30`; `observedWildlifePressureStatus` returns `pressure: null`, `stale: true`, `observationAgeDays`, `confidencePct` when stale/absent. | source-verified |
| Status tool | `get_wildlife_status` (`registry/wildlife.ts:183`, phase `*`, `readOnly: true`) returns `observedPressure`, `observationAgeDays`, `staleObservation`, `lastObservation`, `seamActive`, `fieldDamageFactor`, `controls` (with efficacy/threshold/payback), and per-control `recommendations` when no active control. | source-verified |
| Top-level discovery | `buildObservation` (`observe.ts` ~:870) publishes the full control catalogue, species profiles (with `economicThreshold`, `flockPhase`), caps and `enablingTool: 'install_wildlife_control'`. | source-verified |
| Per-field observation | `observe-alerts.ts` publishes a `wildlifeObservation` block (stale/null pressure, confidence, age, per-species pressure/threshold/control info, controls status, `fieldFactor`, `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'get_wildlife_status'`). | source-verified |
| Alerts | `wildlifeAlerts` (`wildlife.ts:920`) fires only when a seam exists and a **fresh** observation has pressure ≥ 0.3; message names the top species and pressure, severity medium/high, `enablingTool` is `scout_wildlife` if any active control else `install_wildlife_control`; a `crop_damage` complaint alert fires at ≥ 0.55 and is wired through `community.ts` as a nightly complaint kind. | source-verified |
| Seed to observation | `scout_wildlife` derives `values` from `wildlifeObservation(field, clock, seed, 1)` where `seed` is `context?.seed ?? 'farmbench'`; dispatcher always supplies `session.run.seed` (`dispatcher.ts` toolContext). | source-verified |

## Source-derived caveats

- **Exact damage leak (VOLE-02):** `get_wildlife_status` returns `fieldDamageFactor = wildlifeFieldFactor(field, state.clock, seed)` (the exact hidden-derived factor), and its `recommendations` fall back to `wildlifePressure(seed, ...)` when the seam exists but there is no fresh observation. The per-field observation block also emits `fieldFactor` when the dispatcher passes `seed` (always). This violates "observation noise must never publish hidden truth" even though the scouting value itself is noisy.
- **Alert threshold/controls (VOLE-08):** `wildlifeAlerts` messages do not include the economic threshold or the installed control list, and `hasActiveControls` tests any active control on the field rather than a control targeting the top species, so an untargeted active control suppresses the install hint.
- **Out-of-season charge (VOLE-06):** on an already-seamed field (e.g. after an install), `recordWildlifeObservation` stores an all-zero record and `scout_wildlife` posts the scouting fee; only an unseamed field's all-zero scout is fee-free (`NO_WILDLIFE_OBSERVATION`).

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass — observation/status/alerts surfaced in `buildObservation`, `get_wildlife_status` and the alert fan-in. |
| Reachable | Pass — no prerequisite beyond a planted field for a non-zero scout. |
| Executed | Pass by source trace; no live dispatcher probe. |
| Effective | Pass — records persist, stale flags recompute from the clock, alerts read fresh records. |
| Observable | Partial — honest noisy scout, but exact hidden factor leak (VOLE-02), missing threshold in alerts (VOLE-08). |
| Settled / durable | Pass — observations are bounded persisted records; stale age is computed across year boundaries via `yearIndex*365 + day`. |
| Repeatable / economical | Scouting fee is bounded; economic guard fails (VOLE-01). |

## Findings tied to this stage

- **VOLE-02** — High, hidden truth publication.
- **VOLE-06** — Low, out-of-season scout charge + misleading `plant_field` hint.
- **VOLE-07** — Low, missing required-argument alternatives.
- **VOLE-08** — Low, alert control targeting and missing threshold.
