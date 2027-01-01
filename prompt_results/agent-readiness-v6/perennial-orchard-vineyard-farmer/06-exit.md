# 06 — Exit

**Audit context:** seed 1 (declared), standard ruleset, standard opening (field `F-001`, 40 ac, cash 10,000,000c, line 5,000,000c), 365-day horizon. Runtime not re-probed.

## Scope

`remove_perennial_block`: field release, structure removal, salvage cash/ledger basis, repeat establishment without duplicate IDs or residual NAV.

## Trace

| Gate | Evidence (symbol) | Class |
|---|---|---|
| Exposed | `remove_perennial_block`, order 150.7, domain `field_work`, phase `M/A/E`; one registration (`tools/registry/perennial-blocks.ts:535`) | source-verified |
| Exposed (schema) | Closed schema with `fieldId|field_id`, `dry_run` | source-verified |
| Reachable | No availability predicate; handler checks `UNKNOWN_FIELD`, `NO_PERENNIAL_BLOCK`, `UNKNOWN_PRODUCT`, `UNKNOWN_STRUCTURE` (missing `PERENNIAL-<field>` structure), `SALE_REQUIRES_LIEN_RELEASE`, owner-hours gate (2 h) | source-verified |
| Executed | `removeBlock` (`engine/perennial-blocks.ts:1324`) | source-verified |
| Effective | Removes `fields[i].perennialBlock`, filters the `PERENNIAL-<field>` structure out of `state.structures`, appends a bounded (4-year) `fieldHistory` row with the block crop id and `diseasePressurePct`, sets `lastPerennialRemovalYearIndex`, posts salvage | source-verified |
| Salvage basis | `carriedSalvageCents = max(0, structure.resaleValueCents)` (already condition-worn by `structuresWearNight`); if the block was established and harvested in the same year, `sameYearRemovalChargeCents = carriedSalvageCents`, so salvage = 0 (no free establish→harvest→remove option) | source-verified |
| Ledger / NAV | Salvage > 0 → ledger `cash` debit / `equipment` credit; the structure leaves `structures` so its NAV basis leaves with it (`navBasisCents - salvageValueCents` reported as `removalHaircutCents`) | source-verified |
| Repeat establishment | Same-year re-establish blocked (`lastPerennialRemovalYearIndex === yearIndex` → `PRECONDITION_FAILED`); next year is allowed. Structure id is deterministic `blockStructureId(field)` = `PERENNIAL-<field>`; the structure is removed so no duplicate id. `removeBlock` has no residual NAV write | source-verified |
| Lien gate | `lienSaleGuard(applications, structureId)` refuses a pledged block with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool: pay_off_lien` | source-verified |
| Other structure outlets | `sell_structure` refuses a block structure via `structureInUse` → `enablingTool: remove_perennial_block` (`tools/registry/structures.ts:72`), so removal is the only exit | source-verified |
| Scheduler/Night | None for removal; the fields remain. Night wear stops once the structure is gone | source-verified |
| Persisted state / invariants | Field loses `perennialBlock`; invariants re-check pass; `fieldHistory` bounded by `.slice(-4)`; `remove_perennial_block` data reports `salvageValueCents`, `navBasisCents`, `removalHaircutCents`, `removedDiseasePct`, `removedStructureId` | source-verified |
| Observation | Block view disappears once the block is removed; `perennialPaybackAlerts`/`perennialBlockAlerts` stop firing; `perennialBlockRemovalPreview` is published in the status/observation before removal | source-verified |

## Detail

- **Salvage is never above the carried NAV basis**: `navBasisCents = fullResaleValueCents ?? resaleValueCents`; `salvage ≤ carriedSalvage`; the difference is reported, not paid.
- **Same-year harvest charge**: harvest in the establishment year zeroes salvage (preventing a same-year free option); a block harvested in a later year (not reachable inside one 365-day horizon for the shipped profiles except strawberry) keeps salvage.
- **Field release is immediate** and the underlying `fieldHistory` remembers the crop for `orchard_replant` succession; a clean block writes `diseasePressurePct: 0` (neutral).
- **A strawberry block with a same-year harvest** recovers no salvage (salvage 0), so the exit is only a release; the capital recovery through sale is the fruit revenue.
- **Rebuild next year**: allowed and re-uses the same structure id after the prior structure was removed.

## Status

- Exposed: pass · Reachable: pass · Executed: pass · Effective: pass · Observable: pass · Settled: pass · Repeatable: pass (next-year re-establish)
- **Verdict: functional (source-verified; runtime not re-probed)**
- Open issues: F-07 (owner-hour rejection names `end_day`), F-12 (unused `detailedNavSync` read helper).

## Post-remediation status (2026-12-31)

F-07 and F-12 are implemented and verified (`enablingTool: 'advance_one_day'`; `detailedNavSync` is the `get_nav_breakdown` readout path). The stage is functional with no open findings.
