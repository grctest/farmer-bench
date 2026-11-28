# Stage 6: Export path — The net-metering farmer

**Stage verdict: works.** Two live export tools settle metered kWh to cash; the prompt premise that no export tool exists is stale.

## Intent from the design docs
`lat.md/enterprise-economics.md#Diversified enterprises` and `lat.md/marketing-channels.md#Direct channels` are the intended owners of a produced-power sale.

## What the current source actually does
- **runtime-probed:** after a one-acre solar settlement credited 8,507 kWh to the export meter, `sell_power_export` -> OK, `exportKwh:8507`, `tariffCentsPerKwh:8`, `creditCents:68056`, cash +68,056 and other_income +68,056.
- **runtime-probed:** a second call -> `NO_POWER_EXPORT`, cash delta 0 — no double payment; the alias `settle_power_export` shares the same settlement engine.
- **source-verified:** `src/farmbench/tools/registry/diversification.ts:245` (`sell_power_export`) and `:310` (`settle_power_export`) call `src/farmbench/engine/power-system.ts#settlePowerExport`; `#creditPowerExportMeter` is fed by `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (`exportKwh = 50% of generation`).

## Probe (fixed seed)
- Command: `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-lens54b.ts`
- Seed: `1`
- Observed ledger delta: cash +68,056; other_income +68,056; second call 0
- Source symbols inspected: `src/farmbench/tools/registry/diversification.ts#sell_power_export`, `#settle_power_export`, `src/farmbench/engine/power-system.ts#settlePowerExport`, `#creditPowerExportMeter`

## Fix / residual gap
See `findings-and-fixes.md` for the severity-ranked fix tied to this stage. A passing stage needs no code change; an advisory or dead stage names the live consumer that must be added.
