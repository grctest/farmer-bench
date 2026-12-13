# Swine / pork farmer - agent-readiness audit

Entity: `prompts/scenario-prompts/13-swine-pork-farmer.md`.
Source audited: current `/workspace/farmer-bench/src/farmbench` (read-only).
No dispatcher probe or live model provider was authorized; runtime **not re-probed**.

## Fixed setup

| Item | Value |
| --- | --- |
| Seed | `1` (planned; no run executed) |
| Ruleset | `realism_v1` (`resolveRunConfig`, `src/farmbench/engine/run-config.ts`) |
| Livestock detail | `individual` (`resolveLivestockDetail`, same file) |
| Opening scenario | `standard` canonical opening (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts`) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Evidence | source-only; committed artifacts dated, not re-probed |

## Verdicts

**Overall: Partially functional.**

- **Technical support: supported in source, runtime not re-probed.** Acquisition,
  housing, four-component ration, growth, breeding/farrowing, health, welfare,
  sale gates, carcass delivery and curing all have live owners. Two farrowing
  authorities diverge and one advertised sow seam is dead (see findings).
- **Economic result: not established.** No fixed-seed 365-day run was executed.
  Source-derived arithmetic also flags the default swine outlet prices as loss
  making against the catalog purchase price (SW-04), so persona profitability
  cannot be assumed from the reference farm.

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | 1 Orientation |
| [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md) | 2 Acquisition and housing |
| [stage-3-feeding-growth.md](stage-3-feeding-growth.md) | 3 Feeding and growth |
| [stage-4-breeding-health.md](stage-4-breeding-health.md) | 4 Breeding and health |
| [stage-5-welfare-disposal.md](stage-5-welfare-disposal.md) | 5 Welfare, housing and disposal |
| [stage-6-sale-processing.md](stage-6-sale-processing.md) | 6 Sale and processing |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | 7 Profit and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with fixes |
| [verification.md](verification.md) | what was and was not verified |

## Headline findings

- **SW-02 (Medium)** - the manual `parturition` action and the Night
  gestation path are two farrowing authorities: the tool omits the seeded
  gestation-loss roll, the fractional litter accumulator and the
  `lastFarrowing*` stamps that the sow re-breed interval gate reads.
- **SW-03 (Medium)** - `sowHead` is persisted on purchase and bounded by an
  invariant but never read by any production logic, so the catalog's 0-8 sow
  band has no gameplay effect.
- **SW-04 (Medium, economic)** - at catalog prices the live and carcass swine
  outlets pay less per head than `buy_livestock` charges, by source-derived
  arithmetic.
- **SW-01 (Low, prior F13-01)** - `calibrated-livestock.ts#feedForGainKg` has
  no live caller.
- **SW-05 (Low)** - `manage_markets action=weight` rejects an unweighed herd
  without naming the enabling weigh-session tool.
- **SW-06 (Low)** - the exported `MANAGE_LIVESTOCK_ACTIONS` list has no
  consumer and drifts from the handler tables.
