# Prompt: The swine / pork farmer

Agent-readiness audit for `prompts/scenario-prompts/13-swine-pork-farmer.md`, re-derived from the
current `src/` and `lat.md/` tree on 2026-12-28. Source-first; no `bun test`, no check chain, no
live model provider, and no dispatcher probe was executed (no operator authorization).

## Audit header

| Field | Value |
|---|---|
| Persona | Hog farmer — swine for pork, feed conversion, optional curing |
| Seed | none (static audit). Proposed fixed seed for any authorized probe: `--seed 1` |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`; `rulesetId` is fixed) |
| Livestock detail | `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID` in `src/farmbench/engine/state/opening-scenarios.ts`) |
| Horizon | 365 days, 4 phases/day (1,460 ticks) |
| Evidence classes used | `source-verified` only; no `runtime-probed`, no `committed-artifact` run proof |

## Verdict

**Partially functional** — source-only.

- **Technical support (source-verified):** the swine core loop is wired through the public surface
  (buy → house/water/feed → grow → health → sale/processing → ledger/NAV). Several concrete
  defects remain (weight-authority splits, bunk readout, unreachable swine stage roles, a
  `sell`/`headCount` alias gap, unpriced treatment). Runtime success is **not** claimed.
- **Economic result (source-derived arithmetic, not a runtime run):** at the published catalog
  anchors a bought-in grow-out hog is arithmetically upside-down before feed (purchase
  30,000c/head vs live-sale cull ~16,500c/head at the 100 kg default and ~17,100c/head dressed
  processing at 140 kg). A fixed-seed 365-day dispatcher run is required to establish persona
  profitability or loss with certainty.

No fixed-seed 365-day run was performed, so the economic result is source-derived, not probed.

## Stage results (source-verified)

| Stage | Classification | Document |
|---|---|---|
| 1. Orientation | Partially functional (reads work; `manage_markets` = enable/calendar/bid/weight) | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Acquisition and housing | Partially functional (buy → 6-day arrival standstill + certificate gate) | [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md) |
| 3. Feeding and growth | Partially functional (4-component swine ration enforced; wet-curve weight) | [stage-3-feeding-growth.md](stage-3-feeding-growth.md) |
| 4. Breeding and health | Partially functional (sow 114-day gestation; treatment unpriced) | [stage-4-breeding-health.md](stage-4-breeding-health.md) |
| 5. Welfare, housing, disposal | Partially functional (welfare derived; bunk false-crowded readout) | [stage-5-welfare-housing-disposal.md](stage-5-welfare-housing-disposal.md) |
| 6. Sale and processing | Partially functional (shared sale gate; weight-authority split) | [stage-6-sale-processing.md](stage-6-sale-processing.md) |
| 7. Profit and repeatability | Not demonstrated (source-arithmetic loss; no probe) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

## Report contents

- [verification.md](verification.md) — anchor/symbol resolution and evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regression pairs
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md)
- [stage-3-feeding-growth.md](stage-3-feeding-growth.md)
- [stage-4-breeding-health.md](stage-4-breeding-health.md)
- [stage-5-welfare-housing-disposal.md](stage-5-welfare-housing-disposal.md)
- [stage-6-sale-processing.md](stage-6-sale-processing.md)
- [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md)

## Method and evidence discipline

- Every material claim carries one of: **source-verified**, **committed-artifact**,
  **runtime-probed**, **historical**.
- Source-derived arithmetic is used only to establish an impossibility or strongly negative
  result (never to claim a dispatcher path succeeds).
- Prior reports were treated only as leads. Every finding below was re-derived from current source.
- Current implementation notes were honoured: `thiConceptionPenalty`,
  `gestationLossProbability`, `WELFARE_MINIMUM_STANDARD`, `DISPOSAL_COMPOUND_DEADLINE_DAYS` are
  re-verified as present; the `droughtActiveForState` path remains a non-closure of F13-01 (it still
  does not consume `feedForGainKg`).

