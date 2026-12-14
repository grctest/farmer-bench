# Core plan 03 - Pests, diseases, weeds, beneficials and wildlife

> **Bundle:** digests C07 (5 wildlife entities), C08 (4 beneficial entities), C09 (9 pest-profile + 3 weed-system entities) - 21 audits.
> **Evidence:** 283 findings - C0 H11 M39 L96. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/02-crops-weather-agronomy.md` (pests/agronomy), `core_proposals/04-livestock-wildlife.md` (wildlife), plans 02 (livestock), 04 (crops).
> **CORE_BACKLOG modules in scope:** pests, agronomy, crop-completion, field-history, beneficials, wildlife, predation, observe.

## 1. Why this bundle

These are the "pressure → decision → settlement" paths. Three patterns dominate:
a single scalar standing in for per-guild pressure, a decision model that prices a
different loss than settlement applies, and an observation surface that leaks
hidden state or charges for nothing. The wildlife family alone repeats two P0
defects across all five species, and the beneficial family repeats four defects
across all four products - so this bundle rewards fixing shared functions once.

## 2. Evidence base

| Slice | Audits | Severity | Richest audits |
|---|---|---|---|
| C07 wildlife | 5 | H10 M7 L27 | crow, goose (full docs); deer is shortest |
| C08 beneficials | 4 | M4 L17 | lacewing (adds a 6th cluster); the other three near-identical |
| C09 pests/weeds | 12 | H1 M28 L42 | potato-late-blight (11), fusarium-head-blight (9), white-mould (8), waterhemp (7) |

Shared, count-once defects: `WLD-*-H1/H2`, `WLD-*-M1`, `LW/LB/PW/PM-01..05`.

## 3. Shared root causes

1. **One scalar per field** - scouting stores `max(weeds, insects, disease)` and harvest settles one profile, so guild-specific pricing, alerts and density feedback all collapse.
2. **Decision and settlement use different loss models** - wildlife payback vs `wildlifeFieldFactor`; published control cost vs ledger charge; published max-loss vs applied band.
2. **Noisy-observation contract bypassed** - stale reads fall back to hidden pressure, status publishes an exact damage factor, scout charges without recording.
3. **Rules keyed to a few crops** - `CROP_SPRAY_WINDOWS` covers 3 hosts; DON stamps barley only.
4. **Dead machinery with live documentation** - projections, degree-day helpers and species seed-return chains have no production caller.
5. **Advisory-only gates that read as enforced** - potato outlet matrix, provisional profiles, beneficial disease targets.

## 4. Work packages

### WP-E01 Wildlife scouting must not charge for a no-op (P0)
- **Problem:** `recordWildlifeObservation` deliberately returns unchanged state on an all-zero draw for an unseamed field, but `scout_wildlife` always posts the fee and reports `seamActive: true`/`damageModelActivated: true`; a later status contradicts it.
- **Evidence:** `wildlife/crow#WLD-crow-H1`, `deer#DR-01`, `goose#WLD-goose-H1`, `rabbit#WLD-rabbit-H1`, `vole#WLD-vole-H1`.
- **Files:** `engine/wildlife.ts#recordWildlifeObservation` (804-812), `tools/registry/wildlife.ts` (47-59, 66-110).
- **Change:** Return a `recorded` flag from the engine and skip the ledger post when nothing was recorded; return `NO_WILDLIFE_OBSERVATION` with `seamActive: false`; derive both flags from returned state; optionally require a planted stand.
- **Acceptance:** planted host crop in season with a non-zero draw charges once, stores one record and reports active; bare/fallow charges nothing with cash unchanged and seam inactive.

