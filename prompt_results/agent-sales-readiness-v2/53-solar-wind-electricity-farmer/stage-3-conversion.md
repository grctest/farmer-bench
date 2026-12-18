# Stage 3 - Conversion

- Status: **works mechanically**, with staging and field-integration defects.
- Docs: `lat.md/enterprise-economics.md` (Diversified enterprises, Energy
  lifecycle), `lat.md/land-water.md` (Farm utilities).
- Seed: `1`. Probe: dispatcher `convert_field_to_energy` on the 40-acre opening
  field `F-001` with `acres: 1`.

## What works

- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` is a
  real state mutation, not a notice. On the probe it posted
  `capitalCents: 900000` (cash 10,000,000 -> 9,100,000), appended
  `ENERGY-0-1` to `extendedSystems.diversified.energySites`, appended a structure
  `{id, capacityUnit: 'acres', condition: 100, resaleValueCents: 540000}`, and set
  `field.energyUse = {technology, installedYearIndex, installedDay}`.
- Capital and decommission postings are once-keyed
  (`energy-capital:<site lifecycle>` and `decommission-book:<site lifecycle>`,
  lines 495-505, 757-784); a replay is refused with `ALREADY_CONVERTED`.
- The field stops crop development: `src/farmbench/engine/agronomy.ts` skips a
  field with `energyUse` in both the scalar pass (lines 1332-1338) and the zoned
  pass (lines 2091-2098). Field-work orders are refused with
  `FIELD_IS_ENERGY_SITE` (`src/farmbench/tools/registry-work-orders.ts`, lines
  964-966), and housing/pasture assignment refuses the field
  (`src/farmbench/engine/housing.ts`, lines 600-602).
- A field with a standing crop is refused with `FIELD_HAS_CROP` and
  `enablingTool: terminate_crop` (lines 695-700).

## What is broken or missing

1. **A staged conversion idles the whole field and cannot be extended.**
   `acres: 1` creates a 1-acre site but sets `energyUse` on the whole 40-acre
   field (probe: `field.acres: 40`, `site.acres: 1`, `staged: true`). The other
   39 acres can no longer be cropped, and a second call returns
   `ALREADY_CONVERTED` (lines 702-704), so capacity can never be added to the
   same field. `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote`
   prices only the staged acres while the agronomy gate removes all of them.
2. **Conversion does not check competing field enterprises, while they check
   energy.** Pond (`src/farmbench/engine/animal-enterprises.ts`, line 321),
   perennial block (`.../perennial-blocks.ts`, lines 427-428), protected
   structure (`.../protected-cultivation.ts`, line 224) and transplant use
   (`.../transplants.ts`, line 470) all refuse an energy field, but
   `convertFieldToEnergy` checks only `cropStand` and `energyUse` (lines
   692-708). Enrolling those first and converting afterwards double-books one
   field. Conservation easement enrollment also checks only `enterpriseUse`
   (`src/farmbench/engine/land-enterprises.ts`, line 230; field selection line
   810), so an easement and an energy site can coexist.
3. **No labour or work-order cost.** Capital, structure and liability are
   booked instantly with no owner hours, crew, or scheduler order, unlike
   `build_structure` or a construct order. The lat.md "priced capital, labour and
   obligations" description holds for agritourism but not for energy.
4. **Capital is posted to `equipment`** (lines 757-766) while the NAV asset is a
   structure worth 60% of that. The ledger asset and the NAV asset disagree (see
   stage 7 for the retirement consequence).
5. **No power gate.** `buildDigester` refuses when `powerAvailable(state)` is
   false (lines 1140-1150); conversion has no such check.

## Fix

- If `acres` is supported, keep the un-converted remainder croppable: store a
  `convertedAcres` on `energyUse` and make the agronomy gate skip only that
  share, or refuse staged conversion and require whole-field capital.
- Allow adding capacity to an existing site (upsert by field) or return a
  specific `STAGE_NOT_EXTENDABLE` instead of the generic `ALREADY_CONVERTED`.
- Mirror the other enterprises' checks: refuse `enterpriseUse`, `perennialBlock`,
  pond fields, protected structures and active land-enterprise enrollment with a
  named enabling tool.
- Price conversion with an owner-hour or construct work-order charge, or
  document it explicitly as an instant capital purchase.
- Post capital to a structures/energy-asset account, not `equipment`.
