# Consequence audit — sprayers and application

Fresh source-first audit of `sprayer_self_propelled` and `sprayer_pull_60ft`,
following application from the public tool through label/hygiene gates, crop and
neighbour effects, recovery, refusal, ledger and NAV.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]: `sprayer_pull_60ft` condition 60 in the opening fleet; self-propelled not owned |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for carryover/year-boundary claims |
| Runtime | **not re-probed**: no dispatcher probe authorized; no tests/lint/typecheck/`lat check`/providers (batch RULES) |

## Evidence classes

**source-verified**, **committed-artifact** (catalog/`lat.md`), **runtime-probed**
(none), **historical** (prior reports only).

## Overall verdict

**Partially functional.**

- **Technical support:** label checks, REI/PHI stamps, drift complaints, spray
  efficacy, resistance, residue changeover, rinsate disposal, pollinator notice,
  storage efficacy, calibration debits, wear/breakdown/repair and sale are wired.
  The uniform residue refusal is not consumed by any outlet, and the boom-spill
  seam has no writer.
- **Economic support:** calibration and cleanout are cheap, bounded upkeep; the
  main leak is the shared service full-heal and the unenforced residue gate at
  sale.

## Caveats

- Hygiene is opt-in: an unregistered sprayer records no residue and skips the
  changeover gate (prior FB-EQ03-01, still open).
- The pull sprayer is tractor-fed (no fuel tank); the self-propelled unit has a
  400 L tank and T3 qualification with a 35-day lead time.
- Prior run replaced; its findings re-adjudicated in `findings-and-fixes.md`.
