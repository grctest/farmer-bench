# Findings and fixes - auto feeder

No runtime probe was run. No material finding was established at source.

## Note AU-N1 - "test-only callers" suspicion is refuted (not a finding)

The prompt asks to confirm or refute that `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` have test-only callers. Current source calls all three from live paths:

- `src/farmbench/tools/registry/operations.ts` (automation status tool: `service`, `conditionAlerts`, `lowReserveAlert`).
- `src/farmbench/engine/observe-views.ts` (observation views, lines ~3391 and ~3431).

No fix is required; record as resolved.

Re-verified: `src/farmbench/tools/registry/operations.ts:768-769,864-866` and `src/farmbench/engine/observe-views.ts:3391,3431` (source-verified).

## Note AU-N2 (Low, optional) - Worn asset drops out of power load (partly already implemented)

`automationLoadKw` filters `conditionPct > 0`, so a worn-out asset stops counting against backup generation at the same time its rule stops executing. This is consistent, but the status readout should ideally distinguish "installed but worn" from "absent" so an agent does not mistake zero load for no asset. Proposed (Low, optional):

- Fix: report worn assets with `conditionPct: 0` and `powerKw: 0` in the same status row.
- Positive regression: after wear-out the rule is advisory and the load drops.
- Negative regression: a serviced asset still contributes 3 kW.

Enhancement correction: `get_automation_status` already maps every asset with `wornOut`, `serviceDue` and `enablingTool` (`src/farmbench/tools/registry/operations.ts:750-762`), so "worn" and "absent" are already distinguishable; the profile `powerKw` is published in `profiles` (`:763`). Only the optional per-asset `powerKw` row remains unimplemented - keep this as a Low observation, not a defect.

## New findings (enhancement pass)

### NEW-01 (Medium) - Feed delivery double-counts value in NAV and leaves the inventory lot overvalued

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-effects.ts#autoFeed` lines 108-114 and 128-141; `src/farmbench/engine/scoring.ts#collectRawSums` lines 565-573.
- Why: when feed is drawn, only `quantity` is reduced (`inventory[index] = { ...lot, quantity: lot.quantity - take }`); `valueCents` is left unchanged. The same value is then added to the herd as `feedReserveValueCents`. NAV sums both `lot.valueCents` and `herd.feedReserveValueCents`, so every delivered kilogram is counted twice until the lot is sold, and a partly consumed lot carries its full original value forever. The sibling care-feed path does this correctly: `src/farmbench/engine/care.ts` lines 668-692 prorates `takenCents`, decrements `lot.valueCents` and posts `feed`/`inventory`.
- Fix (pick one value authority): (a) keep the value on the farm - prorate the lot (`takenCents = lot.quantity <= take + 1e-9 ? lot.valueCents : Math.round(lot.valueCents * take / lot.quantity)`), write `valueCents: lot.valueCents - takenCents`, and add exactly `takenCents` to `feedReserveValueCents` (no ledger entry; NAV unchanged); or (b) expense it - decrement the lot value, post `feed` debit / `inventory` credit for `takenCents`, and add only kilograms to the herd reserve (no value). Positive regression: feed 80 kg from a 1,000 kg / 10,000c lot -> lot 920 kg / 9,200c, herd reserve +800c, total NAV unchanged. Negative regression: no feed inventory -> `AUTOMATION_NO_FEED`, NAV and ledger unchanged.

### NEW-02 (Medium) - Labour saving and upkeep ignore condition and rule binding

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#automationLabourHoursForState` lines 363-391 (no `conditionPct` or enabled-rule filter); `src/farmbench/engine/automation.ts#chargeAutomationLabourNight` lines 228-271; `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState` lines 507-518.
- Why: a worn-out asset (condition 0, never returned by `assetForRule`) or an asset with no enabled rule still reports 1.5 h/day saved and 0.5 h/day still required. The net 1.0 h/day is subtracted from the overhead reserve, so the farm gets free crew capacity from an asset that cannot run, and it still pays the 0.5 h direct-labour upkeep.
- Fix: compute the labour figures from assets with `conditionPct > 0` that are in `boundAssetIdsForRules(state)` (optionally scale by condition). Positive regression: worn or unbound feeder -> `netHoursSavedPerDay: 0`, no `AUTOMATION_LABOUR_UPKEEP` posting, reserve unchanged. Negative regression: serviced, bound feeder -> 1.5/0.5 h and the reserve reduced by 1.0 h as today.

### NEW-03 (Medium) - Service re-bills the full annual maintenance per wear cycle on top of the annual charge

- Evidence class: source-verified.
- Where: `src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance` lines 401-427; `#serviceAutomationAsset` lines 462-503 (cost is `annualMaintenanceCents` on every call, with no condition or same-year guard).
- Why: condition falls by one per working night, so a nightly feeder reaches 0 in ~100 nights and needs ~4 services per year at 180,000c each, plus the 180,000c annual charge - roughly 900,000c/yr, not the advertised 180,000c/yr. Servicing at 100% condition also spends 180,000c for no benefit.
- Fix: separate the annual fee from the repair price (pro-rate the repair to condition restored, or make one service per crop year covered by the annual charge) and refuse or warn at 100% condition. Positive regression: two repairs in one year cost less than 2x the annual fee; the annual charge still posts once per asset-year. Negative regression: a worn asset serviced once is back to 100 and the year stamp still prevents a second annual charge. Shared with the other automation entity reports, which quote the same `serviceAutomationAsset` price.

## Enhancement pass summary

Counts: **1 confirmed / 1 corrected / 0 invalidated / 3 new**.

| Disposition | Item |
|---|---|
| Confirmed | AU-N1 - all three observation helpers have live callers |
| Corrected | AU-N2 - status already reports worn/service-due/enabling tool per asset; only the optional per-asset `powerKw` row remains |
| Also corrected (not a finding) | README "condition -1 per executed night" - wear is charged only on nights with real work (`src/farmbench/engine/automation.ts:206-217`) |
| Invalidated | none |
| New | NEW-01 feed-value double count, NEW-02 labour credit for worn/unbound assets, NEW-03 service re-billing |
