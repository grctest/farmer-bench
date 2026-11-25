# Stage 3 — Conversion

`convertFieldToEnergy` is a genuine state mutation: it charges capital, stops crop use, records the site, appends a structure and a decommission payable. Staged conversion down to one acre makes the seed-1 starting cash sufficient, which removes v1's hard affordability block.

## What works

- The handler (`src/farmbench/tools/registry/diversification.ts:78-115`) validates technology and forwards `fieldId`, `technology`, `acres` and the state clock to `convertFieldToEnergy`. `acres` is reachable via `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:346-477`). [[lat.md/tool-domains#Schema fallbacks]]
- `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:509-659`) rejects cropped/energy fields (`:522-531`), computes a staged quote (`:536-553`), posts equipment/cash and losses/accounts_payable (`:558-583`), writes `field.energyUse` (`:599-607`), appends a structure valued at 60% of capital (`:614-624`) and an `EnergySite` (`:584-598,630-636`).
- The result reports `navDeltaCents`, `paybackYears`, `capitalCents`, `annualRevenueCents` and decommission totals (`:638-657`), and `INSUFFICIENT_FUNDS` includes `requiredCents`, `cashCents`, `maxLineCents`, `minStageAcres` and an enabling tool (`:539-552`).
- A 1-acre solar stage costs 900,000c (`ENERGY_ECONOMICS.solar.capitalCentsPerAcre`, `:80`) versus 10,000,000c opening cash, so a seed-1 agent can actually start.

## What is broken or missing for an AI agent

- The `markets` domain conversion tool has no `dry_run` preview of the staged quote even though `energyConversionQuote` exists; the agent must call and commit to see the exact capital number beyond `get_enterprise_status`.
- `field.energyUse` is written but conversion does not cancel or rebind work orders already targeting the field; an active crop work order could be stranded.
- **F-02:** no runtime scenario converts a field, so affordability and settlement are source-verified only.

## How to fix

1. Add a read tool (or `dry_run`) returning `energyConversionQuote` for a given field/technology/acres.
2. Cancel/rebind field-bound work orders on conversion and assert the state invariant.
3. Add the `energy_year` driver spec (F-02).

## Evidence

`src/farmbench/tools/registry/diversification.ts:78-115`; `src/farmbench/engine/diversified-enterprises.ts:156-195,509-659`; `src/farmbench/tools/input-schema-fallbacks.ts:346-477`; `src/farmbench/engine/scenario.ts:37-38`. [[lat.md/enterprise-economics#Diversified enterprises]] Probe unavailable (EIO), see F-09.
