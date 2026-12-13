# Goose - findings and fixes

Ranked findings for the `goose` pressure audit. Evidence class is source-verified unless stated. Runtime was not re-probed.

No Critical finding: no core-loop blocker, state corruption, harness crash or money mint was found.

## WLD-goose-H1 - Scout charges and reports activation when nothing is recorded

- **Severity:** High | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:804-809` with `src/farmbench/tools/registry/wildlife.ts:47-59,66-107`.
- **What:** On an unseamed field with an all-zero draw (bare field, or every species out of season), `recordWildlifeObservation` returns the unchanged state. `scout_wildlife` then still posts the scouting fee and returns `seamActive: true`, `damageModelActivated: true`. A later `get_wildlife_status` reports `seamActive: false`.
- **Why:** A paid action that does nothing while claiming it activated the damage model is materially misleading and burns cash.
- **Fix:** Inspect the unchanged state (or return a `recorded` flag from `recordWildlifeObservation`) and skip the ledger post with a specific code such as `NO_WILDLIFE_OBSERVATION`; optionally require a planted stand before charging.
- **Positive regression:** planted wheat, in season, nonzero draw -> fee charged, one `WS-*` record stored, `seamActive: true`, status seam active.
- **Negative regression:** bare field -> no ledger post (or explicit rejection), cash unchanged, `seamActive: false`.

## WLD-goose-H2 - Payback guard prices a full 18% season loss while the damage path can remove at most ~0.67%

- **Severity:** High | **Evidence:** source-verified arithmetic
- **Where:** `src/farmbench/engine/wildlife.ts:311-339,345-404` versus `:506-532`; `src/farmbench/engine/phenology.ts:740-778,943-976`.
- **What:** `economicThresholdForSpecies` computes `maxLoss = min(0.18, damagePerAnimalDay x exposureDays)`. For every species `damage x min(120, window)` exceeds 0.18, so every threshold and payback is priced on 18% loss. The damage path applies only `pressure x damagePerAnimalDay` per day, which `seasonQualityIndex` averages and weights by 0.15-0.22. Goose's maximum season loss is `1 - 0.97^0.22 = 0.67%` (max 668 c/acre at 100,000), below the cheapest control (900 c/acre). The guard approves purchases whose maximum possible goose benefit is far smaller than the cost.
- **Why:** The advertised economic guard is wrong in the optimistic direction; an agent following it buys controls that cannot pay back.
- **Fix:** Price the guard from the season-integrated loss actually realized by `wildlifeFieldFactor` (mean seasonal band x sensitivity x crop value), or split the per-day damage from a season exposure integral and clamp to the species band, not the global cap. Document the model when the control cannot pay.
- **Positive regression:** a pressure profile whose season-integrated preventable loss exceeds the control cost reports `treat: true`.
- **Negative regression:** full-pressure goose season with `bird_netting` -> `treat: false` / `BELOW_ECONOMIC_THRESHOLD`, no cash movement.

## WLD-goose-M1 - Install and status use un-noised hidden pressure when the sighting is stale, and status publishes the exact hidden damage factor

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:699-703`; `src/farmbench/tools/registry/wildlife.ts:184-200,207-232,236-259`.
- **What:** Without a fresh observation, `install_wildlife_control` falls back to hidden `wildlifePressure` (and `options.seed ?? 'farmbench'`). `get_wildlife_status` does the same for recommendations and control payback, and always returns `fieldDamageFactor: wildlifeFieldFactor(...)`, which is a near-exact function of hidden pressure and control efficacy. A stale-sighting field therefore discloses hidden pressure through numbers that look like estimates.
- **Why:** Hidden state leaks to the agent; the noisy-observation design is bypassed by a status read.
- **Fix:** Require a fresh observation for decisions (else `NO_FRESH_OBSERVATION` or advisory nulls); make the seed mandatory; report `fieldDamageFactor` as an advisory band derived from the observation, or omit it when stale.
- **Positive regression:** fresh sighting -> recommendations use observed values.
- **Negative regression:** stale sighting -> pressure/decision null, no hidden read, no `fieldDamageFactor` exact value.

## WLD-goose-M2 - Seasonal pressure runs 59 days past the damage window

