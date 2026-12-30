# 08 — Interaction with the enterprise it serves

## Verdict

**Fully functional** for the control Night, the downstream consumption of the persisted delta, and the honest unpowered/unbound state. The collector stays scoped to layer herds and never leaves the enterprise silently unserved.

## Evidence matrix

| Check | Source | Result | Evidence |
|---|---|---|---|
| Target scope | `autoEggCollection` → `scopedHerds(..., herd.speciesId === 'layer' && herd.head > 0)` | only layer heads contribute; a beef herd is untouched | source-verified |
| Housing competition | the effect does not create capacity; head is gated by existing `checkHousingCapacity` at buy/place time | no housing bypass | source-verified |
| Labour competition | `automation.ts#chargeAutomationLabourNight` books 0.5 h/day × 1,800¢/h = 900¢/night `labor` debit / `cash` credit (one idempotent entry per farm day) | human hours still required are priced | source-verified |
| Egg grading competition | the lot is `grade:'A'` or contaminated; sale applies `shellQualityMultiplier` + `eggHousingPremium` from the persisted origin herd | persisted, not caller-labelled (grade-label drift is EC-F3) | source-verified |
| Control Night | `runNightAutomations` with no rules/assets and no power seam: infra/drainage/waste passes return `state` unchanged when their seams are absent; `chargeAutomation*` returns state when no assets; `advancePowerNight` returns state when no power seam | no automation mutation on the control Night | source-verified |
| Downstream read of the delta | the `AUTO-EGG-*` lot appears in `state.inventory`, `buildObservation.inventory`, `get_inventory` (paginated), and is consumed by `sell_product` → `sellLivestockProduct` (`productId:'eggs'`, 12 per dozen, origin-driven premium) | a named read consumes the persisted delta | source-verified |
| No double production | the collector draws the same `productUnits` the manual `manage_livestock collect` would draw | manual/auto cannot both claim the same eggs | source-verified |
| Unpowered / unbound not silent | `POWER_UNAVAILABLE` notice (`enablingTool: refuel_generator`), `AUTOMATION_RULE_ADVISORY` notice, and `get_automation_status` all disclose why the asset did not run; the manual `manage_livestock collect` path stays available | not silently unserved | source-verified |
| Scope guardrail | the collector never touches fields, water, manure or other species | bounded scope | source-verified |

## Trace

- **Engine mutation:** `autoEggCollection` writes only `livestock[]` (targeted layer herd(s)), `inventory[]`, `ledger`.
- **Scheduler/Night caller:** `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect`.
- **Persisted state:** `state.livestock[].productUnits`, `state.inventory[]`, `extendedSystems.lastAutomationNight`, `notices`, `ledger`, `finance.cashCents`.
- **Observation:** `buildObservation` inventory slice; `get_inventory`; `manage_livestock action=collect` (manual fallback); `get_automation_status`.
- **Exact symbols:** `autoEggCollection`, `scopedHerds`, `collectableEggUnits`, `chargeAutomationLabourNight`, `sellLivestockProduct`.
- **Evidence class:** source-verified.

## Notes

- The prompt's feeder/milker examples (feed reserve +2 kg/head; `missedMilkings:0`/`lastMilkDay`) are the analogous shape: for the egg collector the downstream read is `state.inventory` (real `AUTO-EGG-*` lot) and the sale path that consumes it.
- The collector's incremental cash cost is in [12-profit-repeatability.md](12-profit-repeatability.md): the egg value itself is not new revenue, because manual collection already yields it.

