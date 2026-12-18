# Stage 5 — Capital and NAV

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days (1,460 ticks) · **evidence class: source-verified** (static only; runtime not re-probed).

**Stage verdict: Partially functional (RPA-03 price/gate bypass and RPA-02 fail-open; the NAV accounting itself is sound).** Automation purchases post capital once and carry condition-scaled residuals; sensors carry catalogue-lifetime residuals; `get_nav_breakdown` publishes both bases with a single reconciliation and forced-liquidation haircuts (automation 0.6, sensors 0.5) with no double count. The defect is not the accounting but the existence of a 28× cheaper generator install route that grants the same power seam.

## Evidence matrix

| Claim | Public tool / action | Registration & availability | Handler → engine mutation | Observation / alert | Ledger/NAV | Evidence class |
|---|---|---|---|---|---|---|
| Automation capital posts once | `buy_automation`, `sell_automation`, `service_automation`, phase `'M/A/E'` | `operations.ts` orders 76/76.5/77 | `buyAutomationAsset` posts `equipment`/`cash`; `sellAutomationAsset` posts `cash`/`equipment` at `capital × condition/100` and clears generator power; `serviceAutomationAsset` posts pro-rated `equipment`/`cash` and restores condition | asset rows with `wornOut`, `serviceDue`, `enablingTool` | One balanced posting per action; integer cents | source-verified |
| Sensor residual | `buy_sensor`, phase `'M/A/E'` | `info-economy.ts` order 275 (L275+) | Purchase stores a sensor with install date and cost; `sensorCapitalCents` prices active sensors within catalogue lifetime | `get_nav_breakdown` sensor bucket | Capital posting at purchase; NAV residual only while active/unexpired | source-verified |
| NAV holding/forced, no double count | `get_nav_breakdown`, phase `'*'`, read-only | `observability.ts` order 6.6 (L1447–1514) | Read-only; `computeDetailedNav`, `forcedLiquidationBreakdown`, `reconcileNavBreakdown` | `basisLabels`, `holding`, `forced`, reconciliations, paged lines | `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6`, `.sensors = 0.5`; `powerContinuityCents` optional and neutral without the bucket | source-verified |
| Registered infrastructure generator priced | `register_infrastructure_asset kind=generator` | `infrastructure.ts` order 59.91 | Posts `structures`/`cash` at `infrastructureRegistrationCostCents('generator') = 100,000c`, registers the asset, then `installGenerator(20,100)` | asset row in `get_infrastructure_status` | NAV via `infrastructureAssetNavValueCents` at registration cost × condition | source-verified — **RPA-03** |
| Invariants | internal | `assertStateInvariants` | `assertUniqueIds` for work orders/land/structures; `assertPowerAvailabilityParity`; `assertInfrastructureState` validates kind/due/condition | n/a | Rejects unique-id or availability-factor drift | source-verified |

## Complete trace

1. `automationCapitalCents` (`scoring.ts:349–359`, internal) sums `profile.capitalCents × clamp(conditionPct)/100` for installed assets; a worn or sold asset loses residual value. `sellAutomationAsset` (`automation-assets.ts:552–606`) removes the asset, credits cash/debits equipment, and clears generator `generatorKw`/`generatorFuelL`/`autoTransfer` so a sold generator cannot keep supplying free backup (resolved item).
2. `sensorCapitalCents` (`scoring.ts:362–380`) uses `SENSOR_CATALOG` lifetime from the persisted install date; an expired device contributes zero even if its `active` flag was never cleared by the sensing mirror.
3. `assembleNav` applies one rounded haircut per bucket (`scoring.ts:880–905`); `FORCED_LIQUIDATION_HAIRCUTS` (L1054–1080) sets automation 0.6, sensors 0.5, with par buckets at 1. `environmentalQualityBreakdown` adds signed `powerContinuityCents = -automationCapitalCents × (1 - availability)` only when the opt-in `availabilityFactor` is below 1 (`scoring.ts:680–687`), so the default path is neutral and a written-down asset is not counted twice.
4. `get_nav_breakdown` returns `basis:'holding'`, `totalCents`, named components, `memoOnly`, `reconciliation`, `holding`, `forced`, and paged zones/lots/heads (`observability.ts:1482–1514`). Paging is capped at 25 with a specific `BATCH_TOO_LARGE` code.
5. **RPA-03:** `infrastructureRegistrationCostCents` (`infrastructure-service.ts:69–78`) returns a flat 100,000c for `generator`, while `AUTOMATION_ASSET_PROFILES.generator_auto_transfer.capitalCents` is 2,800,000c. Both call `installGenerator`, both set `autoTransfer:true`; the profile seeds 200 L, the constant seeds 100 L. With RPA-02's fail-open there is no asset-presence check, so the cheap path is fully productive. This bypasses the capital gate the design doc advertises for capital automation (`lat.md/scheduler.md#Capital automation`) and makes the price materially misleading.
6. Next-tick durability: `assertStateInvariants` (`state/invariants.ts:127–236`) and `assertInfrastructureState` (`infrastructure-assets.ts:3021+`) validate the seams; annual maintenance is stamped once per asset-year (`automation-assets.ts:435–493`), and the power-availability bucket's producer/consumer parity is asserted in `state/invariants-extra.ts:446–463`.

## Findings at this stage

- **RPA-03 [High]** — a $1,000 infrastructure generator grants the same 20 kW auto-transfer backup as the $28,000 automation asset, with divergent seeded fuel.
- **RPA-02 [Medium]** — the fail-open asset check that makes the cheap path usable without a transfer-switch asset.
