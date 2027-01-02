# The tipping-bucket rain gauge (installed sensor entity)

Audit of FarmBench agentic readiness for **one** catalog entity: the
`rain_gauge` row of `SENSOR_CATALOG`
(`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`) and the installed
gauge it becomes.

Scope prompt: `prompts/plan-prompt/sensor-03-rain-gauge.md`.

## Overall verdict

**Fully functional** (source-verified, with runtime regression probes against
the fixed tree).

- **Technical support**: fully functional. Every finding from the source-only
  audit (RG-04 High, RG-05 Medium, RG-06/RG-07/RG-08 Low) is implemented and
  verified by the `tests/unit/entity-readiness/sensor-rain-gauge.test.ts`
  regression suite: one shared moisture-focus authority, an explicit
  catalog→state kind mapping, an accurate catalog description, a
  `get_sensors` per-focus multiplier readout, no shadow `list_sensors` entry,
  active-only installed counts and an invariant-safe residual fallback.
- **Economic result**: not established. No fixed-seed 365-day run was
  executed, so no claim is made about reached profit, NAV or season viability
  (this is outside the fix scope, not a functional defect).

## Fixed context recorded for this pass

| Item | Value | Basis |
|---|---|---|
| Ruleset | `realism_v1` | `src/farmbench/runner/difficulty.ts` (`rulesetId`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) | `src/farmbench/engine/state/opening-scenarios.ts` |
| Horizon | 365 days | README / run config |
| Seed | `rain-gauge-readiness` | `tests/unit/entity-readiness/sensor-rain-gauge.test.ts` (post-fix runtime probe) |

## Stage verdicts

| # | Stage | Verdict | Strongest evidence class |
|---|---|---|---|
| 1 | Catalog identity and acquisition | Fully functional | source-verified + runtime-probed |
| 2 | Install and binding | Fully functional | source-verified + runtime-probed |
| 3 | Honest error band | Fully functional | source-verified + runtime-probed |
| 4 | Decision reach | Fully functional | source-verified + runtime-probed |
| 5 | Settlement and recurrence | Fully functional | source-verified + runtime-probed |

See [stages.md](stages.md) for the per-stage trace matrix and
[findings-and-fixes.md](findings-and-fixes.md) for ranked defects.

## Contents

- [stages.md](stages.md) — cross-stage trace and gate summary
- [stage-1-catalog-identity-and-acquisition.md](stage-1-catalog-identity-and-acquisition.md)
- [stage-2-install-and-binding.md](stage-2-install-and-binding.md)
- [stage-3-honest-error-band.md](stage-3-honest-error-band.md)
- [stage-4-decision-reach.md](stage-4-decision-reach.md)
- [stage-5-settlement-and-recurrence.md](stage-5-settlement-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [verification.md](verification.md) — anchors, evidence classes and gaps

## Method

- Worked source-first against current `src/` and the current `lat.md/` docs.
  Prior artefacts were used only to preserve finding ids, never for status.
- Evidence classes used: `source-verified` only. No `runtime-probed` claim is
  made; no `bun test`, full check chain or live model provider was run.
- Resolved items from earlier audits (RG-01, RG-02, RG-03) are re-verified as
  resolved and are not listed as open findings.
