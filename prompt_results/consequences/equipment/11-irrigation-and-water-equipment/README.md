# Consequence audit - irrigation and water equipment

Scope: `irrigation_pivot` (machine), `water_system` (scenario structure),
`well`/`pump` (infrastructure asset kinds). Crops, livestock, dairy, energy,
neighbours and finance are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` for zone/grid water drift) |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 for carryover |
| Runtime | **not re-probed** |

## Overall verdict: Partially functional

Technical support: **Partially functional**. Irrigation feasibility, permit
and well-capacity gates, energy pricing, stage weighting, pivot uniformity,
winterisation/burst, pump-dependent order gating, runoff stamps, stock water
and pivot fire exposure are implemented and reachable. The drought outlet gate
is advisory only at every outlet (F1), a free pivot-uniformity writer remains
(F2), and the Night burst bill has no funds guard (F3).

Economic result: **Partially functional**. Water, energy, repairs and crop
effects settle through the ledger, but a drought-damaged lot can still sell at
the undocked price, so economic refusal is not fully realized.

## Evidence classes

source-verified (findings), committed-artifact (catalog/scenario rows),
historical (prior 11 run as a lead), runtime-probed (none).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers. The named
implementation-map docs `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent from this tree.
