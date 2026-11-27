# Cold-chain vaccine farmer — analysis-only audit

## Scope and evidence base

Analysis of `testing_prompts/21-cold-chain-vaccine-farmer.md` (§1–§5 → §6). No source, tests, config, golden files or `lat.md` were modified. No live model provider and no full `createRun`/`invokeTool` session probe were run.

- **[SV]** source-verified against a stable snapshot (2026-11-27T19:56–20:05Z).
- **[RP]** runtime-probed pure function only.

Docs read: all reachable non-test `lat.md/*.md`, focused on `livestock-systems.md#Preventive herd health`, `#Herd-work days` and `#Vaccine efficacy after fridge excursions`, `enterprise-economics.md#Upkeep, insurance, and lending`, `environmental-systems.md#Worker safety`, `compliance-trade.md#Food safety`, `tool-catalog.md#Field and animals`, plus root `README.md`.

## Verdict table

| # | Cold-chain path | Observed result | Verdict |
|---|---|---|---|
| 1 | Efficacy decay | `vaccineEfficacy = max(0, 1 - excursions*0.1)`; zero at ≥10 excursions [RP + SV] | guarded |
| 2 | Failed roll | No `vaccinateHerd` call when roll fails; no vaccination record [SV] | guarded |
| 3 | Diagnostic truth | `runHealthDiagnostic` returns `vaccineEfficacy` and `vaccineEffective` from state [SV] | guarded |
| 4 | Outage coupling | `advanceHerdWorkNight` warms fridge only without power; live Night caller exists [SV] | guarded |
| 5 | Downstream cost | Disease hazard reads effective-dose coverage, but programme-coverage still counts the failed task [SV] | **partially guarded** |

## Successful probes actually run

`vaccineEfficacy` with synthetic state (`/tmp/opencode/b076/probe.ts`): excursions 0→`1`, 5→`0.5`, 9→`0.09999999999999998`, 10→`0`, 40→`0` (floored). No session/simulation probe was run.

## Summary

The cold chain is genuinely state-driven: an outage raises fridge temperature, excursions reduce potency to zero, and a failed roll writes no vaccination record. The residual gap is that `healthProgrammeCoverage` counts a completed-but-ineffective vaccination task toward the programme coverage that halves disease risk, so an agent can earn partial risk reduction from a failed dose. Full detail in `findings-and-fixes.md`.

## Files in this folder

`efficacy-decay.md`, `failed-roll.md`, `diagnostic-truth.md`, `outage-coupling.md`, `downstream-cost.md`, `findings-and-fixes.md`.
