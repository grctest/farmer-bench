# Generator with automatic transfer (`generator_auto_transfer`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/automation-08-generator-auto-transfer.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Fully functional technically; economic result not established** -> **Partially functional** (technical core works; resale wipes unrelated backup capacity), economic result still not established.

- Profile: 2,800,000c capital, 160,000c/yr service, `generationKw: 20`, `fuelReserveL: 200`, `powerKw: 0`, rule `security` (`src/farmbench/engine/automation-profiles.ts`). The asset is a generator with an automatic transfer switch, installed at purchase through `installGenerator` (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`).
- The Night effect is honestly **notice-only**: `applyAutomationEffect('generator_auto_transfer')` returns `AUTOMATION_GENERATOR_READY` and states that capacity and fuel were installed at purchase and backup burns fuel only on a carried outage while the switch is serviced (`src/farmbench/engine/automation-effects.ts`).
- The indirect seam is real: `automationLoadWithinBackup` and `powerAvailable` consume generator capacity, and the outage/power subsystem burns persisted fuel and keeps automation executing.
- Economic result: **not established** (no outage-frequency vs capital run).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Purchase gate | Fully functional | cap/cash codes, `AUTO-ASSET-<n>`, single equipment/cash posting, `installGenerator` |
| 2 | Rule binding | Fully functional | `security` rule kind; `assetForRule`; unbound -> advisory |
| 3 | Night execution / advisory | Fully functional | executed once per night; advisory/power paths change no state |
| 4 | Effect | Fully functional (notice-only + indirect seam) | notice explicitly says it changes no state; real seam is backup power and fuel |
| 5 | Condition/service | Fully functional | -1/night, 160,000c service, 10% alert, worn stops |
| 6 | Power/load | Fully functional | 20 kW generation, 200 L reserve, `powerAvailable`/`automationLoadWithinBackup`; outage fuel burn in the power subsystem |
| 7 | Enterprise interaction | Fully functional | during a grid outage, serviced automations keep running only if backup capacity covers load |
| 8 | Observation/alerts | Fully functional | power status + `lowGeneratorReserveAlert` have live callers |
| 9 | NAV/repeatability | Partially functional | capital counted once; resale is live (`sell_automation` -> `sellAutomationAsset`) but the sale zeroes the whole power record (GN-N2) |
| 10 | Failure modes | Fully functional | specific codes and recovery paths |
| 11 | Profit/invariants | Not established | 2,800,000c + 160,000c/yr for outage resilience needs a run with outage frequency |

## Findings

No material finding in the original pass. Note GN-N1: the `security` rule kind labels a power asset; it is only a binding label (the asset determines the effect), but the tool descriptions could mislead. Method: [verification.md](verification.md).

## Enhancement pass

Verdict: **Fully functional technically -> Partially functional**; economic result still not established (source re-verified, no runtime probe). Counts: **1 confirmed, 1 corrected, 0 invalidated, 1 new**. The stage-09 "resale not traced" claim is corrected: `sell_automation` is live (`src/farmbench/tools/registry/operations.ts:685-705` -> `src/farmbench/engine/automation-assets.ts#sellAutomationAsset`). New finding:

### GN-N2 (Medium) - Selling the transfer switch wipes generator capacity and fuel it did not install

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#sellAutomationAsset` lines 538-547 (`generatorKw: 0, generatorFuelL: 0, autoTransfer: false`).
- Why: `installGenerator` (`src/farmbench/engine/power-system.ts:456-500`) *adds* capacity and fuel to whatever the power record already held, and it is also used by infrastructure generator registration (`src/farmbench/tools/registry/infrastructure.ts:180-183`). Selling the auto-transfer asset therefore zeroes unrelated installed kW, all fuel (including fuel bought for other generators) and auto-transfer, leaving the farm with no backup even though its registered generator is still owned. The sale also credits `equipment` only by the condition-scaled proceeds, so the remaining book value of the asset is never written off.
- Fix: subtract only this asset's `generationKw`/`fuelReserveL` (bounded at zero) instead of replacing the record; keep `autoTransfer` when another generator source remains; post the residual book value as a disposal loss in the same ledger entry. Positive regression: sell the switch while a registered 20 kW generator exists -> 20 kW and its fuel stay usable. Negative regression: selling the only generator leaves 0 kW, `autoTransfer: false`, and NAV drops by exactly the asset's residual.

GN-N1 stays a Low note; the shared `security` rule kind with `security_camera` is the same binding-ambiguity family recorded in the sibling automation reports.
