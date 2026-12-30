# The tipping-bucket rain gauge (installed sensor entity)

Audit of FarmBench agentic readiness for **one** catalog entity: the
`rain_gauge` row of `SENSOR_CATALOG`
(`src/farmbench/engine/info-sensors.ts#SENSOR_CATALOG`) and the installed
gauge it becomes.

Scope prompt: `prompts/plan-prompt/sensor-03-rain-gauge.md`.

## Overall verdict

**Partially functional** (source-only re-derivation).

- **Technical support**: partially functional. The core purchase → install →
  noise-band → decision → NAV path is wired and source-verified, but two
  advertised agent surfaces disagree with the handler that serves them and
  moisture scope has three conflicting authorities.
- **Economic result**: not established. No fixed-seed dispatcher run was
  executed, so no claim is made about reached profit, NAV or season viability.

## Fixed context recorded for this pass

| Item | Value | Basis |
|---|---|---|
| Ruleset | `realism_v1` | `src/farmbench/runner/difficulty.ts` (`rulesetId`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) | `src/farmbench/engine/state/opening-scenarios.ts` |
| Horizon | 365 days | README / run config |
| Seed | not used — no runtime probe executed | (a fixed seed would be recorded here for any future probe) |

## Stage verdicts

| # | Stage | Verdict | Strongest evidence class |
|---|---|---|---|
| 1 | Catalog identity and acquisition | Partially functional | source-verified |
| 2 | Install and binding | Fully functional (source-verified) | source-verified |
| 3 | Honest error band | Partially functional | source-verified |
| 4 | Decision reach | Partially functional | source-verified |
| 5 | Settlement and recurrence | Fully functional (source-verified) | source-verified |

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
