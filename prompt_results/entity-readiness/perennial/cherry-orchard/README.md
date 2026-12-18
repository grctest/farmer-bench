# cherry orchard block — FarmBench individual-entity readiness audit

Entity: `cherry` perennial block (Cherry orchard; 1,000 chill hours; dormancy
window 355–65; thinning 105–165; bearing at 5 years; 2,000,000¢/acre
establishment; 10,000 lb/acre at 90¢/lb; biennial strength 0.1). Prompt:
`prompts/plan-prompt/perennial-04-cherry-orchard.md`.

## Persona and evidence posture

- **Fixed seed:** `1` (declared for the persona only; no dispatcher probe run).
- **Ruleset:** `realism_v1` — the sole ruleset resolved by
  `src/farmbench/engine/run-config.ts#resolveRunConfig`.
- **Opening scenario:** canonical `standard` opening, four-phase 365-day clock.
- **Horizon:** one scored crop year; `PERENNIAL_RUN_HORIZON_YEARS =
  Math.ceil(365 / 365) = 1` (`src/farmbench/engine/perennial-blocks.ts#PERENNIAL_RUN_HORIZON_YEARS`).
- **Agent plan:** establish one cherry block, train/prune/thin annually, verify
  the `NOT_BEARING` gate, and track NAV/history across years. The block is a
  multi-year capital asset, not a diversification strategy.
- **Evidence classes used:** **source-verified** (current source and `lat.md/`
  read this session), **committed-artifact** (dated docs/CHANGELOG claims),
  **historical** (the prior report in this folder, treated as a lead only).
  There are **no runtime-probed** claims: no tests, no check chain, no live
  provider, and no fixed-seed dispatcher probe (not authorized). Source-derived
  arithmetic establishes the five-year impossibility; it does not prove that a
  dispatcher path succeeds.

## Overall verdict

- **Overall: Partially functional.**
- **Technical support:** establishment, training/crop-load control, dormant
  pruning, the strict five-year bearing gate, the full yield-factor stack,
  grade-based lot minting, book-value sale with lien/quality gates, NAV-bearing
  structure, actionable alerts and bounded invariants are all implemented and
  source-verified. Two material gaps remain: cherry cannot be harvested or sold
  inside a single 365-day run (PC-01), and NAV carries an undepreciated block
  basis while removal credits a condition-scaled resale (PC-02). A guard gap
  lets a pre-existing plant order settle a crop stand onto a block field
  (PC-03).
- **Economic viability: not established.** No runtime probe was run, and a
  single 365-day run cannot reach cherry bearing. Profitability is not inferred
  from generic reference economics or one seed.

## Stage index (section 3)

| # | Stage | Result |
|---|---|---|
| 1 | [Identity, catalog exclusion and discovery](stage-01-identity-catalog-discovery.md) | fully functional |
| 2 | [Establishment and block creation](stage-02-establishment-block-creation.md) | partially functional (PC-03) |
| 3 | [Training system and crop load](stage-03-training-system-crop-load.md) | fully functional |
| 4 | [Dormant pruning and annual work](stage-04-dormant-pruning-annual-work.md) | fully functional |
| 5 | [Multi-year maturation and bearing gate](stage-05-multi-year-maturation-bearing-gate.md) | partially functional (PC-01) |
| 6 | [Yield factor mechanics](stage-06-yield-factor-mechanics.md) | fully functional |
| 7 | [Harvest and grade](stage-07-harvest-and-grade.md) | not reachable in 365 days; mechanics source-verified |
| 8 | [Sale and outlet gates](stage-08-sale-and-outlet-gates.md) | not reachable in 365 days; gates source-verified |
| 9 | [NAV, value and removal](stage-09-nav-value-removal.md) | partially functional (PC-02) |
| 10 | [Alerts and observation](stage-10-alerts-and-observation.md) | fully functional |
| 11 | [Failure modes and recovery](stage-11-failure-modes-and-recovery.md) | fully functional |
| 12 | [Profit, invariants and repeatability](stage-12-profit-invariants-repeatability.md) | not verifiable; economic viability not established |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| PC-01 (CH-01) | High | Five-year bearing gate keeps every cherry harvest/sale outside the single scored 365-day run. |
| PC-02 (CH-06) | High | NAV prices the undepreciated full-condition block basis while removal credits condition-scaled resale. |
| PC-03 | Medium | Establishment occupancy check ignores pending work orders; a pre-existing plant order can settle a crop stand onto a block field. |
| PC-04 | Low | `record_block_yield` / `sell_perennial_fruit` provider schemas do not declare their required arguments. |

## Entity anchors (source-verified)

- `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES.cherry`: chill
  1,000; dormancy 355–65; thin 105–165; `bearingAgeYears: 5`;
  `biennialStrength: 0.1`; `targetCropLoadPct: 68`; establishment
  2,000,000¢/acre; prune 26,000¢/acre; thin 28,000¢/acre; 10,000 lb/acre at
  90¢/lb.
- `src/farmbench/engine/perennial-blocks.ts#harvestBlock` returns `NOT_BEARING`
  while `clock.yearIndex − establishedYearIndex + 1 < 5`.
- `src/farmbench/catalog/schemas.ts#CROP_IDS`: 17 annual crops; no orchard id,
  including `cherry`, appears in the annual catalog.
- `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries`:
  nine provider-visible entries (establish, prune, thin, harvest, sell, record,
  remove, profiles, status), registered exactly once at
  `src/farmbench/tools/registry.ts#TOOL_REGISTRY`.

## Resolved since prior audit

- **CH-F1/F2 (resolved):** `recordBlockYield` now validates finite, non-negative
  scores and clamps to ≤1 (`perennial-blocks.ts#recordBlockYield`), the removal
  tool description states "no age adjustment" and credits resale
  (`tools/registry/perennial-blocks.ts#remove_perennial_block`), and invariants
  bound stored scores to 0..1 (`state/invariants-extra.ts#assertCropAnimalCareState`).
- **CH-F3/F4 (resolved):** block age, load and next tool are live via
  `perennial-blocks.ts#perennialBlockView` into `buildObservation`, and the
  `crop_id` alias is admitted by the establish schema and required-argument
  alternatives.
- **Still open:** CH-01 tracked as PC-01; CH-06 tracked as PC-02. No runtime
  probe was performed in this audit or the prior one.