- **Severity:** Medium | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:45-54` (`vulnerableToDay: 150`), `:223-228` (band positive through day 209), `:488-500`.
- **What:** The triangular band is nonzero for days 31-209, but damage is gated off after day 150. Days 151-209 report goose pressure to scouting and to payback decisions while no damage is possible.
- **Why:** The agent can buy a control for pressure that cannot cause loss; observation and consequence disagree.
- **Fix:** Zero the pressure outside the vulnerable window, or publish `outsideDamageWindow` and exclude those days from treatment decisions. Do not widen the damage window without calibration.
- **Positive regression:** day 120 -> pressure drives damage and recommendations.
- **Negative regression:** day 180 -> pressure zero or flagged, `treat: false`.

## WLD-goose-L1 - Schema admits `enforcePayback` aliases the handler never reads

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/input-schema-fallbacks.ts:116-121` versus `src/farmbench/tools/registry/wildlife.ts:141`.
- **What:** `enforcePayback`/`enforce_payback` validate and normalize but are ignored; only `advisoryOnly` is read. `noiseMultiplier` is admitted by `scout_wildlife` but hardcoded to 1 and echoed in `ignoredArgs`.
- **Fix:** Read the aliases (map them to `requireEconomicPayback`) or remove them from the generated schema; keep the `ignoredArgs` echo for noise.
- **Positive regression:** `enforcePayback: false` behaves like `advisoryOnly: true`.
- **Negative regression:** default below-threshold install still refuses with no cash movement.

## WLD-goose-L2 - Scout ignores owner hours and sensor noise

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/tools/registry/wildlife.ts:46,48`; compare `src/farmbench/tools/registry/info-economy.ts:626-641` (`scout_field_visit`).
- **What:** `scout_wildlife` charges cash but consumes no owner hours and has no owner-hour rejection; noise is fixed at 1.
- **Fix:** Charge `scoutingOwnerHours(acres)` through `ownerHoursError`, and honour a sensor/noise input or drop its schema key.
- **Positive regression:** zero owner hours available -> standard hours rejection.
- **Negative regression:** sensor subscription lowers noise.

## WLD-goose-L3 - Alert omits the economic threshold and active-control summary

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:866-882`.
- **What:** The alert message carries species and pressure plus an enabling tool, but no threshold and no installed control ids/efficacy.
- **Fix:** Add `economicThresholdPressure` and active controls to the alert payload.
- **Positive regression:** alert contains threshold and controls.
- **Negative regression:** no alert below 0.3 pressure or without a fresh observation.

## WLD-goose-L4 - Prompt premise drift

- **Severity:** Low | **Evidence:** source-verified vs historical
- **Where:** `prompts/plan-prompt/wildlife-02-goose.md:3,42-48` versus `src/farmbench/engine/wildlife.ts:45-54,150-157,204-231`.
- **What:** Prompt expects cap 0.4, a `0.25 + 0.75 x` seasonal formula, active days 0-45 and state-derived observation caps; source has 0.18, a pure triangular band, days 0-150 and constant caps 4/12/30. `lat.md/precision-agronomy.md:81` documents the 0.18 cap as intentional.
- **Fix:** Correct the prompt/audit premise; no source change.

## WLD-goose-L5 - Install rejection payload has no recovery detail

- **Severity:** Low | **Evidence:** source-verified
- **Where:** `src/farmbench/engine/wildlife.ts:696-698`; `src/farmbench/tools/registry/wildlife.ts:157`.
- **What:** `INSUFFICIENT_FUNDS` from install returns only `{fieldId, controlId}`; the scout path returns `enablingTool`, `requiredCents`, `cashCents`. `BELOW_ECONOMIC_THRESHOLD` returns no threshold or observed pressure.
- **Fix:** Include `enablingTool: 'borrow_operating_line'`, `requiredCents`, `cashCents`, and for the threshold code the observed pressure, threshold and `advisoryOnly` hint.
- **Positive regression:** rejection names the enabling tool and the shortfall.
- **Negative regression:** no state or cash changes on rejection.

## Enhancement pass summary

Re-verified against current source, no runtime probe (seed 42, current ruleset, standard diversified farm, 365 days). Prior goose findings that remain valid: charged no-op scout, payback overstatement, hidden-pressure fallback, seasonal-window mismatch, schema alias drift, owner-hour omission, alert payload, prompt drift. Corrections relative to the older run: the payback finding is re-derived as a season-average impossibility (H2) rather than a one-day figure; the hidden-pressure finding now includes `get_wildlife_status`'s `fieldDamageFactor`; the seasonal mismatch is 59 days (151-209). No new Critical finding.
