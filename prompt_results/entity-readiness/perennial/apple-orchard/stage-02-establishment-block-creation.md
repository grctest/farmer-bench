# Stage 2 — Establishment and block creation

## Scope

Trace `establishBlock`: empty field, valid training system, cash ≥
`acres × establishmentCostCentsPerAcre`, a `perennialBlock` with
`establishedYearIndex`, `establishedDay`, `cropLoadPct = targetCropLoadPct`,
empty yield history, a `PERENNIAL-<fieldId>` structure at condition 100 with
resale `perennialBlockValueCents`, one `equipment`/`cash` posting, and rollback
on failure.

## Design intent (docs)

`lat.md/crops.md` L144–148: "establishBlock establishes a priced block with a
training system"; "Established blocks contribute to NAV".

## Trace

- **Tool:** `establish_perennial_block`, domain `field_work`, action
  `establish_perennial_block`, phase `M/A/E`
  (`src/farmbench/tools/registry/perennial-blocks.ts` L144–242).
- **Schema:** inline closed (`additionalProperties: false`) listing
  `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/
  `training_system`, `dry_run`; `allOf` requires one of each alias group. Same
  groups are also in `REQUIRED_TOOL_ARGS` (`registry.ts` L603–607) via
  `withDeclaredRequiredArgs`.
- **Availability:** no predicate; provider-visible; admitted.
- **Validation/normalization:** `validateToolArgs` runs the closed schema; the
  handler re-checks `isPerennialCropId`/`isTrainingSystem` and returns
  `UNKNOWN_PRODUCT` with `validKinds`/`trainingSystems` (registry L211–224).
- **Handler:** calls `establishBlock` with `state.clock`.
- **Engine:** `establishBlock`
  (`src/farmbench/engine/perennial-blocks.ts` L397–508):
  - `UNKNOWN_FIELD` if field missing.
  - `UNKNOWN_PRODUCT` if profile/training system invalid.
  - `PRECONDITION_FAILED` if `field.perennialBlock` exists (L413–415).
  - `PRECONDITION_FAILED` if `lastPerennialHarvestYearIndex` or
    `lastPerennialRemovalYearIndex` equals the current year (L419–424).
  - `FIELD_OCCUPIED` if fish pond, `cropStand`, `enterpriseUse` or `energyUse`
    (L426–434).
  - Cost = `perennialBlockValueCents(field, cropId, trainingSystem)` = 
    `max(1, round(acres × 1_800_000 × costFactor))` (L278–289; for apple:
    open_center 1,800,000, vertical_shoot 1,890,000, pergola 2,124,000,
    spur_pruned 1,656,000 per acre).
  - `INSUFFICIENT_FUNDS` when cash < cost (L436–438).
  - Block record set with `establishedYearIndex = clock.yearIndex`,
    `establishedDay = clock.day`, `cropLoadPct = profile.targetCropLoadPct`
    (65), `yieldHistory: []`, optional disease successor stamp (L447–462).
  - Ledger: one `equipment` debit / `cash` credit for cost (L463–479); cash
    recomputed from `accountBalanceCents(ledger, 'cash')`.
  - Structure: `id = blockStructureId(fieldId)` = `PERENNIAL-<fieldId>`,
    `condition: 100`, `resaleValueCents = perennialBlockValueCents(...)`
    (L480–488).
  - Return data includes `costCents`, `navAssetId`, optional successor disease.
- **Rollback:** every rejection returns `{ ok: false, code }` before any state
  array/ledger is built; the tool shell returns the original `state`.
- **Observable:** `get_perennial_status` shows `establishedYearIndex`,
  `trainingSystem`, `yearsToBearing`, `establishmentCostCents`, and the
  structure salvage; `perennialBlockView` shows age/next tool.

## Evidence matrix

| Claim | Source | Evidence |
|---|---|---|
| Tool exposed once, phase M/A/E, closed schema | `registry/perennial-blocks.ts` L144–242 | source-verified |
| Occupied field rejected | `perennial-blocks.ts` L413–434 | source-verified |
| Cash check uses training-cost-scaled value | L278–289, L436–438 | source-verified |
| Block initialised with target load and empty history | L447–462 | source-verified |
| One equipment/cash posting | L463–479 | source-verified |
| `PERENNIAL-<fieldId>` structure at condition 100 | L273–276, L480–488 | source-verified |
| Failure path mutates nothing | L405–438 (early returns) | source-verified |
| NAV inclusion | `scoring.ts` L884–895, L1022–1060 | source-verified (effective basis: FY-APP-01) |

## Gate checklist

- Exposed: PASS.
- Reachable: PASS (cash is the only economic gate; phase M/A/E).
- Executed: PASS — synchronous mutation + single ledger post.
- Effective: PASS — persisted block and NAV structure.
- Observable/recoverable: PASS — specific codes; `INSUFFICIENT_FUNDS` is
  recoverable by earning cash; `FIELD_OCCUPIED` names no enabling tool (Low
  friction).
- Settled: PASS — one posting; NAV carries the structure.
- Edge: `establishBlock` does not check an active `field.intercrop` (FY-APP-02).

## Outcome

**Functional** establishment. Note that the cash threshold is
`acres × establishmentCostCentsPerAcre × training costFactor`, i.e. it differs
from the prompt's un-factored wording by design (pergola costs 18% more,
spur_pruned 8% less).

Evidence class: `source-verified`. Runtime: not re-probed.

