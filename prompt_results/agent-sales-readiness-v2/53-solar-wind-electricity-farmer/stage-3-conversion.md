# Stage 3 - Conversion

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (639-801), `src/farmbench/tools/registry/diversification.ts#convert_field_to_energy` (190).

## What works

`convertFieldToEnergy` is a real mutation, not a notice:

- refuses a field with a crop (`FIELD_HAS_CROP`, enabling `terminate_crop`), an already converted field, a full site book or insufficient cash (enabling `borrow_operating_line`);
- posts capital: debit `equipment`, credit `cash`, behind an `energy-capital:` once key;
- books the 10% decommission: debit `losses`, credit `accounts_payable`, behind a `decommission-book:` once key;
- sets `field.energyUse`, appends an `EnergySite` with capacity/performance, and appends a NAV-bearing structure whose resale is 60% of capital.

Replay is refused because both once keys are checked before any asset is added (`:704-712`).

## What is broken

The capital is debited to `equipment` while the offsetting NAV asset is a *structure* valued at 60% of capital, so the conversion immediately writes down 40% of the capital plus the 10% decommission - a deliberately disclosed negative NAV delta (`navDeltaCents`), but the account classification is inconsistent.

## Fix

Debit a structures/energy-asset account (not `equipment`) so the ledger classification matches the asset record.
