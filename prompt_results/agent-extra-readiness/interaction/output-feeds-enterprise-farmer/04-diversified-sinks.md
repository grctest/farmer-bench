# Stage 4 - Diversified sinks

Prompt stage 4: trace `applyDigestate` and `convertFieldToEnergy`; do these
actually consume field/output quantities and post their effects once?

## What works

Both have live callers in the diversification tool registry
(`tools/registry/diversification.ts:235` for `convert_field_to_energy`, `392`
for `apply_digestate`).

`convertFieldToEnergy` (`engine/diversified-enterprises.ts:639-760`):

- Refuses unknown fields, fields with a whole-field crop stand, and fields
  already converted (`645-668`).
- Bounds the site count (`MAX_ENERGY_SITES`, `669-671`) and prices the
  conversion from state (`672-675`).
- Refuses a replay with ledger once keys before adding the asset
  (`717-728`) - a conversion cannot mint a free second site.
- Posts the capital and the decommission liability under their own once keys
  (`729-748`), then stamps `field.energyUse` so agronomy skips the field
  (`agronomy.ts:1301-1308`).

`applyDigestate` (`engine/diversified-enterprises.ts:1513-1622`):

- Requires an installed digester (`1518-1527`) and refuses energy fields
  (`1531-1536`).
- Is once per field per crop day via `lastDigestateYearIndex`/`lastDigestateDay`
  (`1528-1545`), refusing with `ALREADY_APPLIED` and an enabling tool.
- Consumes the digestate lot through `consumeInventoryQuantity`
  (`1565-1570`) - the lot is fully removed when exhausted - and moves its book
  value `inventory -> fertilizer` exactly for the applied kilograms
  (`1571-1587`).
- Applies real agronomic effects: soil nitrogen and residue
  (`1588-1607`), then stamps the field.
- The digestate lot itself is minted once per digester-year by
  `settleBiogasRevenue`, guarded by a settlement once key and the digester's
  `lastSettledYearIndex` (`1214-1335`, mint at `1321-1328`).

## What is broken or missing

1. **OF-01 - energy conversion ignores zoned and perennial crop truth.**
   `convertFieldToEnergy` checks only `field.cropStand` (`645-651`). A zoned
   field's crop lives on `zone.cropStand` (`engine/crop-zone-commit.ts:773-870`),
   and zoned D/E work deliberately skips the whole-field completion
   (`scheduler/index.ts:2585-2606`), so a field with a live zoned crop normally
   has no field-level stand. A field carrying a `perennialBlock` is likewise
   accepted. After conversion agronomy skips the field
   (`agronomy.ts:1301-1308`), so the zone/perennial crop never advances, yet
   the zone tools still see it.
2. **OF-06 - the digestate daily stamp is set even for a partial application.**
   `appliedKg = min(lot.quantity, max(1, round(acres)))` (`1546-1553`). If the
   lot holds fewer kilograms than the field's acreage, only the lot is applied,
   but the field is stamped for the day (`1596`, `1618`), so the agent cannot
   top up until tomorrow.
3. **Digestate book value is expensed at application, not credited as a
   nutrient benefit.** Applying it debits `fertilizer` for the lot value
   (`1571-1587`); the yield benefit arrives only later through crop revenue.
   This is internally consistent (it matches the cash paid at production) but
   worth knowing when reading enterprise profit: the digestate's nutrient value
   never appears as a positive line.

## Fix

- Extend the conversion guard to `field.zones?.some((zone) => zone.cropStand !== undefined)`
  and `field.perennialBlock !== undefined`, returning the same
  `FIELD_HAS_CROP` code with a terminate/perennial-harvest enabling tool
  (OF-01).
- Stamp the day only when the field's target rate was fully applied, or record
  `appliedKg` on the stamp so a second call can apply the remainder (OF-06).
- Leave the digestate accounting as is, but state the convention in the
  enterprise status note.
