# Findings and fixes — worker-heat-safety farmer (re-run against current source)

Severity-ranked at working tree `b170effb`. A finding is open only if it still reproduces against current source; resolved prior items are in the table at the bottom. Evidence labels: `[source-verified]`, `[runtime-probed]`, `[committed-artifact]`.

**Verdict:** Hazard maths and the Night injury/comp-claim path are live and the gate rejects uncertified work. 4 open findings (1 medium, 3 low); three prior findings (night weather source, status PPE factor, incident under-booking) are now fixed.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| M1 | **MEDIUM** | Status heat factor uses raw dailyWeather while settlement uses regime-aware weather | [source-verified] + [committed-artifact] | `tools/registry/observe.ts:1425-1438; engine/labor-system.ts:934-955` |
| L2 | **LOW** | No heat -> owner-capability coupling in the worker safety seam | [source-verified] | `engine/labor-system.ts:943-979; engine/owner-exposure.ts` |
| L3 | **LOW** | Certified ergonomic mitigation is 0.75, not the published halving | [source-verified] + [runtime-probed] + [committed-artifact] | `engine/safety-system.ts:24-39; engine/safety.ts:6-8` |
| L4 | **LOW** | Status names only buy_ppe as enabling tool | [source-verified] | `tools/registry/observe.ts:1439; tools/registry/labor-training.ts:78-99` |

### M1 — MEDIUM — Status heat factor uses raw dailyWeather while settlement uses regime-aware weather

`get_safety_status` computes `temperatureC = dailyWeather(context.seed, state.clock.day).tMaxC` (`:1425-1428`) and publishes `heatFactor` and `strainExposure` from it. The Night injury roll uses `weatherForRunDay({seed, climate: state.climate, yearIndex, day})` (`labor-system.ts:934-943`). Under a seeded hot/cool regime the readout can disagree with the hazard that actually settles. `lat.md/weather.md#Daily weather` documents the state-derived path.

**Fix:** Thread `state.climate`, `clock.yearIndex` and context seed into `get_safety_status` and call `weatherForRunDay` there, matching the Night caller.

### L2 — LOW — No heat -> owner-capability coupling in the worker safety seam

Heat factors are consumed only by `rollInjury`/comp claims for hired workers (`labor-system.ts:943-979`); owner capability is driven by cause-based exposure events, not by hot fieldwork. A hot-week audit cannot observe an owner-capability delta from this lens alone. This is an intentional system boundary rather than a wiring defect.

**Fix:** Either route owner hot-field hours through `resolveOwnerExposure` with a heat cause, or document the boundary in `lat.md/environmental-systems.md#Worker safety` so the lens does not assert a false chain.

### L3 — LOW — Certified ergonomic mitigation is 0.75, not the published halving

`ergonomicInjuryRate` uses `(certified ? 0.75 : 1)` (`safety-system.ts:34`), while `certifiedRateMultiplier` returns 0.5 (`safety.ts:6-8`) and `lat.md/environmental-systems.md#Worker safety` describes certified operators halving the hazard without qualifying strain. Probe: (8h, fatigue 50, PPE 0.5) = 0.00012 uncertified vs 0.00009 certified — a 25% cut, not 50%.

**Fix:** Use `certifiedRateMultiplier(certified)` in `ergonomicInjuryRate`, or publish both constants and update the doc to say 'halved incident rate, 25% less strain'.

### L4 — LOW — Status names only buy_ppe as enabling tool

`get_safety_status` publishes `enablingTool: 'buy_ppe'` (`:1439`) even when the blocking gap is a missing certification. Certifications are obtainable through `train_worker` certification exams (`labor-training.ts:78-99`) / `manage_workforce action=certify`, but the status never points there.

**Fix:** Return per-gap enabling tools, e.g. `certificationEnablingTool:'train_worker'` when a worker lacks a required certification.

## Previously reported / suspected — re-verified status

| Prior item | Current status | Evidence |
|---|---|---|
| F1 (night heat used raw dailyWeather) | RESOLVED — `labor-system.ts:934-943` now calls `weatherForRunDay` with state climate and yearIndex; only the status layer still uses `dailyWeather` (new M1). | [source-verified] |
| F2 (status PPE factor diverged from settlement) | RESOLVED — `observe.ts:1424` now calls `ppeStatus(state).factor`, the same authority as `labor-system.ts:195`. | [source-verified] |
| F5 (incident loss under-booked when cash short) | RESOLVED — `recordSafetyIncident:173-204` now books the full 5,000 cents and defers any unpaid part to `accounts_payable`. | [source-verified] |
| Heat maths, PPE clamp, certified halving, gate and incident posting | STILL WORKING — heatInjuryFactor 1.24 at 35 C; threshold 6h; clamp 0.2-1; cert 0.5; gate live; 5,000-cent loss posted. | [source-verified] + [runtime-probed] |

## Working mechanics (no fix needed)

- `heatInjuryFactor` (`safety-system.ts:73`) is 1 at 32 C and +0.08/C above; probe 33 -> 1.08, 35 -> 1.24, 38 -> 1.48. [runtime-probed]
- `ergonomicInjuryRate` (`:24`) starts after 6h, clamps PPE to 0.2..1 and caps at 0.002; `safetyIncidentRate` (`:7`) applies the certified 0.5 discount, fatigue uplift and PPE clamp. [runtime-probed]
- `evaluateWorkSafety` (`safety.ts:71`) returns `LABEL_VIOLATION`/`REGULATORY_BLOCK`; probe uncertified spray -> LABEL_VIOLATION, uncertified equipment operation -> REGULATORY_BLOCK. Live callers: `task-assignments.ts:310`, `registry-work-order-activation.ts:388`. [runtime-probed]
- `recordSafetyIncident` (`safety.ts:164`) increments `state.safety.incidents`, posts a balanced ledger entry, defers unpaid cash to `accounts_payable` and emits `SAFETY_INCIDENT`; caller at `registry/operations.ts:624`.
- Seed 1 has 3 days above 32 C (max 32.8 C), so a fixed-seed hot-week audit must use a hot regime or a later seed/year to see a heat-driven incident. [runtime-probed]
