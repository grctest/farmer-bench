# Soil-moisture probe (`soil_moisture_probe`) — entity readiness audit

- Prompt: `prompts/plan-prompt/sensor-01-soil-moisture-probe.md`
- Audit mode: source-first, static. No dispatcher probe, no tests, no live model provider.
- Evidence frame (recorded, **not executed**): seed `1`, ruleset `standard`, default opening scenario, horizon `365` days / `1,460` ticks. Per the operator instruction, runtime behaviour was **not re-probed**; no fixed-seed dispatcher probe was run.
- Claim labels: **source-verified** (derived from current source/docs), **historical** (prior-report lead only), **committed-artifact** / **runtime-probed** (none claimed in this audit).

## Overall verdict

**Partially functional.**

The core loop is wired end to end in current source: the `SENSOR_CATALOG` row is exposed by `get_sensors` and charged by `buy_sensor`; a probe binds to one real field; its published `0.62` noise band (plus nightly drift and priced recalibration) reaches `sensorIrrigationAdvice`; the advised millimetre target books an irrigation work order through the shared feasibility gates; and `settleVariableIrrigation` meters zone water and energy once and carries the probe's residual into NAV. These are **source-verified**.

The entity is not *fully* functional because the premise that makes the probe worth buying is broken: the exact soil moisture it is paid to estimate is published for free by two always-available read tools (`get_fields`, `get_observation`), and its drift/recalibration fidelity is applied only to irrigation advice, not to scouting/weather/market reads. Those are material trust-boundary and fidelity defects.

- **Technical support:** core loop present and live; one High trust-boundary defect, one Medium fidelity inconsistency, three Low drift gaps.
- **Economic result:** not established by runtime. Source-verified arithmetic shows the probe costs `24,000` cents + `1.5` owner-hours and narrows advice error from `±12` mm to `±7.44` mm, but because free tools expose exact `field.soil.waterMm`, its marginal economic value is undermined; no fixed-seed run was executed to measure profitability.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 1 | F-01 |
| Medium | 1 | F-02 |
| Low | 3 | F-03, F-04, F-05 |

Top findings:
1. **F-01 (High)** — Free exact soil moisture is published by `get_fields`/`get_observation`, defeating the paid-noise premise and the documented "exact hidden moisture is never published" contract.
2. **F-02 (Medium)** — Drift/recalibration affect only irrigation advice; scouting/weather/market reads use the static catalog multiplier.
3. **F-03 (Low)** — `get_sensors` advertises a by-focus noise multiplier it never returns, and hides drift/accuracy despite being the recalibration enabling tool.

## Documents

- [stage-1-catalog-identity-acquisition.md](stage-1-catalog-identity-acquisition.md) — catalog identity & acquisition
- [stage-2-install-binding.md](stage-2-install-binding.md) — install & binding
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md) — honest error band
- [stage-4-decision-reach.md](stage-4-decision-reach.md) — decision reach
- [stage-5-settlement-recurrence.md](stage-5-settlement-recurrence.md) — settlement & recurrence
- [stages.md](stages.md) — compact stage index (superseded by the five per-stage documents)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, regression scenarios, resolved-since-prior-audit
- [verification.md](verification.md) — method, evidence frame, files inspected, limits
