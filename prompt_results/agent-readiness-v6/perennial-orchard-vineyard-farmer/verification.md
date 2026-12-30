# Verification

Re-verification on **2026-12-28** against the current source tree. Static reads only: no `bun test`, no check chain, no dispatcher probe, no model provider.

## Audit context

- Seed: fixed seed `1` (declared). Ruleset: standard. Opening: standard opening state (`buildStartingState`) — field `F-001`, 40 acres, cash 10,000,000c, operating line 5,000,000c. Horizon: 365 days (`yearIndex 0`, day 1 → day 365).
- Evidence classes: `source-verified` = read from current source with the exact symbol named; `committed-artifact` = an existing committed report/artifact value; `runtime-probed` = an observed dispatcher run (none here); `historical` = a prior report's id.
- `src/` and `tests/` were not malformed or modified.

## Prompt-cited source anchors

| Anchor | File | Symbol | Present | Role in this audit |
|---|---|---|---|---|
| `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` | yes | yes (exported) | yes | Registry entries for all 9 block tools |
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | Spreads the perennial group (line 160), asserts unique names |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | Exports provider-visible schemas (generated + hand-written) |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | Fallback arg keys (includes `establish_perennial_block`, `thin_perennial_fruit`, `prune_perennial_block`, `get_perennial_status`) |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | Boundary validation + dispatch |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | Ajv validation, aliases, unsupported-arg policy |
| `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` | yes | yes | yes | 5 profiles, costs, windows, bearing ages |
| `src/farmbench/engine/perennial-blocks.ts#TRAINING_SYSTEM_FACTORS` | yes | yes | yes | Yield/cost multipliers |
| `src/farmbench/engine/perennial-blocks.ts#establishBlock` | yes | yes | yes | Establishment mutation |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockValueCents` | yes | yes | yes | Establishment cost / NAV basis |
| `src/farmbench/engine/perennial-blocks.ts#pruneBlock` | yes | yes | yes | Dormant prune |
| `src/farmbench/engine/perennial-blocks.ts#thinFruit` | yes | yes | yes | Fruit thin |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` | yes | yes | yes | Overdue care / harvest alerts |
| `src/farmbench/engine/perennial-blocks.ts#recordBlockYield` | yes | yes | yes | Annual yield history |
| `src/farmbench/engine/perennial-blocks.ts#harvestBlock` | yes | yes | yes | Harvest settlement |
| `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` | yes | yes | yes | Quality multiplier |
| `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot` | yes | yes | yes | Book-value fruit sale |
| `src/farmbench/engine/perennial-blocks.ts#removeBlock` | yes | yes | yes | Capital exit |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | All cash/equipment/labor postings |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | Fruit-lot and structure lien gates |
| `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | yes | yes | yes | Fruit-lot inventory consumption |
| `src/farmbench/engine/state/field-state.ts#PerennialBlockState` | yes | yes | yes | Persisted block record |
| `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | yes | yes | yes | Block validation (line 582) |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | Invariant sweep entry |
| `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | `plant_field` refuses a block field |
| `src/farmbench/engine/crop-valuation.ts#perennialStandValueCents` | yes | yes | yes | `CropStand` kind `'perennial'` (alfalfa), not blocks |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | Dual-basis scoring |
| `src/farmbench/engine/scoring.ts#computeDetailedNav` | yes | yes | yes | Breakdown / reconciles |
| `src/farmbench/engine/state/nav.ts#detailedNavSync` | yes | yes | yes | Exported wrapper, **zero callers** (F-12) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | Observation builder |
| `src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts` | yes | yes | yes | Payback alert (line 1343) |
| `src/farmbench/engine/lender.ts#recordWarehouseReceipt` | yes | yes | yes | Present, not on the fruit path |
| `src/farmbench/engine/lender.ts#hasWarehouseReceipt` | yes | yes | yes | Present |
| `src/farmbench/engine/lender.ts#warehouseReceiptKey` | yes | yes | yes | Present |
| `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight` | yes | yes | yes | 0.5%/month structure wear on blocks |
| `src/farmbench/engine/observe-alerts.ts#finalizeAlert` | yes | yes | yes | Alert finalisation |
| `src/farmbench/engine/weather.ts#frostHardinessForRunDay` | yes | yes | yes | Block hardiness |

## Prompt-cited `lat.md` documents

All 20 exist: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `crops.md`, `crop-operations.md`, `land-water.md`, `enterprise-economics.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `scoring.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `simulation.md`, `lat.md`, `provenance-integrity.md`, `season-workflows.md`. Root `README.md` and `CHANGELOG.md` were read.

## Source-derived arithmetic (no runtime)

| Quantity | Value | Source |
|---|---|---|
| Opening field | `F-001`, 40 acres (only opening field) | `engine/scenario.ts:702` |
| Opening cash | 10,000,000c | `engine/scenario.ts:80` (`STARTING_CASH_CENTS`) |
| Operating line | 5,000,000c | `engine/scenario.ts:81` (`OPERATING_LINE_CENTS`) |
| Cheapest establishment (40 ac) | strawberry 600,000c/ac → 24,000,000c (22,080,000c with `spur_pruned` 0.92 cost factor) | `PERENNIAL_PROFILES.strawberry`, `TRAINING_SYSTEM_FACTORS` |
| Apple / grape / peach / cherry establishment (40 ac, open_center) | 72M / 88M / 60M / 80M c | same |
| Bearing gate | `age = yearIndex - establishedYearIndex + 1`; establishes at year 0 → age 1 forever in a 365-day run (no year rollover) | `harvestBlock`, `clock.ts` |
| First harvest year (apple/grape/peach/cherry) | year 3 / 2 / 2 / 4, i.e. day 731–1461 — outside horizon | arithmetic |
| First harvest day (strawberry) | any day ≥ establishment day + 1 in year 0 (same-day rejected) | `harvestBlock` |
| Strawberry quality factor (age 1, pruned, target load) | 0.25 + 1/1.5 = 0.917 × noise [0.97, 1.00] → 0.889–0.917 (US No. 1) | `perennialBlockFactor` |
| Strawberry revenue (40 ac, open_center, pruned) | 40 × 14,000 lb × q × 110 c/lb × 0.5 haircut ≈ 27.4M–28.2M c | `harvestBlock`, `fastBearingProvisionalHaircutPct` (50) |
| Strawberry costs (40 ac) | 24.0M establishment + 0.48M prune | `establishBlock`, `pruneBlock` |
| Strawberry margin | ≈ +2.9M to +3.8M c (open_center, before owner hours); +4.2M with `spur_pruned` | arithmetic |
| Block salvage after 12 monthly wears | 94% of basis (`0.5` condition points on days divisible by 30) | `structuresWearNight` |

## Limits of this verification

- No dispatcher call was made, so no claim of runtime success is made anywhere in this report.
- `perennialStandValueCents` is the value path for `CropStand.valuation.kind === 'perennial'` (alfalfa), **not** for orchard blocks; blocks are valued through `state.structures[]` only.
- Whale/symbol search was done with `rg`/`grep` over `src/` and `tests/`; no code or data was edited.
