# Findings and fixes — greenhouse-climate-ipm farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** Loop works end to end: modes mutate state and charge energy on the shared Night pass, outside RH is blended, scouting is seeded-noisy, beneficials suppress disease and heat nights reach crop quality. 5 open findings (2 medium, 3 low); none of the five prior findings were fixed.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Night climate energy silently fails open when cash is short | [source-verified] | `engine/greenhouse-climate.ts:291-311,371-379` |
| M2 | **MEDIUM** | No paired counterfactual lens for climate/IPM management | [source-verified] + [committed-artifact] | `runner/lifecycle-drivers-environmental.ts; docs/reference/scripted-year-baseline.json` |
| L3 | **LOW** | Scouting writes a sticky count even when its charge is skipped | [source-verified] | `engine/greenhouse-climate.ts:434-450` |
| L4 | **LOW** | Status understates settlement disease risk and drops alert detail | [source-verified] + [runtime-probed] | `tools/registry/greenhouse.ts:206-226; engine/agronomy.ts:1156; engine/greenhouse-climate.ts:246` |
| L5 | **LOW** | Structure prerequisite and 0.4%/night fault risk are opaque to the agent | [source-verified] + [runtime-probed] | `engine/greenhouse-climate.ts:90-118,34; tools/registry/greenhouse.ts:46-47` |

### M1 — MEDIUM — Night climate energy silently fails open when cash is short

`chargeGreenhouseEnergy` returns state unchanged when `state.finance.cashCents < energyCents` (`:297-298`), with no notice or alert. `advanceGreenhouseNight` still drifts humidity and accrues degree-hours (`:382-387`), so a broke farm runs vent/heat/closed for free while the agent sees no warning.

**Fix:** Emit a `GREENHOUSE_ENERGY_UNPAID` notice and a `greenhouse:energy:<fieldId>` alert with `enablingTool` when the cash guard skips the charge; keep the charge idempotent per ordinal.

### M2 — MEDIUM — No paired counterfactual lens for climate/IPM management

No `greenhouse-climate-ipm-farmer` lens exists in `runner/lifecycle-drivers-environmental.ts`, and the name is absent from the published baseline JSON. Season-level reward for vent + beneficials versus a humid/overheated structure is therefore unproven even though all mechanics are live.

**Fix:** Add a cropLens on crop quality/NAV with paired careful (vent + timely beneficials, dry humidity) vs humid/overheated arms at the same seed.

### L3 — LOW — Scouting writes a sticky count even when its charge is skipped

`scoutGreenhouse` charges through `chargeGreenhouseEnergy` but always returns `ok: true`, writes `stickyCount` and reports `costCents: 0` when the cash guard skipped the 1,000-cent charge. The agent gets a free paid-style read.

**Fix:** Return `INSUFFICIENT_FUNDS` from `scoutGreenhouse` when the charge cannot be posted.

### L4 — LOW — Status understates settlement disease risk and drops alert detail

Status publishes only `greenhouseDiseaseFactorForDay` (`:206-213`), omitting the heat-night term from `greenhouseSettlementDiseaseFactor` that actually multiplies crop quality at `agronomy.ts:1156`. Probe at day 10: humidity factor 1.289 vs settlement factor 1.539 for a heat-night seam. Alerts are mapped to ids only (`:226`); full messages/severity/enablingTool exist in observation (`observe-views.ts:2684`).

**Fix:** Publish both `diseaseFactor` and `settlementDiseaseFactor` in status and return `{id,message,severity,enablingTool}` alert objects.

### L5 — LOW — Structure prerequisite and 0.4%/night fault risk are opaque to the agent

`enableGreenhouseClimate` rejects a field without `field.protectedStructure` as `PREREQUISITE` (`:97-99`) with no `enablingTool`; `build_structure` is the real tool (`registry/structures.ts:305`). Status shows a fault only after it lands, not the seeded `GREENHOUSE_FAULT_CHANCE_PER_NIGHT = 0.004` risk.

**Fix:** Add `enablingTool:'build_structure'` on the prerequisite result and a `faultRiskPctPerNight` status field from the exported constant.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| 5 prior findings (energy fail-open, no lens, scout fail-open, status factor, opaque prerequisite) | STILL OPEN — all reproduce against current source; line numbers shifted but behavior unchanged. | All [source-verified]; L4 also [runtime-probed]. |
| Shared Night caller and owner-only farms | WORKING — `labor-system.ts:698` calls `advanceGreenhouseNight` in the shared night pass. | [source-verified] |
| Weather-blended humidity and settlement factor | WORKING — `advanceGreenhouseNight:349-370`, `greenhouseDiseaseFactorForDay:215-235`, `agronomy.ts:1154-1160`. | [source-verified] + [runtime-probed] |

## Working mechanics (no fix needed)

- `enableGreenhouseClimate` (`:90`) and `setGreenhouseClimate` (`:148`) mutate the field seam with real validation; forged mode/humidity values cannot enter — `setGreenhouseClimate` validates mode and 2..40 C / 30..95% bounds (`:157-182`).
- `advanceGreenhouseNight` (`:313`) charges `CLIMATE_ENERGY_CENTS` (400/2400/800) times a weather demand multiplier, drifts humidity toward setpoint and outside RH, and accrues warm degree-hours; faults are seeded and serviceable (`serviceGreenhouseClimate:480`).
- Probe: day 10 `dailyWeather('1',10)` RH 74.8; humidity 85 closed -> factor 1.289, vent -> 1.171, heat-night settlement -> 1.539; three beneficial releases cut a 1.350 factor to 1.000. [runtime-probed]
- `scoutGreenhouse` produces bounded noisy counts with a 3-day cooldown; `releaseGreenhouseBeneficials` is paid through the shared beneficials path and capped; `greenhouseAlerts` raises high-count and fault alerts with enabling tools (`:535`).
