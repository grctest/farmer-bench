# Stage 3: Conversion — The solar-wind-electricity farmer

**Stage verdict: works.** Conversion is a real capital debit that creates an income-bearing site and a decommission payable; a full-field conversion is unaffordable at seed-1 opening cash unless the agent sizes the site or borrows.

## Intent from the design docs
`lat.md/land-water.md#Farm utilities` treats energy assets as capital with decommission treatment; `lat.md/enterprise-economics.md#Diversified enterprises` describes field conversion and payback.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (`:559`) posts the capital ledger entry, marks `field.energyUse`, creates a structure and appends an `energySites` record with `decommissionLiabilityCents`.
- **runtime-probed:** seed 1, `convert_field_to_energy {technology:"solar", fieldId:"F-001", acres:1}` -> OK, cash -900,000, losses +90,000 (decommission payable), site `ENERGY-0-1`, `capitalCents:900000`, `annualRevenueCents:120000`, `decommissionLiabilityCents:90000`.
- **runtime-probed:** the same call without `acres` on the 40-acre field is rejected `INSUFFICIENT_FUNDS` with `enablingTool:"borrow_operating_line"`. The enabling tool exists; the agent must size or finance the site.
- **source-verified:** `diversificationToolEntries` exposes the tool at `src/farmbench/tools/registry/diversification.ts:134` and it is spread into the dispatcher at `src/farmbench/tools/registry.ts`.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash -900,000; losses +90,000; site ENERGY-0-1 created
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`, `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
