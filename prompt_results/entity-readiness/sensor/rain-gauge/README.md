# Rain gauge (installed sensor) — individual-entity readiness audit

- Prompt: `prompts/plan-prompt/sensor-03-rain-gauge.md`
- Entity: the `rain_gauge` row of `src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG` (tipping-bucket, `field_sensor`, 18,000¢, 1 owner-hour, 80 acres, 1,825 days, 0.72 noise multiplier).
- Evidence frame (chosen and recorded, **not executed**): fixed seed `rain-gauge-audit-2026`, `standard` ruleset, canonical default opening (`src/farmbench/engine/state/opening-scenarios.ts` `seed: ''`), 365-day / 1,460-tick horizon.
- Method: source-first static audit. No `bun test`, no full check chain, no live model provider. **No fixed-seed dispatcher probe was performed; runtime behavior was not re-probed.** Every current claim is labelled **source-verified**; prior-report text is labelled **historical**. Committed artifacts are treated as dated leads only.

## Overall verdict

**Partially functional** — the gauge is a real, priced, field-bound device whose published 0.72 band lowers scouting and intervention noise and is counted once in NAV, but four Medium and three Low gaps remain (divergent moisture/band authorities, an advertised-but-absent `get_sensors` field, two disagreeing public catalogs, a schema alias gap, an invariant gap, and undemonstrated economics).

- **Technical support:** core loop present and live from registry through Night/NAV; incomplete on authority coherence and validation surface.
- **Economic result:** not established. No fixed-seed 365-day run was performed, so viability is not claimed.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | F-01 (RG-01), F-02 (RG-02), F-03 (RG-06), F-04 (new) |
| Low | 3 | F-05 (RG-05), F-06 (RG-09), F-07 (RG-10) |

## Documents

- [stages.md](stages.md) — index of the five entity-specific stages with verdicts.
- [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md)
- [stage-2-install-and-binding.md](stage-2-install-and-binding.md)
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, regression scenarios, and **Resolved since prior audit**.
- [verification.md](verification.md) — evidence classes, files inspected, limits.
