# Findings and fixes - beef cow-calf

Severity: Critical / High / Medium / Low. Every finding is **source-verified** in the current
`src/farmbench/**` unless stated; no runtime probe was authorized. Shared-livestock findings also
apply to the other animal prompts (cross-referenced by symbol).

## Resolved since prior audit

The prior `prompt_results/` reports are historical leads only. Checked against current source:

| Prior finding | Status now |
|---|---|
| Pen-cleaning overdue is feedlot-only | **Resolved.** `src/farmbench/engine/care.ts#penCleaningDueDays` no longer gates on species: it returns `days - PEN_CLEANING_INTERVAL_DAYS` for any herd with an aged bedding stamp. `careStatus` and `speciesChoreAlerts` therefore raise it for beef too. |
| Disposal compounding posts once per outstanding death set, not nightly | **Resolved.** `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` now checks the night-scoped key `${key}@${clockOrdinal}`; a later Night has a new key and charges again as `daysLate` grows. |
| `enableDisposalCompounding` declared but unread | **Resolved by design.** Nightly compounding is always on; the field is retained on `ExtendedSystemsState` only for state-format stability and is intentionally not read (the prompt states this). Documentation drift remains in `lat.md/livestock-systems.md` and `lat.md/finance-night.md` (FB-28). |
| Beef cull class ignores disease, health and lameness | **Still open** - see FB-14. |
| Per-head manure handling wage posted for swine only | **Still open** - see FB-15. |
| Missed processor pickup never writes down the receivable | **Still open** - see FB-04. |
| Paid disease mitigation (render/compost/hygiene) floored away | **Still open** - see FB-16. |
| Colostrum counters reset only at the next birth | **Still open** - see FB-23 (cosmetic; the window closes by age). |
| Water-test caller inputs trusted | **Still open** - see FB-17. |
| Disposal clock uses the newest death | **Still open** - see FB-09. |
| Beef bedding ignored by the welfare index | **Still open** - see FB-26. |
| `livestockDetail` selection ignored | **Still open as PROMPT-DRIFT** - see FB-27. |

---

# High

## FB-01 (High) - A bought beef herd reads body condition 1 and is stamped clinically sick

- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#herdSufficiency` (`baseCondition = bodyConditionScore(avgWeightKg ?? startWeightKg, capWeightKg)`); `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (`deriveClinicalSick` call); `src/farmbench/engine/livestock-health.ts#deriveClinicalSick`; `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`.
- **Caller chain:** `buy_livestock` -> `buyLivestock` creates a new herd with no `avgWeightKg` and no `daysSinceBirth` for beef -> Night `advanceHerdForTick` -> `herdSufficiency` reads the calibrated start weight 250 kg against the cap 550 kg (`SPECIES_GROWTH_CURVES.beef_cow_calf`) -> `bodyConditionScore(250,550) = 1` -> `deriveClinicalSick` (`condition <= 2`) writes `clinicalSick: true` -> `livestockSaleGate` returns `CLINICAL_SICK` and `breedingReady` (`condition >= 2.5`) refuses `breed`.
- **Evidence:** `bodyConditionScore` thresholds are 0.9/0.8/0.7/0.6; 250/550 = 0.45. The herd only clears condition 2 at ~330 kg and condition 3 at ~385 kg (about 110 days at the 1.2 kg/day peak gain). The condition is recomputed from weight every tick, so paid care cannot raise it faster. The Night calving path never resets `daysSinceBirth`, and `buy_livestock` seeds none for beef (no `purchase_age_days`, no `adult`, no curve maturity). The flag is also sticky: `deriveClinicalSick` returns `input.clinicalSick === true` unless `recoveryComplete` is true, and `clinicalRecoveryComplete` requires at least one treatment record whose withdrawal has fully lapsed - so even after condition recovers the herd stays `CLINICAL_SICK` until a treatment course completes.
- **Persisted before/after:** before the first tick `conditionScore` and `clinicalSick` are absent; after it `conditionScore ~1`, `clinicalSick: true`, `tickConditionOffset` negative.
- **Ledger/NAV effect:** no posting, but every live/product outlet is refused (`CLINICAL_SICK`) and cull quotes use the 0.6 condition factor; breeding is blocked for months, so a 365-day open-herd reproduction cycle cannot complete.
- **Evidence class:** source-verified.
- **Fix:** score condition against a maturity-appropriate target (the curve weight at the herd's age, or `matureWeightKg`) instead of `marketWeightKg` for young stock, and seed beef purchases with a curve-derived age/weight. Keep `condition <= 2` as a clinical trigger only when health is also low (`healthPct <= 30` already covers the true case).
- **Positive regression:** buy 10 `beef_cow_calf`; after one Night `conditionScore >= 3`, `clinicalSick` is false and `breed` is accepted.
- **Negative regression:** an adult cow at 300 kg and health 40 still yields condition <= 2 and `clinicalSick`, and every sale outlet still refuses.

## FB-02 (High) - Herds bought after opening never receive the herd NAV mark-down

- **Where:** `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- **Caller chain:** `computeNav(state, pricers, openingState)` -> `environmentalQualityBreakdown` -> for each herd it finds an opening herd by id; `livestockNavValueCents` returns raw `valueCents` when `opening === undefined`.
- **Evidence:** the opening scenario seeds only `H-001` (`src/farmbench/engine/scenario.ts#LIVESTOCK`), so a beef herd bought later has no opening record. The health/condition ratios are therefore never applied; the only write-down is head removal through `removeHeadAndValue`, and what remains is priced at book value until sale.
- **Persisted before/after:** buy 10 head at 150,000c: `valueCents` 1,500,000. After weeks of starvation with no death, `healthPct` 100 -> 20 and `conditionScore` 3 -> 1, while `valueCents` stays 1,500,000.
- **Ledger/NAV effect:** holding NAV overstates a sick beef herd by the full health/condition adjustment that `H-001` would receive; forced NAV only applies the 0.85 livestock haircut.
- **Evidence class:** source-verified (`scoring.md` documents the opening-baseline rescale but not the no-opening fallback).
- **Fix:** when no opening herd matches by id, price the herd on a state-derived basis (book value x bounded health/condition factors, or the live cull quote) instead of returning book value; keep the existing opening-relative path for pre-existing herds.
- **Positive regression:** buy a herd, drop its health to 40 with no deaths; holding NAV falls by the bounded health/condition share.
- **Negative regression:** `H-001` at unchanged ratios keeps its exact opening NAV (byte-identical).

## FB-03 (High) - Restricted-product vet script is a caller-supplied string

- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `src/farmbench/engine/livestock-husbandry.ts#assessTreatmentPrecision` (`RESTRICTED_PRODUCTS`, `input.vetScriptId.trim().length === 0`); `src/farmbench/engine/livestock-husbandry.ts#vetScriptFor`.
- **Caller chain:** `manage_livestock action=treat product=controlled-sedative vetScriptId=<any non-empty string>` -> `treatLivestock` -> `assessTreatmentPrecision` accepts the string -> treatment record + 120-tick withdrawal. The persisted `extendedSystems.vetScripts` are consulted only by `callVetLivestock` and `euthanize_livestock`.
- **Evidence:** the check is `(input.vetScriptId ?? '').trim().length === 0`, with no lookup of an issued script; `issue_vet_script` (`src/farmbench/tools/registry/animal-care.ts`) writes `vetScriptFor`-readable state that this path never reads.
- **Persisted before/after:** before: no vet script in state. After: `treatments[]` gains a controlled-sedative course; `vetScripts` is unchanged.
- **Ledger/NAV effect:** none directly; it defeats the safety gate on a restricted product.
- **Evidence class:** source-verified.
- **Fix:** in `treatLivestock`, resolve `const script = vetScriptFor(state, herd.id, 'vet_visit')` and pass `script?.id` into `assessTreatmentPrecision`; echo any caller `vetScriptId` in `ignoredArgs`. Add a `treatment` script kind if a vet-visit script is not the intended authority.
- **Positive regression:** treating `controlled-sedative` with no issued script returns `VET_SCRIPT_REQUIRED`; after `issue_vet_script` it succeeds and records withdrawal.
- **Negative regression:** passing `vetScriptId: "fake"` alone still returns `VET_SCRIPT_REQUIRED` with `ignoredArgs: ["vetScriptId"]`.

## FB-04 (High) - A missed processor pickup leaves the receivable on the books

- **Where:** `src/farmbench/engine/livestock.ts#createLivestockSystem` (processing-item Night block); `src/farmbench/engine/market-system.ts#settleProcessingItems`; `src/farmbench/tools/registry/markets.ts#send_to_processing` (receivable posting).
- **Caller chain:** `send_to_processing` posts `receivables` debit `certifiedPayoutCents` and removes head -> Night `processorPickupOutcome` may miss -> the scheduled `amountCents` is reduced by 10-25% and rescheduled -> later `settleProcessingItems` credits `receivables` only by the reduced amount.
- **Evidence:** the reduction is `amount: reducedAmount` on the scheduled item; settlement posts `cash` debit / `receivables` credit for `item.amountCents`. No bad-debt or write-off path exists in the engine.
- **Persisted before/after:** scheduled item 100,000c -> 85,000c; `receivables` stays at 100,000c until settlement, then 15,000c remains forever.
- **Ledger/NAV effect:** NAV counts a receivable that will never be collected; losses are never recognized.
- **Evidence class:** source-verified.
- **Fix:** on a missed pickup, post the penalty difference out of `receivables` to `losses` (a once-keyed entry per pickup id), or settle the pickup against the original receivable and book the shortfall explicitly.
- **Positive regression:** a missed pickup reduces both the scheduled amount and `receivables`, with a `losses` posting for the difference.
- **Negative regression:** a successful pickup credits exactly the receivable once and leaves zero.

## FB-05 (High) - Pledged livestock-product lots can be sold; live herds cannot be pledged

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (no lien check); `src/farmbench/engine/lender.ts#lienSaleStatusForLot`/`#lienSaleGuard`/`#resolveCollateralValueCents`; `src/farmbench/tools/registry/finance-credit.ts#pledge_collateral`/`#record_warehouse_receipt`.
- **Caller chain:** `record_warehouse_receipt lotId=<cull-cow lot>` accepts any inventory lot -> `pledge_collateral collateralId=<lot>` records a pledge and borrowing base -> `sell_product product=cull-cow` sells the lot without checking `lienSaleStatusForLot`. Separately, `pledge_collateral collateralId=<herd.id>` fails `UNKNOWN_COLLATERAL` because `resolveCollateralValueCents` has no livestock branch, despite the tool description promising "livestock collateral".
- **Evidence:** `lienSaleStatusForLot` callers are spot grain, elevator, direct, market channels, logistics, manure, machinery, structures, leases, perennial, diversification and contracting; none is `sellLivestockProduct`. `resolveCollateralValueCents` searches `state.machinery`, `state.structures` and `state.inventory` only.
- **Persisted before/after:** before: lot pledged, `collateral_value:<lot>` in funds. After: lot gone from inventory, pledge and value key remain, loan outstanding.
- **Ledger/NAV effect:** the borrowing base keeps the pledged value while the asset is gone; the lender's lien is unenforceable through this outlet.
- **Evidence class:** source-verified (`lat.md/finance.md` claims the livestock-product path asks the lien query; it does not).
- **Fix:** call `lienSaleStatusForLot(state, lot.id)` for every lot sold by `sellLivestockProduct` and refuse with its code/enabling tool; add a `state.livestock` branch to `resolveCollateralValueCents` (herd `valueCents`) so the advertised herd pledge resolves, and require a lien release before any live-head sale of a pledged herd.
- **Positive regression:** a pledged cull-cow lot sale is refused with `SALE_REQUIRES_LIEN_RELEASE` until payoff + `release_lien`; an unpledged lot sells normally.
- **Negative regression:** pledging an unpledged herd stores its value and raises headroom; selling it afterwards is refused.

## FB-06 (High) - The `wean` action reads dam age, so the weaned-head premium is unreachable

- **Where:** `src/farmbench/tools/livestock/registry-livestock-followups.ts#weanFollowup` (`daysSinceBirth = herd.daysSinceBirth ?? 0`); `src/farmbench/engine/livestock-growth.ts#weanEligibility` (`WEAN_MIN_AGE_DAYS.beef_cow_calf = 180`); contrast `src/farmbench/tools/registry/animal-care.ts#process_livestock`, which falls back to `ageFromWeightDays`.
- **Caller chain:** `manage_livestock action=wean` -> `weanFollowup` -> `weanEligibility({ ageDays: herd.daysSinceBirth ?? 0 })`. For a bought beef herd `daysSinceBirth` is undefined and nothing on the Night calving path sets it, so the age stays 0 forever and `WEAN_NOT_READY` is permanent. `weanedHead` and `weanedHeadPremiumCents` are therefore never produced by this action.
- **Evidence:** `daysSinceBirth` is only incremented when already defined (`livestock-tick.ts` Night block); `advanceHerdGestation` deliberately does not rewrite it; `buy_livestock` sets it only from catalog purchase age/adult/curve maturity, none of which beef has.
- **Persisted before/after:** `weanedHead` absent -> still absent after 300 days and after calving.
- **Ledger/NAV effect:** the weaned-head premium (a NAV bucket through `totalWeanedHeadPremiumCents`) is never created from `wean`.
- **Evidence class:** source-verified.
- **Fix:** derive calf age from the persisted calving stamp (`colostrum.lastBirth*`/`daysSinceCalving`) or from `ageFromWeightDays(avgWeightKg)`, and cap the weaned head by the newborn cohort, never by the whole herd.
- **Positive regression:** after a calving and 180+ days, `wean` accepts a bounded head and sets `weanedHead`.
- **Negative regression:** a herd with no calving stamp refuses `wean` even when old, and cannot tag more head than newborns.

## FB-07 (High) - `process_livestock` books full catalog value regardless of grade

- **Where:** `src/farmbench/tools/registry/animal-care.ts#process_livestock`; `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts`; `src/farmbench/catalog/data/products/livestock.json` (`cull-cow` 140000c/head, `beef-calf` 150000c/head).
- **Caller chain:** `process_livestock herdId product=cull-cow headCount=n` -> `livestockSaleGate` passes -> `amounts = livestockProductLotAmounts(basePrice, headCount)` -> `valueCents = 140000 x n` -> `livestock_sales` credit for `valueCents - removed.herdValueCents` -> inventory lot carries the same full value plus the state-derived grade.
- **Evidence:** the grade (`calfCullGrade` or the beef ladder) is stamped on the lot and is only applied by `gradeMultiplier` when `sell_product` runs; nothing discounts the minted lot value. A C-grade thin cow is booked at 140,000c/head and later settles at 100,800c (0.72).
- **Persisted before/after:** herd value 50,000c -> removed; inventory lot 140,000c; `livestock_sales` credited 90,000c.
- **Ledger/NAV effect:** inventory (and NAV) overstated by the grade discount; the processing gain is booked before the buyer prices the carcass.
- **Evidence class:** source-verified.
- **Fix:** price the minted lot at `amounts.valueCents * gradeMultiplier(grade)` (or carry the grade-adjusted quote from the same state-derived grading helper) and post the margin against that value.
- **Positive regression:** a C-grade thin cow mints a lot at the C-adjusted value; an A-grade healthy cow keeps catalog value.
- **Negative regression:** the lot's book value never exceeds the catalog quote, and the sum of processing margin + later sale margin equals the whole-chain result.

---

# Medium

## FB-08 (Medium) - `water` thaw grants permanent heat for a one-hour charge

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` (`waterAction === 'thaw'` writes `heated: true`, `frozenFraction: 0`); `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction` (heated returns 0); `src/farmbench/engine/water-operations.ts#installTroughHeater` (`TROUGH_HEATER_COST_CENTS = 3500`).
- **Caller chain:** `manage_livestock action=water waterAction=thaw` pays `WATER_THAW_CENTS_PER_HOUR * WATER_THAW_HOURS = 1800` and persists `waterQuality.heated = true`; every later tick (`thermalReserveForHerd`, `waterAvailabilityForHerd`) treats the trough as heated forever.
- **Evidence:** `heated` is spread into retained water quality each tick; there is no expiry. A later `water test` without `heated` can even flip it back to false.
- **Persisted before/after:** `waterQuality.heated` absent -> true; `frozenFraction` follows temperature -> 0 permanently.
- **Ledger/NAV effect:** utilities/cash 1,800c once instead of the 3,500c heater or recurring ice-breaking (600c per round).
- **Evidence class:** source-verified.
- **Fix:** make thaw a day-scoped ice-breaking record (e.g., stamp the day and let freeze return), or persist a heater only through the priced `installTroughHeater` seam; never let `test` silently clear it.
- **Positive regression:** the day after a thaw below -5 C, `frozenFraction` returns above 0 unless a heater was installed.
- **Negative regression:** installing the 3,500c trough heater keeps it at 0 through the season and survives a water test.

## FB-09 (Medium) - Disposal compounding measures from the newest outstanding death

- **Where:** `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (`Math.max(...outstandingOrdinals)`); contrast `src/farmbench/engine/predation.ts#deadStockDisposalGate` (`Math.min`).
- **Caller chain:** deaths append movements -> `staleDisposalClock` pairs dispose tasks and takes the newest remaining death -> `advanceDisposalCompounding` charges `disposalCompoundCharge(daysLate)`.
- **Evidence:** two carcasses at ordinals 100 and 110 on day 120 give daysSinceDeath 10 (from 110), not 20 (from 100). The deadline gate on the same herd uses the oldest and reports overdue.
- **Persisted before/after:** `daysLate` understated; charge at the base instead of the compounded tier.
- **Ledger/NAV effect:** under-charged fines; the documented compounding toward the cap is not reached.
- **Evidence class:** source-verified.
- **Fix:** use `Math.min(...outstandingOrdinals)` for the compounding clock (matching the deadline gate), or charge per outstanding death movement.
- **Positive regression:** three outstanding deaths charge from the oldest.
- **Negative regression:** a herd with one death keeps the same charge.

## FB-10 (Medium) - `parturition` mints a calf for free, bypassing dystocia and gestation loss

- **Where:** `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`.
- **Caller chain:** `manage_livestock action=parturition` at `daysBred >= gestationDays` -> `advanceGestation` -> `recordHerdBirth(head + litter)`. It never calls `gestationLossProbability` or `dystociaAtCalving`, and charges no fee.
- **Evidence:** the Night path (`livestock-breeding.ts#advanceHerdGestation` plus `livestock-tick.ts` dystocia block) applies both; this action does not.
- **Persisted before/after:** `breeding.status` bred -> open; `head` +1; `colostrum` +2 L; no loss draw.
- **Ledger/NAV effect:** a guaranteed live calf and head value with no cost or risk.
- **Evidence class:** source-verified.
- **Fix:** route `parturition` through the same calving settlement (loss probability, dystocia draw, birth movement, colostrum) and charge the `assist_birth` fee, or make it a read-only status action.
- **Positive regression:** `parturition` at due date can lose the calf under the same probability as Night.
- **Negative regression:** a routine calving still succeeds and books one calf.

## FB-11 (Medium) - Health-programme diagnostics are record-only

- **Where:** `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`.
- **Caller chain:** `run_herd_diagnostic kind=preg_check|lameness_score|fec|scc` -> charges veterinary/cash -> records `result` on `healthProgramme.tasks`. Only `vaccinate` (vaccination record) and dairy `scc` (SCC/mastitis/treatment) write consequence; `preg_check` never changes breeding, `lameness_score` never feeds lameness, `fec` never writes `parasiteProgramme.fecEpg` (so drench efficacy cannot read it), and `scc` on a beef herd is a paid no-op.
- **Persisted before/after:** task result only; herd otherwise unchanged.
- **Ledger/NAV effect:** 800-2,500c expense with no state effect beyond the record.
- **Evidence class:** source-verified.
- **Fix:** feed each result into its system (breeding status/calving forecast for preg_check, `lamenessScoreForHerd` input for lameness, `parasiteProgramme.fecEpg` for fec) and refuse `scc` for non-dairy herds.
- **Positive regression:** a `fec` diagnostic makes the next drench FEC-targeted; a `preg_check` records open/bred truth.
- **Negative regression:** dairy `scc` keeps its current SCC/mastitis/treatment behaviour.

## FB-12 (Medium) - Live weight never falls, so starvation cannot lower weight-based quotes

- **Where:** `src/farmbench/engine/livestock-tick.ts#finalizeHerdTick` (`avgWeightKg = min(cap, startingWeightKg + gainKg)`); `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth` (only adds).
- **Caller chain:** `advanceHerdForTick` -> `finalizeHerdTick`; the result is persisted as `herd.avgWeightKg`, read by `cullValueCents`/`defaultCullPriceCentsPerHead`, `auctionBookValueCentsPerHead` and `process_livestock`.
- **Evidence:** no engine path subtracts from `avgWeightKg`; a feed shortfall only zeroes the gain.
- **Persisted before/after:** starving herd keeps 250 kg (or 600 kg default) while condition and health fall.
- **Ledger/NAV effect:** cull/auction/processing quotes are weight-supported even when the animal is emaciated; only the condition factor moves.
- **Evidence class:** source-verified.
- **Fix:** allow a bounded daily weight loss under feed/water shortfall (e.g., a share of maintenance deficit), floored by the growth curve, and persist it through the same write path.
- **Positive regression:** two weeks of zero feed lowers `avgWeightKg` and the cull quote.
- **Negative regression:** a well-fed growing herd still gains on the curve.

## FB-13 (Medium) - Product-sale welfare multiplier is species-wide and lost after processing

- **Where:** `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`welfareHerds = state.livestock.filter(species)`, `processedWelfareScores` only for `meat-chicken`, `settlementStageMultiplier`).
- **Caller chain:** `sell_product product=cull-cow` -> welfare score is the head-weighted average over every beef herd still present -> multiplier applied. If the source herd was fully removed by processing, only other herds (or none) remain.
- **Evidence:** `lineageHerds` narrows only the gate block, not the welfare score; `processingQuality.welfareScore` is read only for `meat-chicken`.
- **Persisted before/after:** a sick herd's low welfare is diluted by a healthy herd, or discarded entirely after removal.
- **Ledger/NAV effect:** the low-welfare discount is under-applied (up to the 0.9 vs 1.08 band).
- **Evidence class:** source-verified.
- **Fix:** price welfare from the lot's source herd(s) (`sourceHerdIds`/`processedFromLotId`) and carry `processingQuality.welfareScore` for every processed meat lot, not just chicken.
- **Positive regression:** a C-grade lot from a low-welfare herd keeps its own multiplier.
- **Negative regression:** a second healthy herd cannot raise it.

## FB-14 (Medium) - Beef cull class ignores disease, health and lameness

- **Where:** `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` generic tail (after the broiler/layer/feedlot/swine/dairy/sheep branches).
- **Caller chain:** `cullQuoteForHerd` (live sale and `send_to_processing`), `cull_livestock` advisory, `sellLivestockProduct` cull quotes read it.
- **Evidence:** the tail computes only `openTooLong` (`breeding.status === 'open' && daysOpen > 90`) and `poorCondition` (`conditionScore <= 2`); `herd.disease`, `healthPct < 70` and the bounded lameness score are not read, unlike sheep/dairy/feedlot.
- **Persisted before/after:** no mutation (classification); the quote differs.
- **Ledger/NAV effect:** overstated cull quote/NAV for a diseased cow; the withdrawal/quarantine gate still blocks the sale itself.
- **Evidence class:** source-verified; same as the prior audit's FB-01.
- **Fix:** mirror the sheep branch: mark cull when `herd.disease !== undefined`, `health < 70` or `lamenessScore >= 2`, and publish the reason.
- **Positive regression:** a healthy bred beef cow quotes `prime`.
- **Negative regression:** a cow with disease and health 55 does not quote `prime`.

## FB-15 (Medium) - Manure handling wage is posted for swine only

- **Where:** `src/farmbench/engine/livestock-tick.ts` Night block (`if (night && herd.speciesId === 'swine' && headAfterFox > 0)`); `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`.
- **Caller chain:** `advanceHerdForTick` -> the swine-only block posts `labor` debit / `cash` credit.
- **Evidence:** the preceding comment says the per-head handling wage is posted nightly from the constant; manure accrues for every species (`animal.daily_manure_kg_per_head / 4`), but only swine pays.
- **Persisted before/after:** `manureKg` rises for beef; no labor/cash posting.
- **Ledger/NAV effect:** understated upkeep for beef (higher net income and cash).
- **Evidence class:** source-verified; same as the prior audit's FB-02.
- **Fix:** apply the guard to every species with positive head (or document swine as intentional and rename the constant).
- **Positive regression:** swine posts the wage.
- **Negative regression:** a beef herd with manure accrual posts the same per-head wage.

## FB-16 (Medium) - Paid predation mitigation is floored at the baseline disease hazard

- **Where:** `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (`Math.max(1, introductionMultiplier ?? 1)`); `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`; `#DISPOSAL_METHODS`.
- **Caller chain:** `manage_predation dispose` sets the method -> Night `predationIntroductionMultiplier` returns `(1 + hygiene terms) x diseaseFactor` (render 0.75) -> `advanceHerdDisease` floors it to 1.
- **Evidence:** with no hygiene penalties, rendering yields 0.75 but the annual risk uses 1; only values above 1 matter.
- **Persisted before/after:** `predation.disposalMethod` changes; the disease hazard does not fall below baseline.
- **Ledger/NAV effect:** the paid render/compost cost buys no reduction in introduction risk.
- **Evidence class:** source-verified; same as the prior audit's "paid mitigation floored".
- **Fix:** remove the floor for mitigation factors (keep a lower bound above 0, e.g. `Math.max(0.25, ...)`), or fold predation hygiene into a separate multiplier that may reduce risk.
- **Positive regression:** render lowers the computed annual risk relative to bury under identical hygiene.
- **Negative regression:** an unmanaged herd keeps the baseline exactly.

## FB-17 (Medium) - Water test trusts caller nitrate/salinity; water treat changes nothing

- **Where:** `src/farmbench/tools/livestock/registry-livestock.ts#waterLivestock` (`nitratePpm = numberArg(input,'nitratePpm',12)`, `salinityPpt = numberArg(input,'salinityPpt',0.4)`; the `treat` branch posts the fee and returns `treated: true` without writing `waterQuality`).
- **Caller chain:** `manage_livestock action=water waterAction=test` writes `waterQuality` from caller numbers; `waterAction=treat` pays `max(1,200c, 12c/head)` and leaves quality unchanged.
- **Evidence:** the test handler is the only writer of `nitratePpm`/`salinityPpt`; treat posts `utilities`/`cash` and writes no field.
- **Persisted before/after:** test: caller values -> `qualityScore`; treat: cash falls, `waterQuality` identical.
- **Ledger/NAV effect:** a caller can claim clean water; a paid treatment cannot clean it.
- **Evidence class:** source-verified.
- **Fix:** derive the lab result from a seeded draw over persisted source/soil state (or a paid lab tool), echo caller values as ignored; have `treat` lower nitrate/salinity/quality penalties and record the treatment.
- **Positive regression:** `treat` raises `qualityScore` and clears the unsafe flags.
- **Negative regression:** `nitratePpm: 0` from the caller is echoed as ignored.

## FB-18 (Medium) - SEIR individual deaths are never settled

- **Where:** `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsSeir` (infected progress < 0.02 -> `healthStatus:'dead', status:'dead'`); `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` (aggregate `deaths` handled separately; dead rows are filtered before persistence and cohort head is reconciled back to `herd.head`).
- **Caller chain:** Night `advanceHerdDetail` -> SEIR marks a head dead -> later `animals.filter(isTrackedAnimal)` drops it -> `cohorts` first pen absorbs the difference so `rolledHead === herd.head` -> `individuals` persisted without the dead row.
- **Evidence:** no `death` movement, no `removeHeadAndValue`, no value write-down is emitted for the SEIR death; the aggregate `withinHerdMortalityFor` removes head on its own. The dead row disappears instead of being disposed.
- **Persisted before/after:** individuals table loses one active row for one tick; herd head/value unchanged by that event; `healthStatus` never persists as dead.
- **Ledger/NAV effect:** none directly; the per-head death is cosmetic and cannot be observed or disposed.
- **Evidence class:** source-verified.
- **Fix:** either settle SEIR deaths through the same `removeHeadAndValue` path once per animal (and persist the dead row until disposal), or do not mark them dead in SEIR - keep them `infected` so the aggregate settlement remains the only death authority.
- **Positive regression:** a SEIR death writes one death movement and one proportional value write-down.
- **Negative regression:** a recovered animal is not removed and herd head is unchanged.

## FB-19 (Medium) - Daily pasture intake ignores the herd's paddock

- **Where:** `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` (maps over every assigned pasture field); contrast `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock` (refuses unless `herd.paddockId === paddockId`).
- **Caller chain:** Night/any tick `advanceHerdForTick` -> `pastureIntake` -> consumes every field with `pastureAcres > 0` and standing forage, regardless of where the herd stands.
- **Evidence:** no `paddockId` is read in `pastureIntake`; the rotation tools enforce location only for their own bout.
- **Persisted before/after:** field `forageKgHa` falls on all assigned fields every tick; herd feed sufficiency rises from them.
- **Ledger/NAV gain:** pasture feed is credited to the herd and depletion is not priced to a paddock, so rotation rest is bypassed by simply not using the tools.
- **Evidence class:** source-verified.
- **Fix:** restrict daily intake to the field/paddock the herd is assigned to (or to the paddock's acreage), and leave other assigned fields to rest.
- **Positive regression:** a herd in PADDOCK-A depletes only PADDOCK-A.
- **Negative regression:** a herd with no pasture assignment gets zero pasture intake.

## FB-20 (Medium) - Night material-vector exposure never becomes a farm-level episode

- **Where:** `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (appends `materialVectorEpisodeIds` only); `src/farmbench/engine/livestock-movements.ts#appendMaterialVectorEpisode`/`#transferMaterialVectorExposure`; `src/farmbench/engine/livestock-sale-gate.ts` (`activeMaterialVectorEpisode` or fresh marker).
- **Caller chain:** Night detects a hazardous active feed lot -> stamps the herd marker -> no farm-level `HealthEpisodeState` is appended. Only the `feed` tool calls `transferMaterialVectorExposure`, which appends the episode.
- **Evidence:** `appendMaterialVectorEpisode` has exactly one caller, `transferMaterialVectorExposure`, and that has exactly one production caller, `feedLivestock`.
- **Persisted before/after:** marker id added (last 8); `healthEpisodes` unchanged.
- **Ledger/NAV effect:** the quarantine block lasts `MATERIAL_VECTOR_MARKER_FRESH_DAYS = 14` and then lapses with no confirmation.
- **Evidence class:** source-verified (`lat.md/livestock-systems.md` says finance/tool layers materialize the episode; finance does not).
- **Fix:** call `appendMaterialVectorEpisode` from the Night detection (or a finance Night step) using the persisted marker's lot id, so a confirmed episode blocks until cleared.
- **Positive regression:** Night-detected exposure appends one episode and the sale gate reports `QUARANTINE_BLOCK` past day 14.
- **Negative regression:** the feed-tool path does not append a duplicate episode for the same lot/day.

## FB-29 (Medium) - Disposal pairing evidence is evicted, so settled deaths re-compound

- **Where:** `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS` (20); `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock` (pairs against `care.recentTasks` filtered to `dispose`); `#advanceDisposalCompounding` (guard checks only `key@clockOrdinal`).
- **Caller chain:** a death at day 10 -> dispose at day 11 (care record) -> twenty later care tasks (feed/water/clean/etc.) roll the dispose record out of the 20-entry ring -> next Night `pairedDisposalClear` reports the day-10 death outstanding again -> the compounding guard sees a new night key and charges again.
- **Evidence:** the care ledger is the only dispose evidence; `MAX_CARE_TASK_RECORDS` is 20; the settlement set stores `key` and `key@ordinal` but the check is `nightKeys.every(...)`, never the plain `key`.
- **Persisted before/after:** a settled death becomes outstanding again; a second disposal charge posts for the same carcass.
- **Ledger/NAV effect:** duplicate fines and neighbour complaints for an already-disposed carcass.
- **Evidence class:** source-verified.
- **Fix:** persist disposal settlement per death movement (e.g., a `disposedMovementIds` set, or treat `disposalCompoundedMovementIds` plain keys as terminal) instead of re-deriving from the rolling care ledger; keep the care record only for observation.
- **Positive regression:** after 25 later care tasks, a disposed death stays cleared and is never charged again.
- **Negative regression:** an undisposed death still compounds each night and the deadline alert still fires.

---

# Low

## FB-21 (Low) - `sharedWater` contact input has no live caller

- **Where:** `src/farmbench/engine/livestock-disease.ts#withinHerdContactFactor`/`#advanceHerdDisease` (`sharedWater`); `src/farmbench/engine/livestock-tick.ts` caller does not pass it.
- **Evidence:** the only `sharedWater:` occurrence in `src` is the option read inside `advanceHerdDisease`.
- **Effect:** a shared water/mineral point never raises within-herd contact.
- **Fix:** pass `sharedWater` from the tick when herds share a trough/paddock, or delete the input.
- **Positive regression:** shared trough gives contact factor > 1. **Negative:** separate water stays 1.

## FB-22 (Low) - Incident grade write-down is computed but never applied

- **Where:** `src/farmbench/engine/grazing.ts#consumeHerdIncidentTick` (`gradeWriteDownShare`); `src/farmbench/engine/species-husbandry.ts#advanceHerdIncidentsNight` applies only health/condition/feed.
- **Evidence:** `gradeWriteDownShare` has no consumer in `src` beyond the producer/reader structs.
- **Effect:** the documented "sale lots carry the grade write-down share" does not happen.
- **Fix:** stamp the write-down on the next minted lot or lower herd-based grades while an incident is active.
- **Positive regression:** an active incident lowers the cull lot grade. **Negative:** no incident leaves grade unchanged.

## FB-23 (Low) - Colostrum counters reset only at the next birth

- **Where:** `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`; only caller `#recordHerdBirth`.
- **Evidence:** no year-boundary caller exists. The window closes by age, so stale counters do not change mortality or sale.
- **Effect:** observation-only stale `newborns`/`calvesFed`/`calvesMissed`.
- **Fix:** call the reset from the Night tick at year rollover (keeping `lastBirth*` and `reserveL`).
- **Positive regression:** day-365 rollover clears counters. **Negative:** the adult cow's health/reserve is unchanged.

## FB-24 (Low) - Drench clears no persisted parasite burden

- **Where:** `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` (`drench`); `src/farmbench/engine/livestock-husbandry.ts#parasiteLoadForHerd` (reads paddock load only).
- **Evidence:** drench posts 1,500c, adds +efficacy x 2 health and a 48-tick treatment, but writes no burden field (none exists); the health penalty from `parasiteLoadForHerd` persists.
- **Fix:** lower the paddock load or add a persisted herd burden that drench reduces.
- **Positive regression:** drench lowers the parasite penalty. **Negative:** withdrawal still blocks sale.

## FB-25 (Low) - Per-head nutrition readout has no live caller

- **Where:** `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus`/`#nutritionShareAlerts`.
- **Evidence:** no caller in `src`; the tick publishes `HERD_HUNGER_THIRST` and `reserveAlerts` instead.
- **Fix:** wire the tier readout into observation or delete it.

## FB-26 (Low) - Beef bedding staleness is not priced by the welfare index

- **Where:** `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (`beddingScore` only for `layer`/`broiler`).
- **Evidence:** `isLitter` is false for beef, so beddingScore stays 10 even with stale bedding; only `careScore` (via `careStatus`) can move.
- **Fix:** include bedding-sensitive ruminants (`WELFARE_SPECIES_BANDS.beddingSensitive`) in the bedding component.

## FB-27 (Low, PROMPT-DRIFT) - `livestockDetail` selection is ignored

- **Where:** `src/farmbench/engine/run-config.ts#resolveRunConfig` hardcodes `livestock: { detail: 'individual' }`; `#resolveLivestockDetail` accepts an override that nothing passes.
- **Evidence:** `selection.livestockDetail` is declared on `RunConfigSelection` but never threaded.
- **Effect:** the requested `herd` detail is never honoured; attribution differs, not the scoring path.
- **Fix:** pass `selection.livestockDetail` into `resolveLivestockDetail`.
- **Positive regression:** `herd` selection yields herd detail. **Negative:** the default stays `individual`.

## FB-28 (Low, documentation drift) - `enableDisposalCompounding` is intentionally unread

- **Where:** `src/farmbench/engine/livestock-husbandry.ts` (field declaration with the legacy note); `lat.md/livestock-systems.md` (disposal section) and `lat.md/finance-night.md` still say opt-in/realism-gated.
- **Evidence:** no read of the field in `src`; `advanceDisposalCompounding` runs unconditionally from `disposalCompoundingNight`.
- **Fix:** update the lat.md text (source is already correct per the prompt's stated design).
- **Note:** this is a documentation finding, not a functional bug.
