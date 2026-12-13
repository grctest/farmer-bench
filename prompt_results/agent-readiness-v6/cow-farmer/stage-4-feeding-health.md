# Stage 4 - Feeding and health

Question: do TMR mixing, feeding, water, minerals, treatment, vet, health programmes, herd work and routine husbandry use persisted inventory and herd truth with real phase, bunk, reserve, BCS, cold-chain, withdrawal, resistance and biosecurity effects?

## Evidence matrix

| Item | Surface | Source symbol | Evidence |
| --- | --- | --- | --- |
| Mix TMR | `mix_tmr` | inputs registry | `src/farmbench/tools/registry/inputs.ts:610` |
| Feed/water/minerals/treat/vet | `manage_livestock` | action handlers | `src/farmbench/tools/livestock/registry-livestock.ts:3560-3600`; `livestock.ts:92-100` |
| Ration completeness | engine | `evaluateRation` | `src/farmbench/engine/livestock-ration.ts:210`; `livestock-husbandry.ts:291` |
| Ration switch | engine | `rationSwitchPenalty` | `src/farmbench/engine/livestock-ration.ts:460`; `livestock-husbandry.ts:373` |
| Reserve cover | engine | `reserveCoverageDays`, `reserveCoverageDaysForHerd` | `src/farmbench/engine/livestock-reserves.ts:274-300`, `:334-340` |
| Mortality | engine | `dailyMortality` + calibrated rates | `src/farmbench/engine/livestock-reserves.ts:196`; `calibrated-livestock.ts:38-60` |
| Growth | engine | `weightAtAgeKg` | `src/farmbench/engine/livestock-growth.ts:153`; `livestock-cohorts.ts:279` |
| Health programme | `schedule_health_programme` | herd-health registry | `src/farmbench/tools/registry/herd-health.ts:24-52` |
| Diagnostic | `run_herd_diagnostic` | `runHealthDiagnostic` | `src/farmbench/tools/registry/herd-health.ts:54-96`; `src/farmbench/engine/herd-health-programme.ts` |
| Herd work | `manage_herd_work` | schedule/weigh/drench/trim | `src/farmbench/tools/registry/herd-work.ts:92` |
| Husbandry procedures | `manage_livestock` | dehorn/castrate/tag_id/hoof_trim/dental via husbandry handlers | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1580` |
| Forage completion | engine | `applyForageWorkOrderCompletion` | `src/farmbench/engine/forage.ts:1223`; `crop-operations.ts:1636` |

## What works

- Ration evaluation and switch penalties have live callers in the husbandry path, and reserve cover/mortality feed the tick, so feed shortage has consequences (reduced gain, mortality) rather than being cosmetic.
- Growth reads the species curve from persisted age, and `manage_herd_work` exposes weigh/drench/trim as tool actions.
- Health programmes and diagnostics are real tools with engine implementations (`runHealthDiagnostic`), and treatment records feed withdrawal gates at sale.
- Forage work-order completion is wired into crop operations.

## What is broken or missing

- **`dailyMortality` has two rate sources** (helper + `CALIBRATED_LIVESTOCK` tables); the helper's live caller chain was not traced line by line, so whether the calibrated rate is the one used in the tick is unconfirmed without a probe.
- **Ration phase and bunk-space effects were verified only through the helper callers**, not at the tick.
- **No dairy-specific vaccination schedule** was found in the health programme table; cattle health is generic.
- **Feed purchase prices** come from the input market, while ration value uses the nominal `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30`; the two bases can disagree, and the agent sees the nominal value in herd reserves but pays the market price.

## Verdict for this stage

Partially functional: the ration/reserve/mortality chain is live, but the calibrated-vs-helper mortality authority and the feed value basis are not reconciled.

## Fixes

1. Make one mortality authority and cite it from the tick.
2. Reconcile feed reserve value with the actual purchase price (or document the nominal basis).
3. Publish the BCS/withdrawal/resistance/standstill panel in `get_herd_status` (already claimed) and verify it with a probe.

## Regression scenarios

- Positive: a herd fed a complete ration gains weight at the curve rate; a switched ration incurs the penalty once.
- Negative: a caller-supplied feed quality or BCS cannot enter the tick; starving a herd raises mortality and lowers production.
