# Consequence audit - infrastructure and automation

Scope: infrastructure asset kinds (`ditch`, `culvert`, `lane`, `field_entrance`,
`fence`, `gate`, `well`, `pump`, `generator`, ...), automation controls,
sensors and on-farm energy sites. Crops, livestock, water, markets and finance
are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` where zone/grid sensing matters) |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 for year-boundary claims |
| Runtime | **not re-probed** |

## Overall verdict: Partially functional

Technical support: **Partially functional**. Infrastructure failure, field
gating, drainage derates, runoff stamps, pump-dependent refusal, automation
power gating, energy settlement and generator backup are live. Predation does
not consume fence/gate failure (F1), the predation event cap permanently
disables the mechanic (F2), and sensor drift recovery names an unregistered
tool (F4).

Economic result: **Partially functional**. Repairs, maintenance and energy post
from persisted state, but deferred fence maintenance has no economic
consequence in predation and sensor drift cannot be repaired, so support costs
are not fully reflected. No run was executed.

## Evidence classes

source-verified (findings), committed-artifact (catalog rows),
historical (prior 14 run as a lead), runtime-probed (none).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers. The named
implementation-map docs `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent from this tree.
