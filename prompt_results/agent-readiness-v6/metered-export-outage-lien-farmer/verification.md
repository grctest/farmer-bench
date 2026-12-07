# Verification - metered-export-outage-lien farmer

## What was verified

- Both export tool names share one handler (`settlePowerExportTool`) and one lien gate (`powerExportLienBlock`) (`diversification.ts:83-145,299-322`).
- Caller price/quantity args are ignored (`diversification.ts:107-109`).
- `power_outage` is a real catalog event id wired to `reportGridOutage` (`events.ts:426-433,1138-1147`).
- Outage nights burn fuel and post a utilities ledger entry only when the generator carries (`power-system.ts:342-381`).
- `cause` is normalized (`power-system.ts:268-283`).
- Pledge/release notice ids use a sequence, not array length (`finance-credit.ts:813,834,888,935`).
- Generator registration constants are `20 kW` / `100 L` (`power-system.ts:98-99`).

## What was not verified

- No 365-day run, dispatcher probe, `bun test` or check chain (not authorized / not run). Runtime "not re-probed".
- The complete forced-liquidation NAV basis and every asset bucket were not re-derived line by line; only the power availability factor and the lien/settlement path were traced.
- Whether a compound-disaster `power_outage` step and a catalog `power_outage` event can double-report in one day was not resolved from source.

## Search queries used

- `grep` over `src/farmbench/**/*.ts` for `sell_power_export|settle_power_export|lienSaleGuard|GENERATOR_REGISTRATION_KW|GENERATOR_REGISTRATION_FUEL_L|power_outage|generator_auto_transfer|generatorUsable`.
- `grep` for `GRID_OUTAGE_EVENT_IDS|STORM_OUTAGE_EVENT_IDS|GRID_OUTAGE_DAYS`.
- `grep` in `finance-credit.ts` for `NOTICE-LIEN|LIEN-|lien|nextCreditSequence`.

## Evidence summary

| Claim | Class | Anchor |
| --- | --- | --- |
| Shared settlement + lien gate | source-verified | `diversification.ts:100-145,299-322` |
| Outage cuts grid | source-verified | `events.ts:1138-1147`, `power-system.ts:256-305` |
| Fuel burn is real | source-verified | `power-system.ts:351-381` |
| Cause normalized | source-verified | `power-system.ts:268-283` |
| generatorUsable trusts flag | source-verified | `power-system.ts:143-147` |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
