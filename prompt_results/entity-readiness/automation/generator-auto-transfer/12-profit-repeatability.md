# Stage 12 - Profit, invariants and repeatability

**Verdict: Partially functional (technical). Economic result: not viable on source arithmetic.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening (`buildStartingState`: 10,000,000¢ cash, no power seam), 365-day horizon; a second season is reasoned from persisted state. No runtime probe: this is a source-only reconciliation, not a profitable seed.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | Full lifecycle through `buy_automation` → `set_automation` → Night → `service_automation` → `sell_automation`. | `src/farmbench/tools/registry/operations.ts` | source-verified |
| Registration/availability predicate | All five tools are single admitted entries; none is state-gated for this asset. | `registry.ts` 844-917, 1054-1088 | source-verified |
| Handler | See stages 2, 3, 6, 10. | `operations.ts` | source-verified |
| Engine mutation | Purchase installs power; Night burns fuel and optionally wears; service restores; sale clears. | `automation-assets.ts`; `power-system.ts` | source-verified |
| Scheduler/Night caller | `runNightAutomations` once per Night, then `advancePowerNight`. | `automation.ts` 547-876 | source-verified |
| Persisted state/invariants | `automationAssets`, `automation.rules`, `power`, `lastAutomationNight`; the invariant hub validates each shape but not their cross-consistency. | `invariants.ts#assertStateInvariants` (127-230); `invariants-extra.ts#assertLeverageState` (350-407) | source-verified |
| Observation | Stage 9. | `observe-views.ts` | source-verified |
| Ledger/NAV settlement | Stage 10. | `scoring.ts` | source-verified |

## Year reconciliation (one switch, rule bound, N carried outage nights)

| Line | Amount (¢) | Source |
|---|---|---|
| Purchase capital | −2,800,000 cash / +2,800,000 automation NAV | `buyAutomationAsset` 192-227; `automationCapitalCents` 349-359 |
| Annual maintenance (only if held across a day-1 Night) | −160,000 | `chargeAutomationAnnualMaintenance` 435-493 |
| Residual-human labour, 0.1 h/day × 1,800¢ × 365 | −65,700 | `chargeAutomationLabourNight` 271-314; `DIRECT_LABOUR_CENTS_PER_HOUR` = 1,800 |
| Fuel, 1 L/carried night × 135¢ | −135 × N | `generatorNightFuelLitres` 347-354; `fuelDeliveryCostCents` 42-55 |
| Condition drift on resale, 1% of capital per carried night | −28,000 × N | `sellAutomationAsset` 563 |
| Optional service | −1,600 per point restored | `automationRepairCostCents` 170-180 |
| **Net one-year NAV delta vs not buying (bought day 1)** | **−(28,135 × N + 225,700)** | arithmetic on the rows above |
| Same, bought day 2 (no maintenance in-horizon) | −(28,135 × N + 65,700) | as above |

With the catalog outage rates (`storm` 0.35, `hail` 0.2, `blizzard` 0.25, `winter_storm` 0.12, `power_outage` 0.2, `derecho` 0.057, committed-artifact `events.json`) plus the 25%/3-night background roll (`events.ts` 94-97), an average year has only a few carried outage nights (N ≈ 3-4; overlapping reports are refused with `ALREADY_OUT`). Even at N = 4 the switch costs about 178,000-338,000¢ of NAV per year against a benefit bounded by a few nights of paused automation.

The benefit side is bounded by the automation that would otherwise pause: for a robotic milker the switch preserves the milking-clock stamp (`missedMilkings → 0`, `lastMilkDay`), whose consequence is bounded by `mastitisRiskFromMissedMilking` (SCC +40 per missed session, at most one added case per threshold crossing, `dairy-operations.ts` 1022-1055) - orders of magnitude below the carrying cost. The transfer capability itself is not unique: the 100,000¢ `generator` infrastructure asset calls the same `installGenerator(20 kW, 100 L)` and sets `autoTransfer` (`infrastructure.ts` 229-236; `infrastructureRegistrationCostCents` = 100,000, `infrastructure-service.ts` 69-78). The switch's only incremental physical advantage over that asset is +100 L of fuel (≈13,500¢) while adding 160,000¢/yr maintenance and 65,700¢/yr labour.

Economic result: **not viable as a capital automation**; the only rational use is a short holding during a known outage, and even then it is dominated by the infrastructure generator. This is source arithmetic, not a measured season: no fixed-seed 365-day run was executed.

## Invariants

| Invariant | Covers the switch? | Source |
|---|---|---|
| Asset collection cap and kind; condition 0-100 | yes | `invariants-extra.ts#assertLeverageState` 350-366 |
| Power field bounds (outage 0-30, finite non-negative kW/fuel, export stamps) | yes | `invariants-extra.ts` 367-407 |
| Opt-in availability-factor parity with the derived factor and the power gate | yes, when `enablePowerAvailabilityBucket` is set | `invariants-extra.ts#assertPowerAvailabilityParity` 446-463 |
| Rule list bounds, unique ids, known kinds, dates, trigger/amount | yes | `invariants-advanced-systems.ts#assertAutomation` 164-208 |
| `PowerState` reconciles with installed generator sources; duplicate kinds; `lastMaintenanceYearIndex` | **no** | absence of any such check in `assertStateInvariants` |

The states produced by the audited paths are invariant-valid, but the hub cannot catch GAT-01 (power cleared while assets remain), GAT-10 (stacked duplicates) or GAT-13 (corrupt maintenance stamp) because it never cross-checks those seams.

## Repeatability

A second season starts with the same `extendedSystems.automationAssets` and `automation.rules`: condition, `lastMaintenanceYearIndex` and `assetId` bindings persist through the year boundary (no reset in the clock or tick paths; `persisted-json.ts` 139-141 keeps `extendedSystems`). The day-1 Night then charges another full annual maintenance per asset. Nothing in the source restores condition at the boundary, so a worn switch stays worn into the next season.

## Findings

The findings affecting this stage are GAT-01 (power wipe), GAT-03 (economic dominance by the infrastructure generator), GAT-05 (wear/service unreachable), GAT-10 (duplicate bypass) and GAT-13 (maintenance cliff). See [findings-and-fixes.md](findings-and-fixes.md).

### GAT-03 - The switch is economically dominated by the `generator` infrastructure asset (High)

Both entities converge on one `PowerState`: registering the infrastructure generator costs 100,000¢ and calls `installGenerator(20 kW, 100 L)`; buying the automation switch costs 2,800,000¢ and calls `installGenerator(20 kW, 200 L)`, then charges 160,000¢/yr and 65,700¢/yr labour for 0 h/day saved. The switch adds no generation over the cheaper asset.

- **Fix:** decide which entity owns the transfer capability. Either remove `installGenerator` from `register_infrastructure_asset` (the generator infrastructure asset then provides generation/fuel but not `autoTransfer`), or re-price the automation profile and its maintenance so the switch's unique value (transfer + reserve) exceeds the cheaper asset's.
- **Positive regression:** with the fix, registering a `generator` alone leaves `autoTransfer: false` (no transfer) and `get_power_status` reports the missing switch with `buy_automation` as the enabling tool.
- **Negative regression:** buying `generator_auto_transfer` still installs 20 kW/200 L/`autoTransfer: true`, and an outage still carries automation.
