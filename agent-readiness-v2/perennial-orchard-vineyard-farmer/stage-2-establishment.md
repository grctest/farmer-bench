# Stage 2 — Establishment

**Question:** Does `establish_perennial_block` really turn a field into a priced block, post capital, change NAV as documented, and stop the field behaving like an annual crop?

**Answer:** The state mutation and ledger posting are real and the field gains a `perennialBlock` record. The headline v1 defect is **FIXED**: the block is now carried as a NAV-bearing structure, so establishment is NAV-neutral instead of destroying the full cost. What remains: every profile is unaffordable at the opening balance, the field does not stop behaving like annual crop land, and the block's NAV value never appreciates with age/bearing.

## Intended design

`lat.md/crops#Orchard and perennial husbandry` describes `establishBlock` as establishing "a priced block with a training system" and states orchard ids "stay out of the annual crop catalog and never enter catalog-validated planting paths." `lat.md/crop-operations#Valuation and moisture` names `perennialStandValueCents` as stand valuation; `lat.md/scoring#NAV and outcomes` says NAV is the single source of truth; `lat.md/land-water#Parcels and ownership` notes land value is part of `scoreFarmRun`.

## What works now

- `establish_perennial_block` is registered (order 147, domain `field_work`, phase `M/A/E`) with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system` aliases (`src/farmbench/tools/registry/perennial-blocks.ts:24-57`). Probe: all aliases resolve.
- Engine validation is real: unknown field → `UNKNOWN_FIELD`, unknown product/training system → `UNKNOWN_PRODUCT`, existing block → `PRECONDITION_FAILED`, insufficient cash → `INSUFFICIENT_FUNDS` (`src/farmbench/engine/perennial-blocks.ts:151-167`).
- On success it writes a bounded `PerennialBlockState` (`cropId`, `trainingSystem`, `establishedYearIndex`, `establishedDay`, `cropLoadPct`, `yieldHistory`) onto `field.perennialBlock` (`:168-179`) and posts a balanced ledger entry (debit `equipment`, credit `cash`, recompute `finance.cashCents` from the ledger) (`:180-192`, `:208-211`).
- **FIXED (B-01): NAV now counts the block.** `establishBlock` constructs a `blockAsset` structure with `id: PERENNIAL-<fieldId>`, `resaleValueCents = acres × establishmentCostCentsPerAcre` and appends it to `state.structures` (`src/farmbench/engine/perennial-blocks.ts:110-125`, `:193-207`). `src/farmbench/engine/scoring.ts#collectRawSums` sums `state.structures[].resaleValueCents` into the `structures` bucket (`:115-118`), and `FORCED_LIQUIDATION_HAIRCUTS` applies a 0.5 haircut to structures (`:249-252`). Probe: `NAV before=26,934,344¢ → after=26,934,344¢` (delta **0**); `structures` bucket 6,500,000¢ → 78,500,000¢ (+72,000,000¢, the exact apple cost). v1's "NAV falls by the entire cost" is resolved.
- Orchard ids remain outside the closed annual crop catalog: `CROP_IDS` is a 15-entry annual/forage union with no apple/grape/peach/cherry (`src/farmbench/catalog/schemas.ts:43-59`), so no catalog-validated `plant_field` path can plant them.
- Published costs and ages are internally coherent (`src/farmbench/engine/perennial-blocks.ts:16-81`): apple 4 yr / 1,800,000¢/ac, grape 3 yr / 2,200,000¢/ac, peach 3 yr / 1,500,000¢/ac, cherry 5 yr / 2,000,000¢/ac; four valid training systems (`:84-89`).

## What is broken or missing now

1. **Unpayable at the default opening (still-open).** Seed 1 opens with 10,000,000¢ cash and 27,486,000¢ NAV on one 40-acre field; block costs are 60,000,000–88,000,000¢. Probe: all four profiles returned `INSUFFICIENT_FUNDS` on day 1. `request_credit {product:'equipment_term', amountCents:80,000,000}` still disburses after a 7-day lag (probe: day 9 establishment `OK`). Unlike v1, the credit-funded run no longer bankrupts within days — it now survives to day 365 — but it ends **−18,900,843¢** versus **−5,418,655¢** for the no-block control, so the orchard makes the season ~13.5M¢ worse.

2. **The field does not stop behaving like an annual crop (still-open).** A grep of every `perennialBlock` use shows no planting tool consults it — usages are confined to `perennial-blocks.ts`, the state seam/invariants, observation, agronomy's quality factor, scoring/valuation and zone-nav. `plant_field` on a block field is still legal and produces a normal `CropStand`. The docs' "orchard ids stay out of the catalog" is true, but the stronger implication that a block field is dedicated perennial land is not implemented.

3. **Block NAV never appreciates (still-open).** `perennialBlockValueCents` is `acres × establishmentCostCentsPerAcre` with no age/bearing factor (`src/farmbench/engine/perennial-blocks.ts:115-125`); `perennialStandValueCents` (`src/farmbench/engine/crop-valuation.ts:57-85`) is an alfalfa-style `CropStand` valuation and is never applied to `field.perennialBlock`. So a block contributes a flat cost-basis value at every age, not an appreciating orchard asset.

4. **Capital is still booked to `equipment` (still-open, cosmetic).** The ledger debit remains `equipment` (`src/farmbench/engine/perennial-blocks.ts:186-189`); NAV now sees the parallel `structures` entry, so the account label is misleading but harmless to NAV. There is no dedicated `perennialBlocks` NAV bucket or `get_nav_breakdown` line.

## Exact fixes

- Calibrate `establishmentCostCentsPerAcre` (or add small starter parcels / staged per-acre establishment) so at least one profile is affordable from the 10,000,000¢ opening without a credit that worsens profit. Source: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES`.
- Gate `plant_field` / zone planting on `field.perennialBlock` with an explicit `BLOCK_FIELD_OCCUPIED` code (or document and tool an intended orchard+intercrop seam).
- Add an age/bearing factor to `perennialBlockValueCents` and expose a dedicated `perennialBlocks` NAV bucket (with a forced-liquidation haircut) so a maturing orchard appreciates toward bearing; keep `SCORING_POLICY_VERSION`/`SCORING_POLICY_HASH` (`src/farmbench/engine/scoring.ts:282-297`) in mind.
- Return the resulting NAV delta from `establishBlock` data (`src/farmbench/engine/perennial-blocks.ts:213`) so the agent sees the asset swap explicitly.

**Severity:** High — establishment is the entry to the whole tech tree; it is NAV-correct now but remains unaffordable and does not dedicate its field. See [findings-and-fixes.md](findings-and-fixes.md) B-01, S-02, S-05.
