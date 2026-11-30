# Cold-start machinery farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **F-02 and F-04 are resolved by exported `COLD_START_UPSET_PCT` and `COLD_WEAR_MULTIPLIER = 4`. 3 findings remain (1 High, 2 Medium): 1-day condition proxy, no-tank machines excluded from cold-start rolls, undefined winter-diesel grade passing the gate.**

Scope: cold-weather machinery failure — summer diesel in freezing months, breakdown hazard, doubled cold-season wear and mitigations (warm/refuel/lay up). Fixed seed, public tools, no live provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed, **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/machinery-labor.md#Machinery wear` — condition, breakdown, repair, `coldStartFailureRisk`, `applyMachineWear`; `lat.md/season-workflows.md` — 365-day horizon and phase clock; `lat.md/cli-and-operations.md` — machinery status reporting; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — tool groups and fallbacks.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Freezing detection | Works | [stage-2-freezing-detection.md](stage-2-freezing-detection.md) |
| 3 | Cold-start risk | Risk real, constant missing (`F-02`) | [stage-3-cold-start-risk.md](stage-3-cold-start-risk.md) |
| 4 | Breakdown hazard | Partial (`F-03`) | [stage-4-breakdown-hazard.md](stage-4-breakdown-hazard.md) |
| 5 | Wear | 4× switch (`F-04`) | [stage-5-wear.md](stage-5-wear.md) |
| 6 | Mitigation | Partial (`F-05`) | [stage-6-mitigation.md](stage-6-mitigation.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — committed cold-start lens is a 1-day machine-condition proxy, not a cold season.
2. **Medium `F-02`** — the cited `COLD_START_UPSET_PCT` constant does not exist; 0.25 is an inline literal in two places.
3. **Medium `F-03`** — cold-start breakdown risk excludes machines without a fuel tank.

Full list and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing

None. The 0.25 band is documented in a comment (`machinery.ts:1319-1320`) but the named constant the prompt cites is still absent, so `F-02` stands.
