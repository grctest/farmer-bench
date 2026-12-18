# Stage 8 - Interaction with the enterprise it serves

**Verdict: Partially functional.**

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: the control Night and downstream reads are traced statically and are *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | Control Night is reached through `end_phase`/`advance_one_day` (scheduler tick), not a dedicated tool. The switch's reads are `get_power_status`/`get_automation_status`. | `src/farmbench/engine/scheduler/index.ts` 2307-2314; `operations.ts` 875-1044 | source-verified |
| Registration/availability predicate | `runNightAutomations` runs on every Night; the control state has no power seam, no rules and no assets. | `automation.ts` 547-560 | source-verified |
| Handler | Control Night: `advanceInfrastructureNight` (no infrastructure ⇒ no work), `advanceDrainageNight` (no drainage), `advanceWasteInspectionNight` (no waste), maintenance/labour (no assets), no rules, no assets, `advancePowerNight` with no power seam. | `automation.ts` 556-560, 857-859; `power-system.ts#advancePowerNight` (361-368) | source-verified |
| Engine mutation | No mutation on the control Night: every sub-pass returns the input when its seam is absent. | As above; `infrastructure-assets.ts#advanceInfrastructureNight` (3172-3177) returns through no-op tails with no work orders. | source-derived |
| Scheduler/Night caller | Same scheduler path as a real Night. | `scheduler/index.ts` 2307-2314 | source-verified |
| Persisted state/invariants | Nothing persisted by the control Night; invariants still run after the tick. | `tick.ts#runTick` (83-120) | source-verified |
| Observation | The power view is `null` when the seam is absent; the automation desk lists an empty asset list. | `observe-views.ts` 2898-2900, 2706-2714 | source-verified |
| Ledger/NAV settlement | No posting, no power-availability bucket (no power seam). | `power-system.ts#applyPowerAvailabilityBucket` (217-230) | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| A control Night with no asset, power or input leaves state unchanged. | Each Night sub-pass is seam-gated and returns its input; `advancePowerNight` returns early without a power seam. | source-derived |
| The switch's downstream read is the power gate, consumed by every powered automation and by the paused-automation view. | `powerAvailable` (`power-system.ts` 233-242) consumed by `automation.ts` 574, 635, 768, 820; `pausedAutomationAssetsForState` (`automation-assets.ts` 300-314) consumed by `observe-views.ts` 2789, 2912. | source-verified |
| Feed delivery persists a real delta: inventory −2 kg/head and herd feed reserve +2 kg/head. | `autoFeed` (`automation-effects.ts` 105-211); `AUTO_FEED_KG_PER_HEAD = 2` (66); herd reserve consumed by the livestock tick (`livestock-tick.ts` 407, 1416). | source-verified |
| Milking persists `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear`. | `autoMilking` (`automation-effects.ts` 369-407). | source-verified |
| An unpowered switch does not leave the farm silently unserved: rules emit `power_unavailable` and assets emit `POWER_UNAVAILABLE`, and observation alerts on the outage. | `automation.ts` 768-783, 820-835; `observe-alerts.ts` 1713-1722, 3239-3252. | source-verified |
| Backup power is also obtainable from the `generator` infrastructure asset, and the two share one `PowerState`. | `infrastructure.ts` 229-236; `power-system.ts#PowerState` (29-54). | source-verified |
| A worn switch disables backup when no other switch is serviced; a failed infrastructure generator disables the switch. | `generatorUsable` (`power-system.ts` 137-157); `generatorInfrastructureFactor` (125-136). | source-verified |
| Selling the switch clears the entire power record. | `sellAutomationAsset` (`automation-assets.ts` 585-605). | source-verified |

## Findings

### GAT-04 - Independent generator sources are condition-coupled (Medium)

`PowerState` is one aggregate record shared by the automation switch and the `generator` infrastructure asset, but the usability predicates mix their conditions: `generatorUsable` returns false when *no* `generator_auto_transfer` asset has condition > 0 (even if a healthy infrastructure generator provides 20 kW/100 L), and `generatorInfrastructureFactor` returns 0 when *any* registered `generator` asset is failed (even if the automation switch is at 100%). One source's condition silently disables the other's paid capacity.

- **Fix:** attribute capacity and condition per source (e.g., separate `switchConditionPct` from `infrastructureGeneratorFactor` in `PowerState`, or take the best available source instead of ANDing them).
- **Positive regression:** worn switch (0%) + healthy `generator` infrastructure asset → `powerAvailable` true during an outage.
- **Negative regression:** worn switch alone → `powerAvailable` false, `pausedAutomationAssetsForState` lists the powered assets, and the condition alert names `service_automation`.

### GAT-01 - Selling one generator wipes every power source (High)

Detailed in [10-nav-resale.md](10-nav-resale.md). In this stage it is the reason a farm that paid for both the switch and the infrastructure generator loses all backup after one `sell_automation`.
