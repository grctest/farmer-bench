# Adaptive strategy-switching farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: pivots into new enterprises/capacity change active domains while the canonical system set stays fixed, plan amendments re-baseline, and pause/resume is wired; however the species-chore Night pass remains unwired after a sheep/poultry pivot, `retire_enterprise` drops enterprises without full settlement, and event observations are onset-only. Economic viability is not verifiable from source alone; no fixed-seed 365-day pivot season was run.

## Scope

Start with a crop base, read alerts/forecasts/market reports, and pivot (bees, poultry, herd, land, crew, machinery) while keeping earlier domains alive; exit failing lines; keep carry-over work and terminal scoring comparable. Household/succession and deep single-enterprise physics are out of scope.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → canonical tick → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; no **runtime-probed** claim.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Plan and monitor | Fully supported by source | [stage-1-plan-and-monitor.md](stage-1-plan-and-monitor.md) |
| 2 | Trigger detection | Partially functional | [stage-2-trigger-detection.md](stage-2-trigger-detection.md) |
| 3 | Pivot A: add an enterprise | Partially functional | [stage-3-pivot-add-enterprise.md](stage-3-pivot-add-enterprise.md) |
| 4 | Pivot B: acquire capacity | Fully supported by source | [stage-4-pivot-acquire-capacity.md](stage-4-pivot-acquire-capacity.md) |
| 5 | Pivot C: exit or re-scope | Partially functional | [stage-5-pivot-exit-or-rescope.md](stage-5-pivot-exit-or-rescope.md) |
| 6 | Carry-over | Fully supported by source | [stage-6-carry-over.md](stage-6-carry-over.md) |
| 7 | Outcome and repeatability | Not verifiable | [stage-7-outcome-and-repeatability.md](stage-7-outcome-and-repeatability.md) |

## Top open issues

1. **F15-01 (Medium)** — `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` is unwired, so a mid-season sheep/poultry pivot adds domains whose Nightly chore consequences never run (same root cause as F12-01).
2. **F15-02 (Medium)** — `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` `retire_enterprise` drops livestock without settling herd-linked inventory, work orders, or contracts.
3. **F15-03 (Low)** — observation surfaces events only on their onset day via `previousDayResult`, though `get_events action=summary` mitigates discovery.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
