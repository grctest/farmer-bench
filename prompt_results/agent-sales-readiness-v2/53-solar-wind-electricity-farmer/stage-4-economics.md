# Stage 4: Economics — The solar-wind-electricity farmer

**Stage verdict: works.** Capital, annual revenue, payback, NAV delta and decommission terms are published and consumed on the live path.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` specifies capital and decommission terms; the prompt asks whether `ENERGY_ECONOMICS` defines a real cash obligation.

## What the current source actually does
- **source-verified:** `src/farmbench/engine/diversified-enterprises.ts:81-105` publishes `ENERGY_ECONOMICS` (solar 900,000c capital / 120,000c annual per acre; wind 1,400,000c / 160,000c) and `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4`; `#energyPaybackYears` and `#energyNavDeltaCentsPerAcre` consume it.
- **runtime-probed:** `get_enterprise_status` reports payback 7.5 (solar), 8.75 (wind) and NAV deltas -330,000c / -540,000c per acre; conversion debited exactly 900,000c for one solar acre.
- **source-verified:** the capital and decommission entries are posted through `src/farmbench/engine/finance.ts#postLedgerEntry` in `convertFieldToEnergy`, so the terms are a cash obligation, not a label.

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens53b.ts`
- Seed: `1`
- Observed ledger delta: cash -900,000 at conversion; +136,112 at settlement (one acre)
- Source symbols inspected: `src/farmbench/engine/diversified-enterprises.ts#ENERGY_ECONOMICS`, `#energyPaybackYears`, `#energyNavDeltaCentsPerAcre`, `src/farmbench/engine/ledger.ts#postLedgerEntry`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
