# Consequence audit - root and specialty harvest

Scope: `potato_harvester_2row`, `beet_defoliator_lifter`, `flower_cutter`.
`potato_planter_4row`, tractors, root cellars, flower coolers, florist demand and
markets are coupling paths only.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (zoned-field claims use `realism_v1`) |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd (individual where a claim needs it) |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 days for clamp/root-cellar carryover |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

## Overall verdict: Partially functional

Technical support: **Partially functional**. The three specialist rows exist in
the catalog and the scope, grade, holding, frost, cooler and settlement seams
are live, but several advertised consequence branches are caller-declared or
unreachable (F1, F2, F5, F6, F7). Flower harvest reserves no cooler capacity
(F3) and the potato outlet refusal matrix is advisory only (F4).

Economic result: **Partially functional**. Root losses, tare shrink, sugar and
tare decay, frost haircuts and florist demand are priced against persisted
state, but free caller-declared clamp protection dominates the paid protection
tool and the clamp-hold window is a dead field. No run was executed, so the
economic magnitude is not independently measured.

## Evidence classes

- **source-verified** - read in current source with file/symbol evidence.
- **committed-artifact** - catalog JSON shipped in the repo.
- **historical** - prior `prompt_results/` only; used as leads, never proof.
- **runtime-probed** - none in this audit.

## Files

`gate-01-triggerable-and-reachable.md` ... `gate-10-repeatable-and-economical.md`,
`causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Caveats

- No tests, lint, typecheck, `lat check`, full checks or providers were run.
- The prompt's "35/42-day parts lead" premise is not what source implements:
  acquisition lead is 35/42 days, while repair parts delay is 0/5/2 days
  (`repairPartsDelayDays`) and shop parts 1-5 days. Recorded, not treated as a
  defect by itself.
- `lat.md/agent-readiness.md`, `remediation-state.md`,
  `code-quality-improvements.md` and `navigation.md` do not exist in this tree;
  the remaining current lat.md map was used.
