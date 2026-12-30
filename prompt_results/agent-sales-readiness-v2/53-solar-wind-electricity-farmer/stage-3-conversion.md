# Stage 3 — Conversion

**Question:** is `convertFieldToEnergy` a real state mutation that creates an
income-bearing asset?

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises / Energy lifecycle)
  — `convertFieldToEnergy` records a solar/wind site and a structure (so NAV
  and forced-liquidation haircuts apply), stops crop development via
  `energyUse`, and books the 10% decommission liability once behind a
  `decommission-book:` once key.

## Source trace

- `convertFieldToEnergy` — `src/farmbench/engine/diversified-enterprises.ts:823`.
- Tool handler `convert_field_to_energy` —
  `src/farmbench/tools/registry/diversification.ts:218`, registered in
  `src/farmbench/tools/registry.ts:196`.
- Gates: `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `FIELD_OCCUPIED`,
  `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` (with `enablingTool:
  'borrow_operating_line'`).
- State writes: field `energyUse`, `state.structures` entry, and balanced
  ledger postings (`energy-capital:` → debit `equipment` / credit `cash`;
  `decommission-book:` → debit `losses` / credit `accounts_payable`).
- Crop exclusion is enforced downstream: `src/farmbench/engine/agronomy.ts:1365`
  and `:2126` skip crop development for `field.energyUse !== undefined`.

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- `convert_field_to_energy` on `F-001`, 1 acre solar → `code: OK`.
- Cash 10,000,000 → 9,100,000 (delta −900,000 = capital).
- `accountsPayable: 90000`, `equipment: 900000` (both posted).
- `fieldEnergyUse: { technology: "solar", installedYearIndex: 0, installedDay: 1 }`.
- Structure `ENERGY-0-1` created with `resaleValueCents: 540000`.
- The site is income-bearing: it settles `69984c` at day 365 (stage 5).
- Replay `convert_field_to_energy` → `ALREADY_CONVERTED` (no double booking).

## Verdict

**Pass with a low-severity reporting defect (F-53-3).** Conversion is a genuine
state mutation: it spends cash, books the asset and liability, locks the field
out of cropping, and creates a site that produces settled revenue.

## What works

- All gates return actionable codes; the insufficient-funds path names
  `borrow_operating_line`.
- Staged conversion via `acres` is supported (the 40-acre default is
  unaffordable on seed-1 cash, but a 1-acre stage is affordable).
- Replay protection is an actual ledger once key, not an in-memory flag.

## What is broken/missing and fix

- **F-53-3:** the success `data.cashCents` echoes the pre-conversion balance
  (10,000,000) while the state is 9,100,000. Fix at
  `src/farmbench/engine/diversified-enterprises.ts` (return block of
  `convertFieldToEnergy`): report post-posting cash via
  `accountBalanceCents(ledger, 'cash')`.

