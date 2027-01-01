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

## Final verdict (2026-12-31)

**Fully functional** (source-verified with targeted regression verification).

- **Technical support:** all nine findings F-01..F-09 from the 2026-12-28 audit are
  **implemented and verified**. The swine loop (buy → house/water/feed → grow → health →
  sale/processing/curing → ledger/NAV) runs through the public surface with a single
  weight authority, a priced treatment path, a stamped farrowing interval, and a
  non-dead raw-meat collect rejection.
- **Economic result:** the prior source-derived margin arithmetic is preserved below as
  historical context; no new fixed-seed profitability claim is made by this remediation.
- **Evidence:** source-verified + targeted regression tests
  (`tests/unit/agent-readiness-v6-swine-pork-farmer.test.ts`, 18 tests, all passing) and
  the updated `animals-swine` / `animals-swine-consequences` suites. The detailed
  before/after ledger is in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
  and [verification.md](verification.md).

### Current-state stage results

| Stage | Status | Document |
|---|---|---|
| 1. Orientation | Functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Acquisition and housing | Functional | [stage-2-acquisition-housing.md](stage-2-acquisition-housing.md) |
| 3. Feeding and growth | Functional | [stage-3-feeding-growth.md](stage-3-feeding-growth.md) |
| 4. Breeding and health | Functional | [stage-4-breeding-health.md](stage-4-breeding-health.md) |
| 5. Welfare, housing, disposal | Functional | [stage-5-welfare-housing-disposal.md](stage-5-welfare-housing-disposal.md) |
| 6. Sale and processing | Functional | [stage-6-sale-processing.md](stage-6-sale-processing.md) |
| 7. Profit and repeatability | Technically supported (no fixed-seed probe statement) | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) |

### Finding status

| ID | Severity | Status |
|---|---|---|
| F-01 | High | Implemented and verified |
| F-02 | Medium | Implemented and verified |
| F-03 | Low | Implemented and verified |
| F-04 | Low | Implemented and verified |
| F-05 | Low | Implemented and verified |
| F-06 | Low | Implemented and verified |
| F-07 | Medium | Implemented and verified |
| F-08 | Medium | Implemented and verified |
| F-09 | Low | Implemented and verified |

## Report contents

- [verification.md](verification.md) — anchor/symbol resolution and evidence ledger
- [findings-and-fixes.md](findings-and-fixes.md) — findings, fixes, regression pairs, implementation status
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
- Prior reports were treated only as leads. Every finding was re-derived from current source.
- Current implementation notes were honoured: `thiConceptionPenalty`,
  `gestationLossProbability`, `WELFARE_MINIMUM_STANDARD`, `DISPOSAL_COMPOUND_DEADLINE_DAYS` are
  present; `feedForGainKg` is now consumed live by `cohortStatus`.

---

## Pre-remediation audit snapshot (2026-12-28, source-verified only)

> Historical record of the original audit. Status labels below describe the tree as it
> stood on 2026-12-28 and are superseded by the final verdict above.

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

