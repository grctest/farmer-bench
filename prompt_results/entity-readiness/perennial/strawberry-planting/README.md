# Strawberry planting block — FarmBench individual-entity audit

Audit of the `strawberry` perennial block (Strawberry planting, 400 chill hours,
dormancy window 340–60 wrap, thinning window 90–150, bearing age 1 year,
600,000¢/acre establishment, 14,000 lb/acre at 110¢/lb) against
`prompts/plan-prompt/perennial-05-strawberry-planting.md`.

Audit date: 2026-12-29 (original audit). Implementation and re-verification
date: 2027-01-02.

## Overall verdict (post-implementation, 2027-01-02)

**Functional.** Every defect and gap raised by the audit (F-01 … F-10) is now
implemented and verified by regression tests, or (F-10) documented and pinned
by an invariant test. No finding is open or blocked.

- **Technical support:** the strawberry block is exposed once, reachable through
  its tools, and its full lifecycle is code-wired: catalogue exclusion,
  establishment (including a partial-acre block on the canonical opening),
  NAV-bearing `PERENNIAL-<fieldId>` structure, training yield/cost factors,
  windowed and annual prune/thin work with a real over-crop penalty for
  unthinned years, a one-year bearing gate, a layered `perennialBlockFactor`
  (incl. live disease and chill terms and the year-end skipped-year marker),
  grading, book-value fruit settlement, quality/lien gates, a direct paid
  disposal tool for refused fruit, NAV/removal and accurate prune/thin alerts.
- **Refused fruit:** a `sample`-grade harvest now stamps
  `refusalReason: 'fruit_sample_grade'`, carries zero realizable NAV, and is
  cleared through `dispose_perennial_fruit` at the posted 2,500¢ cost (the
  shared `dispose_refused_lot` path also works).
- **Economic result (source-derived, not probed):** a 1-acre `open_center`
  block's settled provisional book value matches the published readout
  (≈ 705,833¢/ac before seed noise) against 600,000¢ establishment plus 30,000¢
  prune/thin — a thin positive margin. The canonical opening can now establish
  a 1-acre strawberry block (`acres` argument) without liquidating assets; a
  whole-field 40-acre block is still honestly refused for cash. One seed cannot
  establish profitability.

**Runtime status:** regression-tested by the new dispatcher/engine test file
`tests/unit/entity-readiness/perennial-strawberry-planting.test.ts` (15 tests,
all passing). The original audit's source-only claims below were re-confirmed
against the current tree during implementation.

### Original audit snapshot (2026-12-29, superseded by the verdict above)

**Partially functional** at audit time

- **Technical support:** the strawberry block is exposed once, reachable through
  its tools, and its core loop is implemented in source: catalogue exclusion,
  establishment with a NAV-bearing `PERENNIAL-<fieldId>` structure, training
  yield/cost factors, windowed and annual prune/thin work, a one-year bearing
  gate that admits an in-year harvest, a layered `perennialBlockFactor`,
  grading, book-value fruit settlement, quality/lien gates, NAV/removal and
  prune/thin alerts. Several advertised seams are dead or incomplete, however:
  the refused `sample`-grade fruit lot keeps positive NAV and has no direct
  disposal tool; `recordBlockDiseasePressure` and `recordBlockSkippedYear` have
  no production caller; skipping thinning is consequence-free; and the
  pre-window thinning alert mis-reports "late" days. The `FAST_BEARING_PERENNIAL_PROVISIONAL`
  yield/price band remains an unverified marker (not a code defect).
- **Economic result (source-derived, not probed):** on a 1-acre `open_center`
  block the first-year provisional book value is about 690,000¢ against
  600,000¢ establishment plus 30,000¢ prune/thin — a thin positive margin.
  On the canonical opening, however, the 40-acre `F-001` field costs
  ≥22,080,000¢ to establish (spur-pruned) against 10,000,000¢ cash plus a
  5,000,000¢ operating line, so the entity is not reachable without asset
  liquidation or a smaller field. One seed cannot establish profitability in
  any case.

**Runtime status:** not re-probed (no fixed-seed public-dispatcher probe was
authorised). Every claim in this report is `source-verified` unless marked
`historical` or `source-derived` arithmetic.

## Probe configuration selected (not executed)

| Item | Value |
|---|---|
| Seed | `scenario-farm-year` (scenario id `farm-year-1y`; repeat seeds `2`, `3`) |
| Ruleset | `realism_v1` |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) — seeded 40-acre `F-001`, 10,000,000¢ cash |
| Horizon | 365 crop-year days (1 crop year; `PERENNIAL_RUN_HORIZON_YEARS = 1`) |
| Subject | one `F-001` field established to `strawberry` / `open_center`, then pruned, thinned, harvested and sold in year 0 |

## Report contents

- [verification.md](verification.md) — method, evidence classes, anchors checked
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [stages.md](stages.md) — stage verdict table
- [stage-01-identity.md](stage-01-identity.md) — identity, catalogue exclusion, discovery
- [stage-02-establishment.md](stage-02-establishment.md) — establishment and block creation
- [stage-03-training-crop-load.md](stage-03-training-crop-load.md) — training systems and crop load
- [stage-04-pruning.md](stage-04-pruning.md) — dormant pruning and annual work
- [stage-05-bearing-gate.md](stage-05-bearing-gate.md) — maturation and the bearing gate
- [stage-06-yield-factor.md](stage-06-yield-factor.md) — yield factor mechanics
- [stage-07-harvest-grade.md](stage-07-harvest-grade.md) — harvest and grade
- [stage-08-sale-outlets.md](stage-08-sale-outlets.md) — sale and outlet gates
- [stage-09-nav-removal.md](stage-09-nav-removal.md) — NAV, value and removal
- [stage-10-alerts.md](stage-10-alerts.md) — alerts and observation
- [stage-11-failures.md](stage-11-failures.md) — failure modes and recovery
- [stage-12-profit-repeat.md](stage-12-profit-repeat.md) — profit, invariants and repeatability

## Run identity and method summary

- Source-first trace: `TOOL_REGISTRY` → `providerVisibleTools` /
  `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` /
  `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation →
  ledger/NAV/observation/alerts → invariants.
- Docs read: non-test `lat.md/` markdown (especially `crops.md`,
  `land-water.md`, `crop-operations.md`, `marketing-channels.md`,
  `events-markets.md`, `finance.md`, `scoring.md`, `invariants.md`,
  `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`) plus root
  `README.md` and `CHANGELOG.md`.
- No test run, no full check chain, no live model provider, no source edits.
- Prior reports and `prompt_results/` artifacts were treated as historical
  leads only (e.g. consequence-audit findings F-01…F-08 re-checked against
  the current tree).
