# Stage 5 - Effect on persisted state

**Verdict: Fully functional** (the `generator_auto_transfer` Night branch is honestly notice-only; the substantive seam is power installed at purchase and consumed during outages).

Scenario: seed `gat-audit-2026`, ruleset `realism_v1`, standard opening, 365-day horizon. No runtime probe: the effect is traced statically and is *not re-probed*.

## Trace

| Trace point | Reality | Exact source symbol(s) | Evidence class |
|---|---|---|---|
| Tool/schema | Reached through the `security` rule or an asset bound to it; no direct effect tool. | `src/farmbench/engine/automation.ts` 743-802 | source-verified |
| Registration/availability predicate | Effect runs only for a serviced asset found by `assetForRule` and only when `powerAvailable` is true. | `automation.ts` 743-783; `automation-assets.ts#assetForRule` (345-369) | source-verified |
| Handler | `applyAutomationEffect(state, 'generator_auto_transfer', clock, linkedId, seed)` returns `{ state, notes: [AUTOMATION_GENERATOR_READY] }` with the identical state object. | `src/farmbench/engine/automation-effects.ts` 1035-1045 | source-verified |
| Engine mutation | None in the Night effect. The real mutation is at purchase: `installGenerator` writes `generatorKw`, `generatorFuelL`, `autoTransfer`; outages burn fuel in `advancePowerNight`. | `automation-assets.ts` 228-239; `power-system.ts#installGenerator` (477-521), `#advancePowerNight` (361-434) | source-verified |
| Scheduler/Night caller | `runNightAutomations` calls the effect through `executeAutomationAsset`, then `advancePowerNight`. | `automation.ts` 226-262, 794-802, 857-859 | source-verified |
| Persisted state/invariants | `AUTOMATION_ASSET_EFFECTS.generator_auto_transfer = 'notice_only'`; power fields bounded by `assertLeverageState`; `availabilityFactor` parity checked when the bucket is enabled. | `automation-assets.ts` 708-720; `invariants-extra.ts` 350-407, `#assertPowerAvailabilityParity` (446-463) | source-verified |
| Observation | Notice `AUTOMATION_GENERATOR_READY`; power view shows grid/outage, kW, fuel, autoTransfer, paused automation. | `observe-views.ts#projectInfrastructureView` (2898-2916) | source-verified |
| Ledger/NAV settlement | Effect: none. Outage carrying: `utilities` debit / `cash` credit for fuel (`advancePowerNight`, 376-391); optional power-continuity NAV bucket (stage 10). | `power-system.ts` 361-434 | source-verified |

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| The branch executes and stays notice-only. | `automation-effects.ts` 1035-1045 returns the input state; `AUTOMATION_ASSET_EFFECTS` labels it `notice_only`. | source-verified |
| The notice is honest about where state changes. | Message: "this notice alone changes no state. Capacity and fuel were installed at purchase and backup burns fuel only on a carried outage while the switch is serviced" (`automation-effects.ts` 1041-1043). | source-verified |
| The indirect seam is real and named: backup availability. | `generatorUsable`/`powerAvailable` read the installed switch condition (`power-system.ts` 137-157, 233-242); `pausedAutomationAssetsForState` publishes the paused automation (`automation-assets.ts` 300-314). | source-verified |
| A carried outage is distinguished for wear purposes. | `carriedOutage` (`automation.ts` 244-246). | source-verified |
| A notice alone is not counted as a working loop on a normal night. | `AUTOMATION_GENERATOR_READY` is in `NO_OP_EFFECT_CODES` (`automation.ts` 151-164); `didWork` false at 249-256. | source-verified |

## Findings

No stage-5 finding: the effect is honestly reported as notice-only, and the indirect power seam is real, gated and observable. The one wording defect (the standby message on a carried outage night) is recorded as part of GAT-12 in stage 4.
