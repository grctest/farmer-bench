# Stage 1 - Identity and metering authority

**Verdict: Fully functional** (with the "no purchasable meter" claim confirmed).
**Evidence class: source-verified.** No runtime probe was performed.

## Question

Is there any "power export" field-conversion site or purchasable meter asset, and are the tariff/share constants and the meter-reading helpers real?

## Evidence matrix

| Trace item | Evidence |
|---|---|
| Claim under test | The meter is a converted field or a purchasable asset. |
| Finding | **Withdrawn/absent.** `ENERGY_TECHNOLOGIES = ['solar','wind']` (`src/farmbench/engine/diversified-enterprises.ts:82`); no tool buys or converts a meter. `power_export` appears only as a collateral id in `powerExportLienBlock` (`src/farmbench/tools/registry/diversification.ts:82-95`). |
| Constants | `POWER_EXPORT_CENTS_PER_KWH = 8`, `POWER_BUY_CENTS_PER_KWH = 8` (`src/farmbench/engine/power-system.ts:56`, `:59`), `ENERGY_GRID_EXPORT_SHARE = 0.5` (`diversified-enterprises.ts:284`). |
| State | `PowerState` meter fields on `extendedSystems.power` (`power-system.ts:28-53`). |
| Helpers | `creditPowerExportMeter` (`:524`), `powerExportQuoteCents` (`:596`), `settlePowerExport` (`:634`). |
| Observation | `get_power_status` (`src/farmbench/tools/registry/operations.ts:874-944`) publishes `exportQuote`, grid share, due day; `get_enterprise_status` publishes the per-site rows and export share (`diversification.ts:476-504`). |
| Invariants | Meter fields bounded and non-negative, sequence ordering (`invariants-extra.ts:351-391`). |
| Exact symbols | `POWER_EXPORT_CENTS_PER_KWH`, `POWER_BUY_CENTS_PER_KWH`, `ENERGY_GRID_EXPORT_SHARE`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`. |

## Trace

1. The only writers of the meter are `creditPowerExportMeter` (called by the energy settlement) and `settlePowerExport` (zeroes it on payout).
2. `get_power_status` reads the meter through `powerExportQuoteCents`, never from caller input.
3. No conversion path or catalog entry names `power export` as a technology; a claim otherwise is the finding, and none was found in source.

## What holds

- The meter is financial state, not an asset that can be bought.
- The constants are published and used.
- Reads are state-derived.

## Gaps

None for this stage. (The tariff's catalog authority is nominal - EN-PE-06.)
