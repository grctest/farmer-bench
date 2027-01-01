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

## Post-implementation verification (2026-12-31)

Re-run against the updated `src/` tree after implementing every finding.

### Commands run

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-net-metering-54.test.ts` | **PASS** — 7 tests, 7 pass, 0 fail (new regression suite for F-01..F-08) |
| `bun test tests/unit/engine/power-seam-view.test.ts tests/unit/catalog/products.test.ts` | `power-seam-view.test.ts` 2 pass; `catalog/products.test.ts` 1 pass, **1 pre-existing unrelated failure** (`products` length 68 vs 75; this test was already stale against the current catalog data) |
| `bun test tests/unit/midfixes-rest-manure-power-waste.test.ts tests/unit/final-finance-energy.test.ts` | All assertions touched by this work pass; 2 **pre-existing unrelated failures** (biogas `NOT_DUE` gate, `manage_manure` `INVARIANT_VIOLATION`) |
| `bun test tests/unit/tools/registry-inventory.test.ts tests/unit/tool-schema-parity.test.ts` | 11 pass, 2 **pre-existing unrelated failures** (8 tool names missing from the shared inventory snapshot; `sell_spot.basis_cents_per_bu` parity). The new `meter_standalone_generation` name is in the snapshot. |
| `bunx biome check <touched files>` | 0 errors on our edited code; **2 pre-existing errors in `observe.ts`** (import sort at line 2 and formatter at ~line 8403, outside this change); only pre-existing warnings elsewhere |
| `lat check` | **PASS** — exit 0, no violations after `lat.md/enterprise-economics.md` update |
| `bun prompt_results/agent-sales-readiness-v2/54-net-metering-farmer/probes/probe-net-metering.v2.seed1.ts` | **PASS** — exit 0, output in `probes/probe-net-metering.v2.seed1.out` |
| `bun /tmp/lens54.ts` (`runLensCounterfactual('54-net-metering-farmer', '3', 1)`) | **PASS** — `pass: true`, `metric: "cash"`, `cashDeltaCents: 2382712`, distinct careful/control hashes, `proxy` absent |

### New probe evidence (`probe-net-metering.v2.seed1.out`)

- `orientation.powerStub`: non-null, `seamPresent: false`, `exportMeterKwh: 0`,
  `exportTariffCentsPerKwh: 8`, `exportCreditCents: 0`, `exportGridDown: false`.
- `standaloneLoop`: quote `enablingTool: meter_standalone_generation`;
  `meterCode: OK`, `meteredKwh: 480`, `exportMeterKwh: 480`; `sellCode: OK`,
  `creditCents: 3840`, `cashDelta: 3840`, `otherIncomeDelta: 3840`.
- `generatorTransfer`: `autoTransfer: false`, `generatorKw: 20`,
  `enablingTool: buy_automation`, `generatorTransferEnablingTool:
  buy_automation`.
- `waterPlan`: `code: OK`, `projectedEnergyCostCents: 134`,
  `energyCostCentsPerKwh: 12`, `settledCostCentsPerMl: 33.23`.
- `exportOpportunity`: after settlement, `row.tool === 'sell_power_export'`
  (plus `evidenced` by the F-05 metered branch), `exportKwh: 295456`.
- `lens`: `proxy: false`, `metric: "cash"`.
- `yearEndAutoNight`: `exportMeterAfter: 0`, `energyNotices:
  ["ENERGY_AUTO_SETTLED"]`, `exportedKwh: 295456`,
  `exportCreditTotalCents: 2363648`. (The year-end period close folds
  temporary income accounts into retained earnings, so the probe records cash
  and the accumulated export credit rather than the closed `other_income`
  bucket.)

### Historical evidence notes

- The original `probes/probe-net-metering.seed1.ts` is kept untouched. Re-running
  it now fails at its `runTick` calls because the engine requires an explicit
  `expected` system set or `allowPartialSystems`; the new v2 probe passes
  `{ allowPartialSystems: true }`. The original captured output remains valid
  audit evidence for the pre-fix tree.
- `docs/reference/scripted-year-baseline.json` was not regenerated (per task
  constraints); its 54-lens row is stale relative to the new real cash lens.
