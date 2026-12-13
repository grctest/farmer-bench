# Consequence audit - livestock feed and milking equipment

Scope: `tmr_mixer`, `milking_parlor`, `bulk_tank`. Ration, dairy, herd-health,
milk-market and finance systems are coupling paths.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard (`realism_v1` only where its extra seams matter) |
| Opening scenario | standard diversified farm (opening herd `H-001` is `layer`) |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days; 730 for carryover |
| Runtime | **not re-probed** |

## Overall verdict: Partially functional

Technical support: **Partially functional**. TMR mixing, ration evaluation,
feed hazard, dairy collect, parlor capacity, tank cooling/dump, SCC/mastitis,
milk outlet gating, calibration consequences and repair paths are live. The
three assets are absent from the opening fleet and must be purchased; a dairy
herd must be established through the bootstrap path. Remaining gaps are the
dual tank-capacity authority (F1), mixing without a bound tractor/operator (F2),
a display-only liner-hours counter (F3) and parlor selection ignoring the herd
binding (F4).

Economic result: **Partially functional**. Milk grade/SCC/spoilage/dump and
machine repair/valuation settle from persisted truth; no run was executed, so
the magnitudes are not independently measured.

## Evidence classes

source-verified (all findings), committed-artifact (catalog rows),
historical (prior run only as a lead), runtime-probed (none).

## Prior-run correction

The prior audit cited an `attach_tank` action; the current public action is
`manage_dairy action=bind_tank` (`tools/registry/animal-care.ts:1932+`).

## Files

`gate-01..10`, `causal-chain-matrix.md`, `findings-and-fixes.md`,
`verification.md`.

## Caveats

No tests, lint, typecheck, `lat check`, full checks or providers. The named
implementation-map docs `agent-readiness.md`, `remediation-state.md`,
`code-quality-improvements.md` and `navigation.md` are absent from this tree.
