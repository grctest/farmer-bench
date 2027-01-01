# 02 — Establishment

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

`establish_perennial_block`: eligible field, catalog exclusion, training-system validation, capital posting, block/structure IDs, NAV effect, refusal of annual `plant_field` on the occupied field.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `establish_perennial_block`, order 146.6, domain `field_work`, phase `M/A/E`; one registration in `perennialBlockToolEntries` (`tools/registry/perennial-blocks.ts:144`) | source-verified |
| Exposed (schema) | Hand-written closed schema (`additionalProperties:false`) admitting `fieldId|field_id`, `cropId|crop|crop_id`, `trainingSystem|training_system`, `dry_run` via `allOf.anyOf`; `REQUIRED_TOOL_ARGS` / `TOOL_ARG_KEYS_BY_NAME` alias groups match the handler reads | source-verified |
| Reachable | No state predicate; handler checks `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT` (`isPerennialCropId`/`isTrainingSystem`), `PRECONDITION_FAILED` (block exists / same-year harvest-or-removal stamp), `FIELD_OCCUPIED` (pond, crop stand, enterpriseUse, energyUse), `INSUFFICIENT_FUNDS` | source-verified |
| Executed | `establishBlock` (`engine/perennial-blocks.ts:397`); owner-hours gate `perennialCapacityGate(..., 'establish')` (4 h) before the mutation | source-verified |
| Effective | Writes `fields[i].perennialBlock` (crop, training system, `establishedYearIndex/Day`, target crop load, empty yield history, optional successor disease), appends a `structures[]` entry `PERENNIAL-<fieldId>` (condition 100, `resaleValueCents = cost`), posts ledger `equipment` debit / `cash` credit, recomputes `finance.cashCents` | source-verified |
| Scheduler/Night | No work order — synchronous. Night impact: `structuresWearNight` (0.5%/month) writes condition/resale via `applyStructureConditionWrite`; `agronomy.ts:1402` stamps winter injury via `winterInjuryStampedField` | source-verified |
| Persisted state / invariants | `PerennialBlockState` + `FieldState.lastPerennialHarvestYearIndex/lastPerennialRemovalYearIndex`; `assertExpansionState` (invariants-extra.ts:582) validates crop id, training system, day 1..365, load 0..100, ≤4 yield entries, scores 0..1 | source-verified |
| Observation | `perennialBlockView` in `get_field_status` and observation; `perennialPaybackAlerts`; prune/thin/harvest alerts | source-verified |
| Ledger / NAV | Establishment cost debited to `equipment` and credited to `cash`; the structure is priced in the `structures` NAV bucket at `resaleValueCents` (`structureNavBasisCents`, scoring.ts:453‑470); no duplicate `perennial` crop NAV because a block is not a `CropStand` | source-verified |
| Annual planting refusal | `plant_field` handler refuses `field.perennialBlock !== undefined` with `PRECONDITION_FAILED`, reason `BLOCK_FIELD_OCCUPIED`, `enablingTool: remove_perennial_block` (`tools/registry/field-work.ts:273`) | source-verified |
| Catalog exclusion | No perennial id exists in `catalog/data/crops`; `catalog/schemas.ts:89` documents the exclusion | source-verified |

## Detail

- **Training systems**: `open_center` 1.00/1.00, `vertical_shoot` 1.08/1.05, `pergola` 1.15/1.18, `spur_pruned` 0.96/0.92 (yield/cost); unknown → `UNKNOWN_PRODUCT` with valid lists.
- **Establishment cost**: `max(1, round(acres × profile.establishmentCostCentsPerAcre × costFactor))` → `perennialBlockValueCents`.
- **NAV effect is neutral at establishment** (cash −cost, structure +cost); the only value change barring events is the 0.5%/30-day wear.
- **Structural gate (finding F-02)**: with the only opening field at 40 acres, the cheapest block is 24,000,000c (strawberry, open_center) or 22,080,000c (`spur_pruned`) against 15,000,000c available (cash 10M + operating line 5M). Every `establish_perennial_block` on the standard opening therefore returns `INSUFFICIENT_FUNDS` unless the agent liquidates other assets first.
- **Duplicate establishment**: `field.perennialBlock !== undefined` → `PRECONDITION_FAILED`; same-year re-establishment after harvest or removal also refused (field-level stamps).
- **No caller-controlled economics**: crop/training validated against code tables; no price/quantity arguments exist.

## Status

- Exposed: pass · Reachable: **conditional** (F-02 funding barrier) · Executed: pass · Effective: pass · Observable: pass · Settled: pass · Repeatable: pass with the same-year guard
- **Verdict: partially functional (source-verified; runtime not re-probed)**
- Open issues: F-02 (unaffordable on the standard opening), F-07 (owner-hour rejection names `end_day`), F-11 (tool count drift).

## Post-remediation status (2026-12-31)

F-02, F-07 and F-11 are implemented and verified. `establish_perennial_block` accepts optional `acres` (a 10-acre strawberry block costs 5,520,000c inside the opening cash), the profiles read publishes the affordability fence, owner-hour refusals name `advance_one_day`, and the nine-tool registry matches the docs. The stage is functional.