### WP-E02 One loss model for the wildlife payback guard (P0)
- **Problem:** `economicThresholdForSpecies` prices `min(0.18, damagePerAnimalDay*exposureDays)` but settlement applies `pressure*damagePerAnimalDay` averaged by GDD and weighted by the season index; every species saturates at the cap in the guard, so controls are recommended that cannot repay (crow ~505¢/ac max vs 12,600 priced; deer fence threshold 0.370 vs >1 warranted; goose max 668¢ < 900¢ control; rabbit 780 < 900; vole 1,120 < 1,400).
- **Evidence:** `crow#WLD-crow-H2`, `deer#DR-04`, `goose#WLD-goose-H2`, `rabbit#WLD-rabbit-H2`, `vole#WLD-vole-H2`.
- **Files:** `engine/wildlife.ts#economicThresholdForSpecies` (311-343), `#wildlifeTreatmentDecision` (345-409), `#wildlifeFieldFactor` (506-533), `phenology.ts#seasonQualityIndex`, `crop-completion-harvest.ts` (1106-1121).
- **Change:** Price the guard from the season-integrated loss settlement can actually deliver (or a shared season integral clamped to species bands), use the field's crop value, add crow's harvest path, and document when control cannot pay.
- **Acceptance:** a pressure profile whose preventable season loss exceeds control cost reports `treat: true`; full-pressure season with the cheapest control reports `treat: false` and no cash moves; decision net benefit equals settlement-avoided loss at every pressure.

### WP-E03 Wildlife observation contract: no hidden pressure, no exact factor (P1)
- **Problem:** Without a fresh observation, install/status fall back to hidden `wildlifePressure`, and status publishes `fieldDamageFactor`, a near-exact function of hidden pressure and control efficacy; installing a control silently activates the damage seam.
- **Evidence:** `crow#WLD-crow-M1`, `deer#DR-02`, `goose#WLD-goose-M1`, `rabbit#WLD-rabbit-M1`, `vole#WLD-vole-M1`.
- **Files:** `engine/wildlife.ts#installWildlifeControl` (699-733, 766-773), `tools/registry/wildlife.ts` (115-160, 184-232).
- **Change:** Require a fresh observation for decisions or return advisory nulls; make the seed mandatory; omit or band `fieldDamageFactor` when stale; disclose activation on install.
- **Acceptance:** fresh sighting → decisions use observed values; stale → pressure/decision null with no hidden read and no exact factor; install on unscouted field refuses or states activation.

### WP-E04 Wildlife window alignment, extra controls and alert payloads (P2)
- **Problem:** Seasonal pressure bands run past the damage window (crow 39 days, goose 59, rabbit 79; vole inverse); rabbit's only control is short-lived and decays to ~11%; alerts omit threshold and active controls; the threshold floor in the damage path makes damage a step function; schema admits ignored aliases; prompts describe an older model.
- **Evidence:** `crow#WLD-crow-M2`, `goose`, `rabbit#WLD-rabbit-M2`, `#WLD-rabbit-M3`, `deer#DR-03`, `#DR-05`, `crow#WLD-crow-L1`..`L5`.
- **Files:** `engine/wildlife.ts#WILDLIFE_PROFILES` (45-84), `#wildlifeVulnerableOnDay` (488-500), `#WILDLIFE_CONTROLS` (115-123), `#controlEfficacy` (274-293), `#wildlifeAlerts` (835-885), `tools/input-schema-fallbacks.ts` (116-121).
- **Change:** Zero pressure outside the vulnerable window; add a durable rabbit control; publish threshold + active controls + `nextStep`; keep the floor in the purchase decision only; map or drop `enforcePayback` aliases; fix prompt premises (no source change for that part).
- **Acceptance:** out-of-window days show zero or flagged pressure with `treat:false`; one rabbit purchase covers 90 days at useful efficacy; alert payload contains threshold and controls; 0.12 → no damage, 0.14 → `0.14*0.045` damage.

### WP-E05 Sunflower bird loss must follow crow pressure (P1)
- **Problem:** `birdDamagePctForExposure` depends only on crop id, days past maturity and netting - never on crow pressure, season or field observation; the two crow loss models disagree.
- **Evidence:** `crow#WLD-crow-M3`.
- **Files:** `engine/wildlife.ts#birdDamagePctForExposure` (437-462), `crop-completion-harvest.ts` (1106-1121).
- **Change:** Scale exposure by seeded crow pressure (or fresh observation) and publish the same factor in field readout and harvested lot.
- **Acceptance:** high pressure with delayed harvest loses more than low pressure; zero crow pressure produces zero exposure loss.

