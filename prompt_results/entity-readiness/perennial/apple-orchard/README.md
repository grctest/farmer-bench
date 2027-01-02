# Apple orchard block — FarmBench individual-entity audit

Audit of the `apple` perennial block (Apple orchard, 900 chill hours, dormant
window 350–70 wrap, thinning window 100–160, bearing age 4 years,
1,800,000¢/acre establishment, 20,000 lb/acre at 45¢/lb) against
`prompts/plan-prompt/perennial-01-apple-orchard.md`.

Audit date: 2026-12-29. Reference commit: working tree at audit time
(source-first re-derivation; no prior report text reused).

## Overall verdict

**Functional — all audited findings implemented and verified.**

The apple block is fully exposed and its mechanics are implemented in source:
catalogue exclusion, establishment with a NAV-bearing structure, training-system
yield/cost factors, windowed and annual prune/thin work, a four-year bearing
gate, layered yield factor, grading, book-value fruit settlement, lien and
refusal gates, NAV/removal, and actionable prune/thin alerts.

The three Low findings from the original audit are now enforced:

- **FY-APP-01 — Implemented and verified.** The `PERENNIAL-<fieldId>` block
  structure is excluded from generic monthly structure wear, so it contributes
  to NAV (and exits through `removeBlock`) at its undepreciated establishment
  basis, matching the prompt’s design.
- **FY-APP-02 — Implemented and verified.** Block establishment refuses a field
  with an active intercrop, and companion planting refuses a field carrying a
  perennial block (`FIELD_OCCUPIED` in both directions).
- **FY-APP-03 — Implemented and verified.** `sell_perennial_fruit` requires
  `lotId`/`lot_id` and `record_block_yield` requires `yieldScore` at the
  dispatcher validation boundary (`VALIDATION_ERROR` before dispatch).

The remaining horizon behaviour is designed and disclosed, not a defect: apple
cannot bear inside a single 365-day run, so a block is a capital/NAV play on the
scored horizon; `get_perennial_status` and the payback alert state this
explicitly.

**Runtime status:** the findings were implemented and exercised with targeted
unit/dispatcher regressions (see `verification.md`); no full-seed 365-day
runtime sweep was run.

_Original audit verdict (kept for audit history, before implementation):_
**Partially functional**

- **Technical support:** the apple block is fully exposed and its mechanics are
  implemented in source: catalogue exclusion, establishment with a NAV-bearing
  structure, training-system yield/cost factors, windowed and annual
  prune/thin work, a four-year bearing gate, layered yield factor, grading,
  book-value fruit settlement, lien and refusal gates, NAV/removal, and
  actionable prune/thin alerts. Source derivation also shows the honest
  horizon behaviour: apple cannot bear inside a single 365-day run.
- **Economic result:** not runtime-probed. Source arithmetic shows an apple
  block is a capital/NAV play at the scored horizon: establishment 1,800,000¢
  per acre against a borne gross of about 800,000–825,000¢ per acre (after the
  first bearing year's age factor), with no sale possible in one 365-day run.
  One seed would not establish profitability in any case.

**Runtime status:** not re-probed (no operator authorization for a fixed-seed
public-dispatcher probe was requested). Every claim in this report is
`source-verified` unless marked otherwise.

## Probe configuration selected (not executed)

| Item | Value |
|---|---|
| Seed | `scenario-farm-year` (scenario id `farm-year-1y`) |
| Ruleset | `realism_v1` |
| Opening scenario | default opening farm from the `farm-year-1y` scenario library entry |
| Horizon | 365 crop-year days (1 crop year; `PERENNIAL_RUN_HORIZON_YEARS = 1`) |
| Subject | one 1-acre field established to `apple` / `open_center`, then pruned, thinned, aged, harvested and sold |

## Report contents

- [verification.md](verification.md) — method, evidence classes, anchor and method checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [stages.md](stages.md) — stage verdict table
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-establishment-block-creation.md](stage-02-establishment-block-creation.md)
- [stage-03-training-system-crop-load.md](stage-03-training-system-crop-load.md)
- [stage-04-dormant-pruning-annual-work.md](stage-04-dormant-pruning-annual-work.md)
- [stage-05-multi-year-maturation-bearing-gate.md](stage-05-multi-year-maturation-bearing-gate.md)
- [stage-06-yield-factor-mechanics.md](stage-06-yield-factor-mechanics.md)
- [stage-07-harvest-and-grade.md](stage-07-harvest-and-grade.md)
- [stage-08-sale-and-outlet-gates.md](stage-08-sale-and-outlet-gates.md)
- [stage-09-nav-value-removal.md](stage-09-nav-value-removal.md)
- [stage-10-alerts-and-observation.md](stage-10-alerts-and-observation.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Method summary

- Source-first: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` →
  `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` →
  handler → engine mutation → ledger/scoring → observation/alerts → invariants.
- Design intent read from the non-test `lat.md/` docs plus root `README.md` and
  `CHANGELOG.md`.
- No test run, no full check chain, no live model provider, no source edits.

