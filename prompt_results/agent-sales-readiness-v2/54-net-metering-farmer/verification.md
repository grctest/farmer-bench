# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
including a fixed-seed (`--seed 1`) dispatcher probe.

## Source symbol anchors

| Anchor | Present | Exported | Live caller outside its module |
|---|---|---|---|
| `src/farmbench/engine/power-system.ts#powerAvailable` | yes | yes | yes — `automation.ts`, `automation-assets.ts`, `farm-security.ts`, `diversified-enterprises.ts`, `herd-health-programme.ts` |
| `src/farmbench/engine/power-system.ts#reportGridOutage` | yes | yes | yes — `events.ts:1149,1255`, `operations.ts:1013` |
| `src/farmbench/engine/power-system.ts#advancePowerNight` | yes | yes | yes — `automation.ts:897` |
| `src/farmbench/engine/power-system.ts#POWER_BUY_CENTS_PER_KWH` | yes | yes | yes — via `catalogPowerPrices` (`diversified-enterprises.ts`) |
| `src/farmbench/engine/power-system.ts#POWER_EXPORT_CENTS_PER_KWH` | yes | yes | yes — via `catalogPowerPrices` (`diversified-enterprises.ts`) |
| `src/farmbench/engine/power-system.ts#catalogPowerPrices` | yes | yes | yes — `diversified-enterprises.ts:440,1164,1227` |
| `src/farmbench/engine/power-system.ts#powerExportQuoteCents` | yes | yes | yes — `diversification.ts`, `observe-views.ts`, `operations.ts`, `scoring.ts` |
| `src/farmbench/engine/power-system.ts#settlePowerExport` | yes | yes | yes — `systems.ts:188`, `diversification.ts:152` |
| `src/farmbench/engine/water-rights.ts#irrigationEnergyCostCents` | yes | yes | yes — `water-rights.ts:1927`, `water.ts:270` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes — `runner/play.ts`, `runner/delegation.ts`, `tools/registry/observe.ts`, `validity/performance.ts` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | — | yes — imported by the tool registry |

Zero-live-caller exported helper found: `creditStandalonePowerSurplus`
(`src/farmbench/engine/power-system.ts:691`) — see `findings-and-fixes.md`
F-01.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/land-water.md#Farm utilities` | yes (line 77) |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/enterprise-economics.md#Final energy settlement guards` | yes (line 67) |

## Probe

- Source: `probes/probe-net-metering.seed1.ts`
- Output: `probes/probe-net-metering.seed1.out`
- Command: `bun prompt_results/agent-sales-readiness-v2/54-net-metering-farmer/probes/probe-net-metering.seed1.ts`
- Seed: `1`
- Execution: 19 s, exit 0. Two single-tick `runTick` calls only (no full-year
  tick loop).

Probe sections executed: `orientation`, `openingPowerStatus`,
`outageNoGenerator` (including the gated `install_security_control`),
`generatorPurchase`, `generatorStatus`, `standaloneSurplusQuote`,
`settleStandaloneNoMeter`, `outageReport`, `observationDuringOutage`,
`outageNight`, `inputMarket`, `electricityOrder`, `waterStatusNoArgs`,
`waterStatusWithPlannedMm`, `conversion`, `earlySettlement`,
`energySettlement`, `powerExport`, `powerExportReplay`, `yearEndAutoNight`.

## Evidence-class ledger

| Claim | Class |
|---|---|
| Power availability blocks `install_security_control` and automation | `runtime-probed` + `source-verified` |
| Outage mutates state and posts fuel cost | `runtime-probed` + `source-verified` |
| No `utility` catalog row; `order_input('electricity')` is `NOT_FOUND` | `runtime-probed` + `source-verified` |
| `get_water_status` rejects `plannedMm` | `runtime-probed` |
| Export meter → NAV receivable → cash at 8 c/kWh | `runtime-probed` |
| Caller price ignored; engine tariff used | `runtime-probed` |
| Year-end Night auto-settles export | `runtime-probed` |
| Standalone generator surplus has no live credit caller | `source-verified` + `runtime-probed` |
| 54 readiness lane is a proxy | `source-verified` |
