# Stage 3 - Conversion

Question: `convertFieldToEnergy` - is it a real state mutation that creates an income-bearing asset?

## What works

- `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:639+`) is a full mutation, not a notice:
  - refuses a field with a crop stand (`FIELD_HAS_CROP`, enabling `terminate_crop`), an already converted field (`ALREADY_CONVERTED`), a full record cap, and insufficient cash (`INSUFFICIENT_FUNDS` with `borrow_operating_line`);
  - clamps requested acres to the field (`energyConversionQuote`, 168-206);
  - creates an `EnergySite` with capacity, performance ratio, capital, annual revenue and decommission liability;
  - posts `equipment` debit / `cash` credit for the capital behind an `energy-capital:` once key, and books the decommission liability to `losses` / `accounts_payable` behind a `decommission-book:` once key (`diversified-enterprises.ts:686-760`);
  - records `field.energyUse` so the field stops cropping, and adds a structure so NAV and forced-liquidation haircuts apply (`lat.md/enterprise-economics.md` energy section).
- A replay cannot mint a free site: the once keys are checked before the asset is added (`diversified-enterprises.ts:695-710`).

## What is broken or missing

- No defect found: capital, liability, site, structure and field seam are written together, and the tool is reachable (`convert_field_to_energy`, `src/farmbench/tools/registry/diversification.ts:189-260`).

## Fix

No fix required.
