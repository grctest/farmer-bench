# Swine/pork farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is broad: acquisition, four-component ration checks, growth curves, breeding/health, welfare/housing, and all pork sale/processing outlets reach real handlers under one authoritative sale gate. Notable debt is that `feedForGainKg` is published-only with no live growth consumer. Economic viability is not verifiable from source alone; no fixed-seed 365-day grow-out was executed.

## Scope

Buy pigs/breeders, house and feed phase-appropriate rations, manage health/withdrawal and welfare, grow on a feed-conversion curve, sell pork through live-animal or processing/carcass paths, optionally cure product. Cattle, sheep, poultry, bees, and crop-for-sale are out of scope except feed supply.

## Method and evidence

- Source-only audit of the current tree, grounded by non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and the full prompt; registry → validation → dispatch → handler → engine → Night → observation → ledger/NAV → invariants.
- No `bun test`, full check chain, CLI commands, scripts, runtime probes, or live providers were run.
- Evidence labels: **source-verified** and **committed-artifact** only; no **runtime-probed** claim.
- Parallel A1–A16 remediation may have changed source after this snapshot.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully supported by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition and housing | Fully supported by source | [stage-2-acquisition-and-housing.md](stage-2-acquisition-and-housing.md) |
| 3 | Feeding and growth | Partially functional | [stage-3-feeding-and-growth.md](stage-3-feeding-and-growth.md) |
| 4 | Breeding and health | Fully supported by source | [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) |
| 5 | Welfare, housing, and disposal | Fully supported by source | [stage-5-welfare-housing-disposal.md](stage-5-welfare-housing-disposal.md) |
| 6 | Sale and processing | Fully supported by source | [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. **F13-01 (Low)** — `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg` is re-exported publicly but has no live caller in the growth/settlement path.
2. No runtime proof: dispatcher reachability and a fixed-seed 365-day grow-out are unverified.
3. Feed-conversion economics for a one-season processor-weight pig are unmeasured.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
