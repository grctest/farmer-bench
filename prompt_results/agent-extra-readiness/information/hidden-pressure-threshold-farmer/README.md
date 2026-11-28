# Hidden-pressure-threshold farmer — audit deliverables

**Lens:** hidden wildlife pressure stays unpublished while noisy sightings and economic thresholds drive real treatments.

**Overall verdict:** **PASS WITH CAVEATS** — hidden pressure is private, noise is bounded, and the threshold now enforces purchases when opted in; enforcement is still default-off and there is no pre-treatment recommendation.

This folder is a current-source re-audit. Every claim below was re-verified against `src/` and `lat.md`; gaps resolved by recent source changes are listed as **now-fixed** rather than reported as open findings.

## Stage index

| Stage | Document |
|---|---|
| 1 | [Stream isolation](01-stream-isolation.md) |
| 2 | [Hidden pressure](02-hidden-pressure.md) |
| 3 | [Noisy sightings](03-noisy-sightings.md) |
| 4 | [Economic threshold](04-economic-threshold.md) |
| 5 | [Treatment](05-treatment.md) |
| 6 | [Leak check](06-leak-check.md) |
| 7 | [Determinism](07-determinism.md) |
| 8 | [Evidence and settlement](08-evidence-and-settlement.md) |
| — | [README.md](README.md) |
| — | [findings-and-fixes.md](findings-and-fixes.md) |

## Findings at a glance

| ID | Sev | One-line |
|---|---|---|
| H1 | Medium | `enforcePayback` opt-in; default install buys negative-payback control |
| H2 | Medium | `get_wildlife_status` has no pre-treatment recommendation |
| H3 | Low | Phase/reachability friction; stale shipped probe imports (removed this re-audit) |

## Now-fixed (were open in the prior audit)

- **Stale F1 (economic threshold advisory-only) — fixed with caveat:** `install_wildlife_control` now forwards `enforcePayback` to `requireEconomicPayback` (`tools/registry/wildlife.ts:117-123`); runtime-probed: `enforcePayback=true` → `BELOW_ECONOMIC_THRESHOLD`, default → `OK` with `economicPaybackAdvisoryOnly:true`. Residual: H1.
- **Stale leak/risk findings — pass:** `wildlifePressure` has no tool caller; observations are noisy and bounded; `RNG_STREAMS` includes `wildlife`.
- **Stale broken probe imports — removed:** stale `probes/` was deleted; current evidence is inline in this folder.

## Evidence convention

Evidence labels: **source-verified** = direct file/symbol read plus live-caller chain on current source; **runtime-probed** = fixed-seed `--seed 1` probe executed this session (see `evidence/probe-log.md`); **committed-artifact** = design contract from committed `lat.md`/`README.md`/source definitions.
