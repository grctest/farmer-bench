# Stage 10 - NAV, resale and repeatability

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon; a second season is reasoned from persisted state. No runtime probe: NAV arithmetic is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | `buy_automation`, `sell_automation`, `service_automation`; NAV is read through the scoring/observation surface. | `src/farmbench/tools/registry/operations.ts` 703-874 | source-verified |
| Registration/availability predicate | `sell_automation` phase `M/A/E` with declared `{assetId}` schema; no prerequisite. | `operations.ts` 766-777 | source-verified |
| Handler | Sale refuses an unknown id (`UNKNOWN_ID`) or zero proceeds (`PRECONDITION_FAILED`), delegates to `sellAutomationAsset`, and reports proceeds/kind/condition. | `operations.ts` 778-815 | source-verified |
| Engine mutation | Proceeds `round(capitalCents × condition / 100)`; `cash` debit / `equipment` credit; asset removed; for `generator_auto_transfer` the whole `PowerState` is overwritten with `generatorKw: 0`, `generatorFuelL: 0`, `autoTransfer: false`. | `automation-assets.ts#sellAutomationAsset` (552-619, clear 585-605) | source-verified |
| Scheduler/Night caller | The asset's condition/maintenance is advanced at Night (stages 4/6); resale is an interactive tool. | `automation.ts` 559-560, 857-859 | source-verified |
| Persisted state/invariants | `automationAssets` persists across the year boundary; `lastMaintenanceYearIndex` and rule bindings persist; invariants do not reconcile `PowerState` with remaining assets. | `automation-assets.ts` 435-493; `invariants-extra.ts` 350-407 | source-verified |
| Observation | `automationAssets` NAV bucket and `infrastructure.power` readout. | `scoring.ts` 904, 963, 986; `observe-views.ts` 2898-2916 | source-verified |
| Ledger/NAV settlement | Automation capital is one NAV bucket valued `capitalCents × condition/100`; the equipment ledger account is *not* a NAV bucket. Forced basis applies a 0.6 automation haircut. Power continuity is a separate opt-in signed quality bucket. | `scoring.ts#automationCapitalCents` (349-359), `FORCED_LIQUIDATION_HAIRCUTS.automation = 0.6` (1066), `powerContinuityCents` (680-687) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| The asset's capital is counted once, in `automationAssets`. | `automationCapitalCents` is summed once into `sums.automation` (`scoring.ts` 816, 904, 963, 986). | source-verified |
| The `equipment` ledger account is not a second NAV asset. | `NavBreakdown` has no equipment field; the ledger account is book only (`scoring.ts` 320-343, 972-1003). | source-verified |
| The structure bucket holds the `generator` infrastructure asset, not the switch. | `infrastructureAssetNavValueCents` inside structures (`scoring.ts` 788-795; `scoring-nav-helpers.ts` 30). | source-verified |
| The power bucket is a write-down only and is opt-in, not agent-settable. | `powerContinuityCents` ≤ 0 (`scoring.ts` 684-687); `powerAvailabilityBucketEnabled` reads `runConfig` (`run-config.ts` 304-307). | source-verified |
| Forced-liquidation marks the switch at 60%, while `sell_automation` pays 100% at full condition. | `FORCED_LIQUIDATION_HAIRCUTS.automation` (1066) vs `sellAutomationAsset` proceeds (563). | source-verified |
| Condition, maintenance stamp and rules persist into a second season. | Stored in `extendedSystems`/`automation`, no year-boundary reset; persisted JSON accepts the whole `extendedSystems` record (`persisted-json.ts` 139-141). | source-verified |
| Selling one switch zeroes all power, including another source. | `sellAutomationAsset` 585-605 spreads `power` then overrides kW/fuel/autoTransfer. | source-verified |

## Findings

### GAT-01 - `sell_automation` clears the shared power record for every generator source (High)

`PowerState` is an aggregate (`generatorKw`, `generatorFuelL`, `autoTransfer`) with no per-asset attribution. Selling any `generator_auto_transfer` asset overwrites all three with zero/false. If the farm also owns a `generator` infrastructure asset (registered for 100,000¢, which itself calls `installGenerator(20 kW, 100 L)`) or a second switch bought through the linkedId bypass, that remaining paid asset silently loses all capacity and fuel; its automation then pauses, and nothing in the observation or invariants says why. Buying the switch back is the only recovery, and it costs another 2,800,000¢.

- **Fix:** in `sellAutomationAsset`, recompute the power record from what remains - subtract this asset's contributed kW/fuel (or rebuild from remaining `generator_auto_transfer` assets plus `infrastructure` generators) - and only clear `autoTransfer` when no generator source remains; add an invariant reconciling `PowerState` with installed sources.
- **Positive regression:** infrastructure generator registered (20 kW/100 L) then switch bought (40 kW/300 L); selling the switch leaves 20 kW/100 L and `autoTransfer: true`, and `powerAvailable` stays true in an outage.
- **Negative regression:** selling the only switch leaves `generatorKw: 0`, `generatorFuelL: 0`, `autoTransfer: false`, `pausedAutomationAssetsForState` lists the powered assets, and an outage alert names `get_power_status`/`refuel_generator`.
