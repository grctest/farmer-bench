# Planting-window farmer audit

Narrow strategy: planting-timing specialist (GDD/soil-temperature windows, frost gates, replant triggers, insurance final-planting deadlines). Source-only audit; runtime not re-probed.

## Fixed evidence setup

| Field | Value |
|---|---|
| seed | 42 |
| rulesetId | current repo ruleset |
| opening scenario | standard diversified farm |
| horizon | 365 days |
| runtime | not re-probed (no dispatcher probe authorized) |

## Overall verdict

**Partially functional.**

Enhancement pass: original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Counts: confirmed 2, corrected 1, invalidated 0, new 0; prior lead V28-02 re-confirmed not reproducible. Runtime not re-probed.

- Technical support: the timing tech tree is exposed and wired end-to-end in source: `plant_field` is registered once (`src/farmbench/tools/registry/field-work.ts:273`), the calibrated timing curves are consumed by planting completion (`src/farmbench/engine/crop-completion.ts:828`, `:838`), the frost planting gate is called (`src/farmbench/tools/registry-work-order-planting.ts:137`), insurance settlement runs at Night (`src/farmbench/engine/finance-system.ts:176`, `src/farmbench/engine/finance/lending-night.ts:126`), and replant advice reads persisted stand truth (`src/farmbench/tools/registry/observability.ts:2700`). The prior lead V28-02 (caller-supplied planting day/rain preferred) is **not reproducible** in current source.
- Economic viability: **Not verifiable**. A source-only audit cannot establish that seed-42 persona planting is profitable; no runtime was permitted.

## Index

| Stage | Doc | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional (source) |
| 2 Window planning | [stage-2-window-planning.md](stage-2-window-planning.md) | Fully functional (source) |
| 3 Planting execution | [stage-3-planting-execution.md](stage-3-planting-execution.md) | Fully functional (source) |
| 4 Damage and replant | [stage-4-damage-replant.md](stage-4-damage-replant.md) | Fully functional (source) |
| 5 Coverage protection | [stage-5-coverage-protection.md](stage-5-coverage-protection.md) | Partially functional (source) |
| 6 Heat at flowering | [stage-6-heat-flowering.md](stage-6-heat-flowering.md) | Fully functional (source) |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economic) |

Counts: Critical 0, High 0, Medium 1, Low 2. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