### WP-E06 Beneficial settlement must credit every targeted guild (P1)
- **Problem:** Settlement calls `fieldPestSuppression(..., [settledProfile.id])`, so only the one guild modelled that day can be suppressed and an undefined profile passes `[]` (factor exactly 1); the release result reports nominal suppression that may never settle.
- **Evidence:** `beneficial/lacewing#LW-01`, `lady-beetle#LB-01`, `parasitic-wasp#PW-01`, `predatory-mite#PM-01`.
- **Files:** `agronomy.ts:1687-1692`, `pests.ts#profileForCropState` (514), `beneficials.ts#cropRelevantBeneficialSuppression` (335-357), `#beneficialSuppression` (360-383), `tools/registry/field-work.ts` (1786-1791).
- **Change:** Pass every pressured guild id (or apply each active release's per-guild factor before profile selection), keep the narrowing as a filter not a single-id gate, and account per-guild pressure; alternatively return `settledPestProfileId` + `suppressionApplies` and never publish the nominal factor as settled.
- **Acceptance:** a release targeting the non-settled guild is still credited at harvest on a two-guild field; no release is bit-identical; a release with no target guild makes no claim; an unsettled profile no longer silently reports 1.

### WP-E07 One price for one beneficial release (P1)
- **Problem:** `releaseBeneficials` charges the per-acre band and separately consumes a per-each `beneficial:<id>` lot priced at the same cents - no offset between the two authorities.
- **Evidence:** `lacewing#LW-02`, `lady-beetle#LB-02`, `parasitic-wasp#PW-02`, `predatory-mite#PM-02`.
- **Files:** `beneficials.ts#releaseBeneficials` (172-202), `catalog/data/products/bee_supply.json` (66-124).
- **Change:** Let a consumed lot offset the cash charge, or stop consuming the lot and sell in per-acre units; keep funds-check → ledger → lot-decrement ordering.
- **Acceptance:** one lot + 10 acres produces one charge and one decrement; no lot keeps the per-acre charge; a rejected release consumes no lot and writes no ledger entry.

### WP-E08 Beneficial persistence window and expiry alerts (P2)
- **Problem:** `untilDay = min(365, day + persistenceDays)` with `day <= untilDay` gives persistence+1 active days and truncates late-season releases; `daysRemaining` is 0 on the last active day; no alert block surfaces expiry.
- **Evidence:** `lacewing#LW-04`, `#LW-05`, `lady-beetle#LB-04`, `#LB-05`, `parasitic-wasp#PW-04`, `#PW-05`, `predatory-mite#PM-04`, `#PM-05`.
- **Files:** `beneficials.ts` (76-87, 187, 271), `observe-alerts.ts` (no beneficial block), `observe.ts` (3851 view).
- **Change:** Use `day + persistenceDays - 1` (or publish the effective window), assert one arithmetic in view/settlement/cap, add an expiry alert at ≤3 days and on expiry with `release_beneficials` as the enabling tool, and publish `untilDay - day + 1` while active.
- **Acceptance:** a release on day 100 is inactive on day 100+persistence; a day-340 release never activates next year; a one-day-left release alerts once naming the tool.

### WP-E09 Pest settlement must carry per-guild pressure (P1)
- **Problem:** `settlementProfile` is resolved with `{weeds:0, insects:0, disease: diseasePressure}` and a persisted id returns immediately, so an insect or weed profile is priced against disease pressure (double-counting disease, settling nothing at disease 0); a persisted non-disease id makes disease severity fall back to the 0.25 default instead of the host's 0.18/0.22.
- **Evidence:** `corn-rootworm#WLD-CRW-M1`, `soybean-aphid#WLD-SBA-M1`, `waterhemp#W-01`, `gray-leaf-spot#WLD-GLS-M1`.
- **Files:** `crop-completion-harvest.ts#applyHarvestCompletion` (1013-1028, 1232-1286), `pests.ts#profileForCropState` (535-559), `#pestSettledValueFactor` (612), `#pestSettlementEconomics` (719).
- **Change:** Persist per-guild pressure beside `settledPestProfileId` and resolve the settlement profile from the pressure's guild; apply the host's published max loss; mark disease `pestEconomics` as not applied or omit it.
- **Acceptance:** persisted rootworm at insect 0.4/disease 0 settles rootworm once from 0.4; disease 0.4 with a persisted insect id settles disease once at its band; zero disease settles no disease factor.

### WP-E10 Infection pressure must be an integral, not a last value (P1)
- **Problem:** `withStandTelemetry` writes `infectionPressure` only when > 0 and overwrites, so there is no decay, maximum or integral: a dry tail keeps the last peak, a milder day replaces a severe one, and maturity writes 0; the nightly potato write replaces `cropQuality` wholesale and drops the stamped profile.
- **Evidence:** `white-mould#WLD-WM-M2`, `fusarium-head-blight#NEW-03`, `dry-bean-sclerotinia#DS-2`, `potato-late-blight#NEW-01`.
- **Files:** `agronomy.ts` (1539-1542, 1934-2034), `crop-zones.ts` (1817-1966), `crop-completion-harvest.ts` (1004-1052).
- **Change:** Persist a decayed cumulative severity or rolling maximum during susceptible stages and write every tick including zero; merge `cropQuality` instead of replacing.
- **Acceptance:** infect at flowering then 20 dry days lowers harvest pressure below the peak and clears the head-rot alert; 0.8 then 0.3 settles 0.8; a mature Night keeps the stamp.

### WP-E11 DON stamping: both hosts, aware of head spray (P1)
- **Problem:** `donRiskPct`/`fusariumRejected` are set only for barley in the whole-field path (the zoned path stamps wheat too), and the stamp ignores `sprayedAtHead`, so barley at pressure ≥0.5 is refused everywhere even after a compliant head fungicide.
- **Evidence:** `fusarium-head-blight#FB-1`, `#NEW-01`.
- **Files:** `crop-completion-harvest.ts` (973-979, 1326), `crop-zone-commit.ts` (525-533), `crop-quality.ts#MALTING_DON_REJECT_RISK_PCT` (1868), `drying.ts#mycotoxinRiskContextForLot`.
- **Change:** Stamp DON for both hosts, keep rejection/malting logic barley-only, and apply `treatmentEfficacy * protectedShare` when sprayed at head.
- **Acceptance:** zone-less wheat at 0.6 stamps 60; sprayed barley at 0.6 stamps below 50 and stays eligible; dry heads stamp nothing.

### WP-E12 One resolver for treatment cost (P1)
- **Problem:** The published per-acre treatment cost drives advice but not the ledger; a weeder pass on a disease-settled field is billed the disease price; a herbicide pass can miss the weed ladder; two charge-identity schemes coexist.
- **Evidence:** `waterhemp#W-02`, `dry-bean-sclerotinia#DS-3`, `fusarium-head-blight#NEW-02`, `potato-late-blight#PB-6`.
- **Files:** `agronomy.ts#weedCompletionCharges` (773-815), `pests.ts#pestTreatmentChargeCents` (304-312), `#weedSpeciesTreatmentChargeCents`, `crop-operations.ts` (932-971), `application-constraints.ts#weedPassChargeCents` (1716).
- **Change:** One resolver prices a treatment by the order's guild; charge the profile cost once per matching spray completion (deduped by order id); restrict the weed charge to weed profiles; delete the duplicate identity helpers.
- **Acceptance:** a fungicide pass debits the same per-acre cost the threshold used exactly once on replay; a weeder pass on waterhemp debits the weeder price; a non-sclerotinia spray is never billed sclerotinia's price.

### WP-E13 Spray windows for every host (P1)
- **Problem:** `CROP_SPRAY_WINDOWS` is keyed `dry_bean | barley | potato`, so corn, soybean, winter wheat and sunflower can never raise a window alert; sunflower settles with dry-bean's window silently; potato's window outlives its label stage.
- **Evidence:** `fusarium-head-blight#FB-2`, `white-mould#WLD-WM-M1`, `gray-leaf-spot#WLD-GLS-L3`, `potato-late-blight#PB-8`, `dry-bean-sclerotinia#DS-4`.
- **Files:** `pests.ts#CROP_SPRAY_WINDOWS` (1250-1282), `#cropSprayWindowAlert` (1294), `observe-alerts.ts` (1310-1328), `application-constraints.ts` (754-768).
- **Change:** Widen the rule to all hosts with stage-relative windows and the profile's action pressure; align potato's window with the label cutoff.
- **Acceptance:** each host at its susceptible stage above action pressure raises an alert with a deadline and `spray_field`; nothing fires outside the window or below pressure; no alert recommends an unsprayable product/stage pair.

### WP-E14 One potato blight model (P1)
- **Problem:** `potatoBlightPressure` uses its own 10-30 C envelope and `precipMm/4`, ignoring the profile's 7.2/29 C band, degree days and leaf-wetness threshold; the harvest overlay, protectant window and cure read that model, so tuning the profile does not move settlement; sclerotinia treats unknown wetness as full wetness.
- **Evidence:** `potato-late-blight#PB-1`, `#PB-7`, `dry-bean-sclerotinia#DS-5`.
- **Files:** `crop-quality.ts#potatoBlightPressure` (63-102), `#potatoBlightQuality` (106-109), `#potatoBlightTimingAdjustment` (2042), `pests.ts#sclerotiniaDiseasePressure` (569-588), `crop-zones.ts` (1931-1947).
- **Change:** Derive blight pressure from degree days, leaf wetness and infection pressure with the profile; consume `maxYieldLossPct`; return a conservative wetness share when unknown.
- **Acceptance:** higher profile degree days at fixed weather settles a monotonically lower grade/value; a dew-heavy dry day raises pressure above the rotation floor; unknown sclerotinia wetness yields a share below 1.

### WP-E15 Scouting focus and live threshold crop value (P1)
- **Problem:** `scout_field` stores `max(weeds, insects, disease)` and the alert re-derives all three guilds from that scalar, ignoring `focus`, so a weed walk can raise a rootworm alert; the live call site passes no catalog so the threshold always uses the 100,000¢/acre fallback (potato threshold 0.12 instead of 0.018, 6.6x late).
- **Evidence:** `waterhemp#W-03`, `corn-rootworm#WLD-CRW-L2`, `gray-leaf-spot#WLD-GLS-L1`, `white-mould#WLD-WM-L2`, `potato-late-blight#PB-4`, `white-mould#WLD-WM-L1`, `fusarium-head-blight#FB-5`.
- **Files:** `tools/registry/field-work.ts` (915-940), `pests.ts#pestObservationAlerts` (655-688), `observe-views.ts` (4975), `#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` (593).
- **Change:** Store the resolved profile/guild and per-guild pressure on the scouting entry and alert only that guild; thread the catalog into observation options.
- **Acceptance:** a weed-only corn scout yields a waterhemp alert or none, never rootworm; a genuine insect scout still raises rootworm; a potato alert computes from 660,000¢/acre.

### WP-E16 Max-loss bands must bound settlement (P2)
- **Problem:** `fusariumTimingAdjustment` hardcodes coefficients and never reads the profile's 0.3 max loss (value factor 0.6 at pressure 1 = 40% loss); `potatoBlightQuality` applies `1 - 0.6*pressure` with a 0.4 floor against a published 0.5 maximum.
- **Evidence:** `fusarium-head-blight#FB-3`, `potato-late-blight#PB-9`.
- **Files:** `crop-quality.ts#fusariumTimingAdjustment` (2010), `#potatoBlightQuality` (106-109), `pests.ts` (415, 434).
- **Change:** Pass the profile (or its max loss) into both adjustments and derive `1 - pressure*maxYieldLossPct`.
- **Acceptance:** raising `maxYieldLossPct` lowers the harvest factor monotonically at fixed pressure; zero pressure stays 1.

### WP-E17 Provisional disease profiles: implement or disclose (P2)
- **Problem:** PVY/blackleg write no pressure, quality, lot stamp or grade - only an advisory card and forecast alert - and the scout card omits the `provisional` provenance the alert shows; scouting can name a profile that never settles; the "shadowed by late blight" premise holds only from vegetative onward.
- **Evidence:** `potato-provisional-diseases#PP-1`, `#PP-3`, `#PP-4`, `potato-late-blight#PB-5`.
- **Files:** `pests.ts#profileForCropState` (544-546), declared scope (437-441), `tools/registry/field-work-advisory.ts` (109-287), `crop-completion-harvest.ts` (936-1074).
- **Change:** Either add a bounded persisted channel plus provisional harvest grades, or publish `implemented:false`/`provisional:true` everywhere and state the threshold exclusion; document first-match order per stage.
- **Acceptance:** if implemented, a high-PVY stand settles a lower grade; if advisory-only, the card shows `provisional:true` and late blight keeps its threshold alert; an emergence scout names PVY and a flowering scout names late blight deterministically.

### WP-E18 Beneficial disease-guild coverage (P2)
- **Problem:** `BENEFICIAL_PROFILES` targets only soybean aphid, corn rootworm and gray leaf spot, so releases for sclerotinia, head blight, white mould and PVY/blackleg are refused before any ledger write.
- **Evidence:** `fusarium-head-blight#NEW-04`, `dry-bean-sclerotinia#DS-6`, `white-mould#WLD-WM-L4`, `potato-provisional-diseases#PP-5`.
- **Files:** `beneficials.ts#BENEFICIAL_PROFILES` (24-57), `#beneficialTargetsCrop` (315-326), `agronomy.ts` (1687-1692).
- **Change:** Add provisional profiles with register rows, or make the refusal list the supported guilds; document if deliberately inert.
- **Acceptance:** a targeting release is accepted and lowers suppression; an unrelated release is still refused with no ledger move.

### WP-E19 Weed seedbank: one control law and the species chain (P1)
- **Problem:** The Night caller hardcodes `controlled: false`, so the control branch is only exercised by the projection, which subtracts 0.18 rather than the multiplicative control of the completion path; the species-aware seed-return chain (with waterhemp as a blocking species) has no caller.
- **Evidence:** `weed-seedbank#WS-01`, `waterhemp#W-06`.
- **Files:** `agronomy.ts` (1453-1461), `soil.ts#advanceWeedSeedbank` (1249-1266), `#projectWeedSeedbank` (1273-1322), `application-constraints.ts` (1741-1789).
- **Change:** Derive `controlled` from completed weed orders in the 21-day window (reuse `weededRecently`), or make the projection call the live kernels; pass a species id or call the species entry at control events.
- **Acceptance:** one completed pass produces agreeing live and projected reductions; a waterhemp escape raises the seedbank more than a cosmetic species; no pass means projection equals live growth.

### WP-E20 Weed pressure, escape saturation and seedbank disclosure (P2)
- **Problem:** `pestPressureComponents` never reads `weedSeedbank`, so infested and clean fields share waterhemp pressure; escape growth saturates from a boolean; three surfaces disclose the seedbank differently.
- **Evidence:** `waterhemp#W-07`, `weed-seedbank#WS-03`, `#WS-02`.
- **Files:** `agronomy.ts` (863-971, 1032, 1625-1634), `observe-alerts.ts` (2272), `tools/registry/observability.ts` (974), `observe-views.ts` (2940-2962), `tools/registry/field-work.ts` (874-1007).
- **Change:** Pass the seedbank into weed pressure (bounded), scale escape growth by observed pressure or document saturation, and apply one disclosure policy across status/observation/scout.
- **Acceptance:** doubling the seedbank raises waterhemp pressure; zero seedbank keeps the baseline; the same field reports the same stage and raw-or-band policy everywhere.

### WP-E21 Dead pest-model surfaces: publish advisory or delete (P2)
- **Problem:** `pestDegreeDayPressure` is observation-only, `pestDailyGrowth` has no caller, and `projectResistanceTrajectory` is imported only by its unit test while `fieldMoaResistance` calls the factor directly; resistance stamps are unvalidated and efficacy saturates at 0.5 but the spray blocks at 0.9.
- **Evidence:** `weed-resistance#WR-01`, `#WR-02`, `#WR-03`, `corn-rootworm#WLD-CRW-L1`, `fusarium-head-blight#NEW-05`, `soybean-aphid#WLD-SBA-L1`.
- **Files:** `pests.ts#pestDegreeDayPressure` (905-923), `#pestDailyGrowth` (1062-1108), `#projectResistanceTrajectory` (1192-1225), `agronomy.ts#fieldMoaResistance` (620-730), `crop-operations.ts` (149-164, 1684-1693), `tools/registry/field-work-resistance.ts` (24).
- **Change:** Publish the projection as a labelled advisory block (`settlementInput:false`) or delete it; validate the resistance stamp (0..1, safe-integer streak, mode union, year/day); document or derive the efficacy/block bands.
- **Acceptance:** the advisory trajectory is non-decreasing from the settled factor with no ledger consumer; removing dead exports leaves the live path bit-identical; factor 1.0/day 365 passes and 1.2/NaN throws; at 0.7 scouting reports "efficacy capped, 0.2 to block".

### WP-E22 Herbicide carryover plant-back gate (P2)
- **Problem:** With seeded carryover and no completed spray order, `elapsed` is always 0, so the gate stays closed until decay rounds `requiredDays` to 0 (~70 days), the rejection keeps saying the interval has not elapsed, scouting does not show the residue, and one residue is penalised twice (planting fitness 15%, harvest yield 10%).
- **Evidence:** `herbicide-carryover#HC-01`, `#HC-02`, `#HC-03`.
- **Files:** `tools/registry/field-work.ts` (323-354, 940-1010), `crop-completion.ts` (830), `yield.ts` (377).
- **Change:** Fall back to the carryover stamp/plant-back days (or return `elapsedDays:null` with decay-based days-to-clear); add residue/stage band to scouting; document or consolidate the two penalty legs.
- **Acceptance:** seeded carryover with no spray order reports decay-based days and advancing days reduces them; scout and status agree; the combined factor at carryover 1.0 is pinned (0.87875).

### WP-E23 Zoned harvest must settle sclerotinia (P0)
- **Problem:** `settleZonedHarvest` has disease branches only for winter wheat/barley and potato; the dry-bean/sunflower sclerotinia block lives only in the whole-field path, which is skipped for zoned harvest - and zones are the default on every field.
- **Evidence:** `dry-bean-sclerotinia#DS-1`.
- **Files:** `crop-zone-commit.ts#settleZonedHarvest` (306, 471-533), `crop-completion-harvest.ts` (1029-1074), `scheduler/index.ts` (2599-2631), `run-config.ts#SPATIAL_DEFAULTS` (89-93).
- **Change:** Extract the sclerotinia block into a shared helper called from both settlement paths, or delegate zone commit to the whole-field disease terms.
- **Acceptance:** zoned dry-bean harvest at pressure 0.8 settles US No. 2/sample with a value factor below 0.92; a zoned clean stand and all whole-field results stay bit-identical.
- **Coordination:** the zoned-path bypass pattern also appears in plans 01 (WP-M19), 02 (WP-L18) and 04 - one shared "zoned parity" fix may cover all; check for an in-progress claim first.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Wildlife | WP-E01..E05 | One module (`wildlife.ts`); P0s first |
| B - Beneficials | WP-E06..E08, WP-E18 | One module (`beneficials.ts`) |
| C - Disease settlement | WP-E09..E14, WP-E17 | `pests.ts`/`crop-quality.ts`; heaviest shared context |
| D - Scouting, thresholds, weeds | WP-E15, WP-E19..E22 | Observation + seedbank |
| E - Zoned harvest parity | WP-E23 | Small but P0; can ride with session D |

## 6. Coordination and deferral notes

- Check `LEDGER.json` and `CORE_BACKLOG.json` status before touching `pests.ts`, `agronomy.ts`, `crop-quality.ts`, `wildlife.ts`, `beneficials.ts`. If another session is editing the area, defer that WP to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/02`/`04` cover the backlog framing of pest/wildlife items; link them.
- Owner decisions: whether `MAX_WILDLIFE_DAMAGE_SHARE` should be lowered to species bands; whether controls can ever pay for goose/rabbit/vole; whether sunflower bird loss should follow crow pressure; implement-vs-disclose provisional diseases; persist-vs-document the pressure accumulator; beneficial disease targets.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of its representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the session progress note.
