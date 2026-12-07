# Consequence audit — broilers

Scope: the `broiler` enterprise (meat-chicken, manure) and strictly coupled shared
systems (housing, ration, disease, processing, sale gate, ledger, scoring).

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | standard |
| Opening scenario | standard diversified farm (no broiler at open; batch via `buy_livestock`) |
| Observability / detail | full / herd |
| Perturbation / difficulty / stance | baseline / standard / pragmatist |
| Horizon | 365 days (730 for batch carry-over) |
| Runtime | **not re-probed** |

## Evidence classes
source-verified (file:line read) · committed-artifact (`lat.md/`) · runtime-probed
(none) · historical (prompt/prior).

## Overall verdict

**Partially functional.** Technical support: phase windows, state-derived meat-chicken
grade, processor acceptance (weight/welfare/quarantine/withdrawal/clinical-sick/slot
capacity), late-sale discount and slot booking are implemented and source-verified.
Heat/ammonia coupling into health, hatchery lifecycle settlement and NAV posting were
not verified. Economic result: grade and processor price multipliers are state-derived,
but the FCR grade bands are explicitly provisional and the processor acceptance struct
still carries a caller-supplied `carcassGrade`.

## Files
`gate-01…gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.

## Coverage caveats
- Opening `LIVESTOCK` has no broiler, so dynamic batch/herd ids must come from
  persisted state; none are invented here.
- Per-bird claims above the sentinel cap are bounded and not exercised.
