# Stage 9 — Specific duties: lease forms

## Scope

Fixed cash rent, flex, crop-share and pasture/grazing are distinct, selectable and settle
differently. Crop-share shares production risk and revenue; flex responds to a published index or
yield basis; grazing leases affect the land state; no two forms collapse into the same cash amount.

## Evidence matrix

| Gate | Form | Detail | Evidence class | Result |
|---|---|---|---|---|
| Exposed | fixed | `create_lease structure:'fixed'` (default) | source-verified | pass (but structure not in provider schema, LL-H1) |
| Exposed | flex | `create_lease structure:'flex'`; settles via `settle_crop_share` | source-verified | schema hidden (LL-H1) |
| Exposed | crop_share | `create_lease structure:'crop_share'`; settles via `settle_crop_share` | source-verified | schema hidden (LL-H1) |
| Exposed | grazing | `lease_pasture` (per acre or per AUM) | source-verified | pass |
| Reachable | schema | `create_lease` provider schema omits `structure`; `ALL_TOOL_ARG_KEYS` contains it so dispatch accepts it when sent | source-verified | **fail (LL-H1)** |
| Executed — fixed | day-1/day-215 installments via `leaseRentNight` | source-verified | pass |
| Executed — flex | `flexLeaseRentWithTriggerCents({baseRentCents, revenueCents, triggerCents, bonusSharePct})`, then `Math.max(settled, annualRentCents)`; revenue from `leasedFieldRevenueCents` (posted crop_sales) | source-verified | pass but one-sided (never below base) |
| Executed — crop-share | `settle_crop_share` requires a graded bu lot, reserves quantity, Night `settleDueCropShare` sells the delivered quantity at the engine graded quote and splits 50/50 (`cropShareSettlement`, `CROP_SHARE_FIFTY_FIFTY_PCT`) | source-verified | pass |
| Executed — grazing | `createLeaseAgreement(structure:'grazing', basis:'per_acre'|'per_aum')`, materialises a pasture field with `pastureAcres` and `forageKgHa`, priced via `grazingLeaseCents`/`clampAnimalUnitMonths` | source-verified | pass |
| Effective — distinct cash | fixed and grazing both return `annualRentCents` from `leaseStructureSettlement`; flex stays ≥ base; crop-share is 50% of realised revenue | source-verified | grazing ≡ fixed cash schedule (LL-M8) |
| Effective — risk sharing | crop-share splits delivered bushels (production/price risk); flex revenue trigger is one-sided upside | source-verified | partial |
| Effective — land state | grazing sets `field.pastureAcres`/`forageKgHa`; crop-share reserves lots through `cropShareReservedQuantity` so other paths cannot consume them | source-verified | pass |
| Observable | `get_lease_status` publishes `structure`, `basis`, `animalUnitMonths`, `rateCentsPerAum`, `upcomingRent`, `settlements`; `pendingLeaseSettlements` quotes landlord cents | source-verified | pass |
| Settled | `settleDueCropShare` posts `rent`/`cash` for flex and the crop-share share; `leaseRentNight` posts fixed/grazing | source-verified | pass |
| Repeatable | no per-lease-year once key for flex/crop-share settlement (skip/duplicate) | source-verified | **fail (LL-C2)** |

## Complete trace

- `create_lease` → `createLeaseAgreement(structure)` → `state.leases.agreements`.
- `lease_pasture` → `createLeaseAgreement(structure:'grazing')` + `fields`/`land.parcels`.
- `settle_crop_share` → scheduled item `CROP_SHARE_SETTLEMENT_KIND` + `programsState.funds`
  (`cropshare_<id>_…`) → Night `settleDueCropShare` → `sellSpotLot` + `cropShareSettlement`.
- `leaseRentNight` → fixed/grazing installments.

## Findings

- LL-H1: `structure` missing from the `create_lease` provider schema.
- LL-C2: flex/crop-share settlement not enforced per lease-year.
- LL-M8: grazing settles identically to fixed.
- LL-M7: negotiated leases are always fixed.
- LL-M1: grazing lease not bound to the named lessor.

## Status

**Partially functional** — all four forms exist in the engine and settle differently in the
general case; flex/crop-share selection is hidden from the provider schema and their obligations
are not enforced. Evidence: source-verified.
