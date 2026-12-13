# Nitrogen-MRTN steward - agentic readiness audit (re-run)

Source-only audit of the narrow fertility-math persona (MRTN corn rates, legume,
nitrate and manure credits, fall-anhydrous and wet-spring timing, uptake-shaped
demand, harvest export) against current source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` ("One scripted farm year",
  `src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the public read/order surface exists and is wired:
  `get_corn_mrtn_n_rate_band` and `get_soybean_nitrogen_guidance` are
  registered (`src/farmbench/tools/registry/observe.ts:686,1566`), the MRTN band
  and credited-rate builder are shared by the readout and `fertilise_field`
  (`src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation`),
  fall-anhydrous gating and split-N efficacy reach persisted work orders, and
  beta uptake shapes have live agronomy callers. Gaps: the fall-adjusted rate is
  unreachable and `fallPlan` is an accepted-but-ignored schema key; the
  wet-spring retention inputs (inhibitor flag, spring rainfall) are
  caller-trusted; urea loss is bypassed when `incorporation_planned` is omitted;
  the nitrate credit differs between the readout and the builder; cover-crop and
  cereal-rye credits cannot be reached from any tool; and several published
  credit-band constants have no consumer.
- **Economic viability:** **not established**. Right-rate/right-time economics
  cannot be concluded from source, and no fixed-seed 365-day run exists in this
  re-run. Source can show the reward/penalty channels (burn, retention,
  leaching, harvest export, NAV) but not that the persona is profitable.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-guidance.md](stage-2-guidance.md) | MRTN / soybean guidance |
| [stage-3-application.md](stage-3-application.md) | Soil test, inputs, fertilise, lime |
| [stage-4-timing.md](stage-4-timing.md) | Fall anhydrous, wet spring, split-N, cutoffs |
| [stage-5-uptake-export.md](stage-5-uptake-export.md) | Uptake, quality, harvest export |
| [stage-6-manure-overlap.md](stage-6-manure-overlap.md) | Manure credit and reachability |
| [stage-7-profit.md](stage-7-profit.md) | Reward/penalty channels, NAV, repeat |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim in these documents is `source-verified` unless stated otherwise; no
runtime probes were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 5 |
| Low | 4 |
