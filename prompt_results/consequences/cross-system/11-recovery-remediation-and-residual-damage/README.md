# 11 — Recovery, remediation and residual damage

## Scope

Audits paid, bounded recovery and the residual damage it leaves: existing
consequential state → reachable recovery action → real cost and bounded gain →
residual damage that still governs re-sale price and survives replay and year
rollover. Production, weather and general valuation are coupling paths only.

## Run identity

| Setting | Value |
|---|---|
| Seed | 1 (repeat 2, 3 specified) |
| Ruleset | standard (realism_v1 where extra seams matter) |
| Opening scenario | default |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days (730 for residual, re-sale and year-boundary claims) |

Runtime was **not re-probed**: no minimal fixed-seed public-dispatcher probe was
authorized. All claims are source-derived.

## Evidence classes

- **source-verified** — read in current `src/farmbench/`.
- **committed-artifact** — `lat.md/`, README, CHANGELOG.
- **runtime-probed** — none.
- **historical** — prior `prompt_results/`; not current truth.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Treatment/withdrawal, sprayer
  cleanup isolation, drying/regrade, replant carry-over, cull apportionment,
  disposal compliance, residue NAV caps and exactly-once keys are implemented
  with real callers. The shop repair completion path can return a machine to
  service before its paid condition gain is applied.
- **Economic: partially functional.** Residual grade, hold, residue and
  replacement history mostly price honestly, but partial head removal uses
  rounded (not largest-remainder) apportionment and the deep-compaction residual
  never decays, so multi-season pricing is only partly honest.

## Coverage caveats

- Source read only; no harness run, tests, lint, typecheck or `lat check`.
- Lot/herd/machine ids are seed-derived at runtime and shown symbolically.
- Some peripheral sale outlets were checked through `lienSaleGuard` call sites
  rather than read end-to-end.
- No prior audit output existed for this prompt directory at run time.
