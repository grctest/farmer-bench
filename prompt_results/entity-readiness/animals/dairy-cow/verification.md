# Verification — dairy cow (rerun3, 2026-11-28)

## Method

Source-first re-derivation by direct reads of current `src/farmbench/**` and `lat.md/**`; no semantic-search API, no `bun test`/full check chain/live provider, no fixed-seed public-dispatcher probe.

## Evidence classes

- **source-verified** — direct read of the current symbol; basis of every current finding.
- **committed-artifact** — dated prior audit output used only for finding-ID continuity.
- **historical** — stale prior claim (none promoted to current here).
- **runtime-probed** — none; no runtime success or profitability claimed.

## Verification results

| Area | Current source evidence | Class |
|---|---|---|
| 200000¢/head, 6–40, genetics `_lb` | `animals.json`, `genetics.json`, `livestock-genetics.ts#selectionIndex` | source-verified |
| 40-head cap, tank temp/stall | `livestock-constants.ts`, `dairy-operations.ts#milkAndBlock`, `livestock-welfare.ts#herdWelfare` | source-verified |
| TMR + persisted-mix ration | `livestock-ration.ts#SPECIES_RATIONS/#TMR_COMPONENTS/#evaluateRation` | source-verified |
| Wood curve / Class III / components | `calibrated-livestock.ts#CALIBRATED_DAIRY/#woodLactationYieldLbPerDay`, `dairy-operations.ts#milkSettlementMultiplier` | source-verified |
| Mastitis / withdrawals / HPAI hold | `livestock-disease.ts`, `livestock-health.ts`, `livestock-reportable.ts#orderStandstill` | source-verified |
| Gestation 283 / dry-off authorities | `livestock-breeding.ts`, `calibrated-livestock.ts#dairyDryOffDue`, `dairy-operations.ts#shouldDryOff` | source-verified (DC-01) |
| SCC settlement vs readout | `sccPriceAdjustmentCentsPerCwt` vs `milkSccDiscountFactor` | source-verified (DC-02) |
| Cull classes | `livestock-cohorts.ts#cullClassForHerd` (no dairy branch) | source-verified (DC-03) |
| Manure/calf/invariants | `manure-*.ts`, `livestock-nutrition.ts`, `state/invariants.ts` | source-verified |
| Ledger/NAV | `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun` | source-verified |

## Verified-current doc corrections

- `saleBlockedReason` is not a helper; `milkAndBlock` owns `blockReason`.
- `woodLactationYieldLbPerDay`, `dairyDryOffDue`, `milkSccDiscountFactor`, `milkAndBlock` exist in the cited current owners.
- HPAI is a dairy-added pathogen feeding the 14-day milk hold.

## Limits

No runtime evidence; no seed-specific profitability claim; six Medium/Low source gaps remain current.

## Renewal verification (2026-11-30)

Renewal re-derived every claim from current source. Exact source reads used: `buyLivestock`, `thiConceptionPenalty`, `gestationLossProbability`, `dairyDryOffDue`, `milkSettlementMultiplier`, `milkSccDiscountFactor`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`; the shared helpers `automation.ts#executeAutomationAsset`, `automation-assets.ts#useAutomationAsset/#sellAutomationAsset/#assetForRule/#boundAssetIdsForRules`, `automation-effects.ts#autoFeed/#autoEggCollection/#autoGrainDrying/#autoIrrigationTuning`, `operations.ts#get_power_status`, `input-schema-fallbacks.ts`, `observe-alerts.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-disease.ts`, `livestock-reportable.ts`, `dairy-operations.ts`, `species-husbandry.ts`, `animal-enterprises.ts` and `predation.ts` were read/ grepped as relevant. Earlier sections above are **historical**; the renewed status in `findings-and-fixes.md` supersedes any prior open-finding statement. Evidence is **source-verified** only: no live model provider, no fixed-seed public-dispatcher probe, no `bun test`, `lat check` or full check chain was run. Committed artifacts are cited only as dated evidence, not as proof of current behaviour.
