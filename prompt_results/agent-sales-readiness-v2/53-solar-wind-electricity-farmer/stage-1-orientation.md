# Stage 1 - Orientation

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/diversification.ts` convert handler (`:190-255`), settle handler (`:258-296`), status fields (`:457-502`), `src/farmbench/engine/diversified-enterprises.ts#energyConversionQuote` (166).

## What works

- `convert_field_to_energy` publishes the engine quote in its result: acres, capital, annual contract revenue, payback years, NAV delta and decommission liability (`diversified-enterprises.ts:780-799`).
- The status path reports settlement days, grid export share, contracted floor share and the settlement due day (`diversification.ts:472-502`), and the observation surfaces the energy entitlement through the enterprise status tool.
- Field reads expose `energyUse` once converted, and the structure is visible in the structures list.

## What is broken

Nothing at this stage.

## Fix

None.
