# Swine/pork farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support: Swine acquisition, four-component ration feeding, growth-curve reading, breeding/colostrum/treatment, welfare, value-added curing and every pork sale outlet reach real handlers and a single authoritative sale gate. The only verified defect is that the published FCR helper is advisory-only with no live caller.

Economic viability: Not verifiable from source alone. No fixed-seed 365-day feed-conversion margin to processor weight was measured; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: --seed 1 (persona parameter recorded; dispatcher run NOT executed)
- Ruleset: standard; livestock detail: herd; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. Nothing is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
- Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Scope

Hogs raised for pork, feed conversion and optional curing. Cattle, sheep, poultry, bees and crop-for-sale are out of scope except feed supply.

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
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Acquisition and housing | Fully functional by source | [stage-2-acquisition-and-housing.md](stage-2-acquisition-and-housing.md) |
| 3 | Feeding and growth | Partially functional | [stage-3-feeding-and-growth.md](stage-3-feeding-and-growth.md) |
| 4 | Breeding and health | Fully functional by source | [stage-4-breeding-and-health.md](stage-4-breeding-and-health.md) |
| 5 | Welfare, housing and disposal | Fully functional by source | [stage-5-welfare-housing-and-disposal.md](stage-5-welfare-housing-and-disposal.md) |
| 6 | Sale and processing | Fully functional by source | [stage-6-sale-and-processing.md](stage-6-sale-and-processing.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

1. F13-01 (**Low**) — The published FCR helper `feedForGainKg` has no live caller. Ration completeness, heat intake and bunk space are consumed by `manageLivestockHusbandry`, and `weightAtAgeK

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
