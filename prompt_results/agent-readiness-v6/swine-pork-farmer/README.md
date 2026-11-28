# Swine/pork farmer — agent readiness v6

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC). Prior v6 deliverables were committed at `265dcc16` (2026-11-27 21:12); every claimed gap below was re-verified by direct reads after commits `d65e9624` and `b22a8a34`. Prior audit text is retained only as **historical** leads.

## Overall verdict: Partially functional

Technical support: Swine acquisition, four-component ration feeding, growth-curve reading, breeding/colostrum/treatment, welfare, value-added curing and every pork sale outlet reach real handlers and a single authoritative livestock sale gate. The only verified defect is **F13-01 (Low)**: the published FCR helper `feedForGainKg` is advisory-only with no live caller.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day feed-conversion margin to processor weight was measured; no runtime probe was run.

## Persona parameters and evidence policy

- Seed: `--seed 1` (persona parameter recorded; dispatcher run NOT executed).
- Ruleset: `standard`; livestock detail: `herd`; opening scenario: default/base opening state; horizon: 365 days (1460 ticks).
- Evidence classes used: **source-verified**, **committed-artifact**. No claim is labelled **runtime-probed**: no dispatcher probe, `bun test`, check chain, CLI/script run or live model provider was executed.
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

1. F13-01 (**Low**) — `feedForGainKg` is defined (`calibrated-livestock.ts:96`) and re-exported (`livestock.ts:5`) but has no live caller; growth uses `weightAtAgeKg`/cohort math, so the advertised gain-to-feed figure never changes feed draw or settlement.

## Now-fixed / re-verified fixed items

- No previously-open swine v6 finding was resolved by the intervening commits; F13-01 remains open. **source-verified.**
- Re-verified live-consumer improvements in current source (committed-artifact aligned): `src/farmbench/engine/livestock.ts:351` now routes drought via `droughtActiveForState` (commit `d65e9624`); this does not consume `feedForGainKg` and does not resolve F13-01. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
