# Consequence audit - loaders and attachments

Scope: `skid_loader`, `skid_loader_bucket`, `skid_loader_blade`,
`skid_loader_forks`. Constructed infrastructure assets (ditches, culverts, lanes,
entrances, fences), fields, crops, workers and markets are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` for zoned field access) |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 days for infrastructure persistence |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

## Overall verdict: Partially functional

Technical support: **Partially functional**. Attachment fitting, overload
refusal at configuration, construct condition gain, storm/flood damage,
inspection/repair, fire and spill seams exist. But the loader suitability,
overload wear and tip hazard are computed and echoed, never settled; the
construct order carries no sub-task, so the suitability gate does not run on
the work order; and the booked load is a caller argument.

Economic result: **Partially functional**. Repair costs, asset condition,
crop and structure damage are priced against persisted state, but misuse and
overload have no economic consequence, so a reckless construct is free.

## Evidence classes

source-verified (all findings), committed-artifact (catalog rows),
historical (prior 09 run only as a lead), runtime-probed (none).

## Premises corrected from the prompt

- There is no opening skid loader or attachment in `starting_fleet`
  (`equipment.json:1001+`); every unit is purchased, and a purchased
  attachment gets a generated `machineId` with a stamped fuel tank (F4).
- The prior 09 run existed and its NEW-01 is re-assessed below, not re-asserted.

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers were run. The
`lat.md` documents named by the prompt as the implementation map
(`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`,
`navigation.md`) do not exist in this tree.
