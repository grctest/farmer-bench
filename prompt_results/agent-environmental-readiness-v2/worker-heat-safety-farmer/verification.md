# Verification

Re-verified 2026-12-29 against the current `src/` and `lat.md/` tree. Fixed seed `"1"`.
Two evidence classes are recorded: `source-verified` (anchor/symbol resolution and
code reading) and `runtime-probed` (dispatcher runs recorded in `probes/`).

## Source symbol anchors

Occurrence count = all identifier matches in `src/`.

| Anchor | File | Symbol exists | Exported | Occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | yes | yes | yes | 6 |
| `src/farmbench/engine/safety-system.ts#ergonomicInjuryRate` | yes | yes | yes | 5 |
| `src/farmbench/engine/safety-system.ts#safetyIncidentRate` | yes | yes | yes | 4 |
| `src/farmbench/engine/safety-system.ts#HEAT_STRESS_TEMP_C` | yes | yes | yes | 7 |
| `src/farmbench/engine/safety-system.ts#ERGONOMIC_HOURS_THRESHOLD` | yes | yes | yes | 2 |
| `src/farmbench/engine/safety-system.ts#workerStrainExposure` | yes | yes | yes | 5 |
| `src/farmbench/engine/safety.ts#evaluateWorkSafety` | yes | yes | yes | 11 |
| `src/farmbench/engine/safety.ts#certifiedRateMultiplier` | yes | yes | yes | 5 |
| `src/farmbench/engine/safety.ts#recordSafetyIncident` | yes | yes | yes | 4 |
| `src/farmbench/engine/safety.ts#SAFETY_CERTIFICATIONS` | yes | yes | yes | 10 |
| `src/farmbench/engine/safety.ts#SAFETY_INCIDENT_COST_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/safety.ts#safetyInspectionDue` | yes | yes | yes | **1** (declaration only) |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 97 |
| `src/farmbench/engine/weather.ts#weatherForRunDay` | yes | yes | yes | 80 |
| `src/farmbench/engine/weather.ts#weatherForStateRead` | yes | yes | yes | 30 |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | yes | 2 |
| `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/labour-compliance.ts#buyPPE` | yes | yes | yes | 3 |
| `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS` | yes | yes | yes | 2 |
| `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` | yes | yes | yes | 2 |

Zero-caller anchors in `src/`: 1 (`safetyInspectionDue`, exercised only by tests —
see finding F8).

## Source files cited

Present in the current tree:

- `src/farmbench/engine/safety-system.ts`
- `src/farmbench/engine/safety.ts`
- `src/farmbench/engine/labor-system.ts`
- `src/farmbench/engine/weather.ts`
- `src/farmbench/engine/labour-compliance.ts`
- `src/farmbench/engine/workforce.ts`
- `src/farmbench/engine/delegation.ts`
- `src/farmbench/engine/infrastructure-assets.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/wellbeing-system.ts`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/tools/registry/labor.ts`
- `src/farmbench/tools/registry/compliance.ts`
- `src/farmbench/tools/registry/workforce.ts`
- `src/farmbench/tools/registry-work-order-activation.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/environmental-systems.md#Worker safety` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/weather.md#Work windows` | yes |
| `lat.md/compliance-trade.md#Employment compliance and PPE` | yes |
| `lat.md/community-welfare.md#Owner work capacity` | yes |
| `lat.md/tool-catalog.md#Machinery and labor` | yes |

## Runtime probes (fixed seed "1")

| Probe | Command | Output | Exit |
|---|---|---|---|
| Orientation + heat | `bun prompt_results/.../probes/probe-orientation-heat.seed1.ts` | `probe-orientation-heat.seed1.out` | 0 |
| Strain + mitigation | `bun prompt_results/.../probes/probe-strain-mitigation.seed1.ts` | `probe-strain-mitigation.seed1.out` | 0 |
| Assignment gate + incident | `bun prompt_results/.../probes/probe-assignment-gate.seed1.ts` | `probe-assignment-gate.seed1.out` | 0 |
| Hot week outcome | `bun prompt_results/.../probes/probe-hot-week.seed1.ts` | `probe-hot-week.seed1.out` | 0 |

Key recorded values:

- 25 days above 32 °C in seed 1; hottest 41 °C (day 143, heat factor 1.72).
- Day 96: `dailyWeather` 27.9 °C vs regime-aware 38.4 °C; `get_safety_status`
  heat factor 1.512 vs `get_worker_exposure` 1.0.
- `ergonomicInjuryRate` certified ratio 0.75 vs `safetyIncidentRate` certified ratio
  0.5 (`certifiedRateMultiplier(true) = 0.5`).
- PPE clamp: 0.05 and 0.2 both → 0.2; 1 and 1.5 both → 1.
- Uncertified till activation → `REGULATORY_BLOCK`; after certification, no PPE →
  `PPE_REQUIRED` with `ignoredArgs: { ppe: 'gloves' }`; after `buy_ppe` → `OK`.
- `recordSafetyIncident`: incidents 0 → 1, cash −5,000 c, ledger posting
  `Safety incident: heat_stress`, `SAFETY_INCIDENT` notice, `get_safety_status`
  hazards 1.
- Hot week (days 145–151): 0 incidents, 0 `WORKER_INJURY`, cash −208,981 c,
  days blocked by `SMOKE_RESTRICTED`/`LIGHTNING_WINDOW` on 4 of 7 days.
- Draw reachability: maximum hazard rates 0.0002408 (incident at 41 °C) and 0.000384
  (ergonomic at 18 h); zero days across W-1..W-4 where a max-hazard draw would fire.

## Summary

- Anchors checked: 20; missing: 0; zero-caller in `src/`: 1 (`safetyInspectionDue`).
- Files cited: 15; missing: 0.
- lat.md references: 6; unresolved: 0.
- Probes run: 4; failures: 0.


## Implementation verification (2026-12-30)

Targeted post-fix checks (full suites were intentionally not run):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/worker-heat-safety-readiness.test.ts` | 7 pass, 0 fail (19 expects) — F1–F8 and stage-2 heat evidence |
| `bun test tests/unit/engine/safety-waste-depth.test.ts tests/unit/runner/observe-status-tools.test.ts tests/unit/engine/summer-heat-spike-readiness.test.ts tests/unit/engine/labour-compliance-safety.test.ts tests/unit/engine/equipment-labour-input-safety-wellbeing.test.ts tests/unit/v6-livestock-physiology.test.ts` | 50 pass, 0 fail (236 expects) |
| `bun test tests/unit/engine/worker-heat-safety-readiness.test.ts tests/unit/runner/observe-status-tools.test.ts` | 17 pass, 0 fail (53 expects) |
| `bunx biome check --write <8 touched files>` | no errors; 5 pre-existing warnings |

Observed unrelated pre-existing failures when running the wider
`chunk-t11-market.test.ts` and `v6-workforce-compliance.test.ts` files:
`set_labour_reserve` returns `VALIDATION_ERROR` (so the T11 reserve/bond tests fail
on the unchanged tool) and `hire_worker`/apiary gate assertions fail. These are not
caused by this change set; the T11 Night-injury hook itself reached the injury
notice/comp-claim path in that run.

Intentional behavior/value changes recorded (no goldens regenerated):

- Night injury base rate changed from `0.0002` to `0.01` (`NIGHT_INJURY_BASE_RATE`).
- `ergonomicInjuryRate` certified multiplier changed from `0.75` to `0.5`.
- `workerStrainExposure` now reports worked hours (0 when idle) instead of the
  scheduled `shiftHours`.
- `get_safety_status` payload gains `incidents`, `certificationCoverage` and
  `enablingTools`; `get_worker_exposure` heat factor now uses regime-aware weather.
