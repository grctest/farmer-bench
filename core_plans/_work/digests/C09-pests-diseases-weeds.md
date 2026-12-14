# Digest C09 - pests-diseases-weeds
Scope: 12 audits (entity-readiness: 9 pest-profile audits, 3 weed-system audits). Severity totals: C0 H1 M28 L42 I0.
Audits digested: corn-rootworm, dry-bean-sclerotinia, fusarium-head-blight, gray-leaf-spot, potato-late-blight, potato-provisional-diseases, soybean-aphid, waterhemp, white-mould, herbicide-carryover, weed-resistance, weed-seedbank

Every finding in this chunk is source-verified; no audit re-probed runtime (seed 42, realism_v1, standard diversified farm, 365 days). Claims below marked verified were re-read in current source during this digest.

## Clusters
### K1. Zoned harvest bypasses the dry-bean/sunflower sclerotinia settlement (1 High; 1 finding in 1 audit)
- Root cause: `settleZonedHarvest` has disease branches only for winter wheat/barley and potato; the dry-bean/sunflower sclerotinia block lives only in the whole-field `applyHarvestCompletion`, which is skipped for zoned D/E harvest orders. Zones are enabled on every field by default, so the advertised live disease settlement is dead on the default path. Verified: zone-commit disease branches and the scheduler's zoned fan-out.
- Modules/files: `crop-zone-commit`, `crop-completion-harvest`, `scheduler`, `run-config`; `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (306, wheat/barley 471-533), `src/farmbench/engine/crop-completion-harvest.ts` (1029-1074), `src/farmbench/engine/scheduler/index.ts` (2599-2631), `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS` (89-93).
- Representative findings: `entity-readiness/pests/dry-bean-sclerotinia#DS-1` - Default zoned harvest bypasses the sclerotinia settlement.
- Fix sketch: extract the sclerotinia block into a shared helper called from both settlement paths, or delegate zone commit to the whole-field disease terms.
- Acceptance: zoned dry-bean harvest at pressure 0.8 settles US No. 2/sample and a value factor below 0.92; zoned clean stand and all whole-field results stay bit-identical.
- Priority: P0 - the only High in the chunk and it silently removes a disease loss on the default harvest mode.

### K2. Harvest pest settlement resolves one profile and one scalar for every guild (5 Medium, 1 Low; 6 findings across 6 audits)
- Root cause: `settlementProfile` is resolved with `{weeds:0, insects:0, disease: diseasePressure}` and a persisted id returns immediately, so an insect profile (rootworm, aphid) or weed profile (waterhemp) is priced with `pestSettledValueFactor`/`pestSettlementEconomics` against disease pressure - double-counting disease and settling nothing when disease is 0. The same block's other faces: a persisted non-disease id makes `candidate.kind !== 'disease'`, so disease severity falls back to the 0.25 default instead of the host's 0.18/0.22 (`white-mould#WLD-WM-M3`), and `pestEconomics` is still published for disease while `pestValueFactor` is 1 (`potato-late-blight#PB-3`). Source-verified; runtime not re-probed.
- Modules/files: `crop-completion-harvest`, `pests`; `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (1013-1028, 1232-1250, 1277-1286), `src/farmbench/engine/pests.ts#profileForCropState` (535-559), `#pestSettledValueFactor` (612), `#pestSettlementEconomics` (719).
- Representative findings: `entity-readiness/pests/corn-rootworm#WLD-CRW-M1` - Insect harvest settlement is priced by disease pressure; `entity-readiness/pests/soybean-aphid#WLD-SBA-M1` - Aphid harvest settlement is priced by disease pressure; `entity-readiness/pests/waterhemp#W-01` - Species loss share is only a quality floor; harvest weed settlement is skipped or misapplied; `entity-readiness/pests/gray-leaf-spot#WLD-GLS-M1` - Harvest disease loss can be priced with the wrong profile.
- Fix sketch: persist per-guild (or per-profile) pressure beside `settledPestProfileId` and resolve the settlement profile from the pressure's guild, ignoring a persisted id of another guild for that term; apply disease max-loss from the host's published profile; mark disease `pestEconomics` as not applied or omit it.
- Acceptance: persisted rootworm at insect 0.4/disease 0 settles rootworm once from 0.4; disease 0.4 with a persisted insect id settles the disease profile once at its published band; zero disease pressure settles no disease factor.
- Priority: P1 - mis-attributed and double-counted loss at harvest for six of twelve audits.

### K3. Persisted infection pressure and profile stamps are last-value, never decayed, and erased at maturity (3 Medium, 1 Low; 4 findings across 4 audits)
- Root cause: `withStandTelemetry` writes `infectionPressure` only when it is > 0 and overwrites the prior value, so there is no decay, no seasonal maximum and no integral: a dry tail keeps the last peak, a milder wet day replaces a severe peak, and at `mature` the stage gate writes 0 so harvest books nothing after a heavily infected season. Separately, the nightly potato quality write replaces `cropQuality` wholesale and drops a previously stamped `settledPestProfileId`. Verified: conditional telemetry write and the full-record assignment.
- Modules/files: `agronomy`, `crop-zones`, `crop-completion-harvest`, `observe-alerts`; `src/farmbench/engine/agronomy.ts` (1539-1542, 1934-1936, 2020-2034), `src/farmbench/engine/crop-zones.ts` (1817-1828, 1926-1966), `src/farmbench/engine/crop-completion-harvest.ts` (1004-1052).
- Representative findings: `entity-readiness/pests/white-mould#WLD-WM-M2` - Persisted infection pressure is last-value (zeroed at maturity); `entity-readiness/pests/fusarium-head-blight#NEW-03` - Persisted infection pressure is a last-tick snapshot, not the flowering-window maximum; `entity-readiness/pests/dry-bean-sclerotinia#DS-2` - Persisted infection pressure and leaf wetness never decay; `entity-readiness/pests/potato-late-blight#NEW-01` - Nightly blight write replaces the persisted pest profile.
- Fix sketch: persist a decayed cumulative severity or rolling maximum during susceptible stages and write telemetry every tick (including zero); merge `cropQuality` instead of replacing it in the potato Night write.
- Acceptance: infect at flowering then 20 dry days lowers harvest pressure below the peak and clears the head-rot alert; two wet days at 0.8 then 0.3 settle at 0.8; a mature Night tick keeps the stamped profile.
- Priority: P1 - the harvest loss is not monotone in outbreak severity and a late spray is credited against stale truth.

### K4. DON stamping is barley-only and ignores head-spray protection (2 Medium; 2 findings in 1 audit)
- Root cause: `donRiskPct`/`fusariumRejected` are set only in the `crop.id === 'barley'` branch, though the zoned path already stamps DON for both wheat and barley; and the stamp is `round(diseasePressure*100)` regardless of `sprayedAtHead`, so at pressure >= 0.5 barley is refused at every outlet even after a compliant head fungicide. Verified: barley-only branch and the zoned-path contrast.
- Modules/files: `crop-completion-harvest`, `crop-zone-commit`, `crop-quality`, `drying`; `src/farmbench/engine/crop-completion-harvest.ts` (973-979, 1326), `src/farmbench/engine/crop-zone-commit.ts` (525-533), `src/farmbench/engine/crop-quality.ts#MALTING_DON_REJECT_RISK_PCT` (1868), refusal (2316-2324), `src/farmbench/engine/drying.ts#mycotoxinRiskContextForLot` (1274-1294).
- Representative findings: `entity-readiness/pests/fusarium-head-blight#FB-1` - Whole-field winter-wheat harvest never stamps DON; `entity-readiness/pests/fusarium-head-blight#NEW-01` - DON risk ignores head-spray protection.
- Fix sketch: stamp `donRiskPct` for both hosts in the wheat/barley branch, keep rejection/malting logic barley-only, and apply the profile's `treatmentEfficacy * protectedShare` to the pressure used for the stamp when `sprayedAtHead`.
- Acceptance: zone-less winter wheat at pressure 0.6 stamps `donRiskPct = 60`; sprayed barley at 0.6 stamps below 50 and stays eligible; dry heads stamp nothing.
- Priority: P1 - the mycotoxin authority advertised as a floor is bypassed for wheat and cannot see a paid treatment.

### K5. Treatment costs are advisory only, and weed passes are charged at whatever profile settled (5 Medium, 5 Low; 10 findings across 9 audits)
- Root cause: `pestTreatmentChargeCents(profile, acres)` is applied only from `weedCompletionCharges` for completed `operation === 'weed'` orders, using the field's `settledPestProfileId`, while a spray debits catalog product value plus machinery. So a profile's published per-acre figure drives threshold advice but not the ledger, a weeder pass on a disease-settled field is billed the disease price, and a herbicide pass can miss the weed ladder. Two charge-identity schemes also coexist (dead `weedChargeMemo`/`ledgerRecordsWeedCharge` vs live `weedChargeOrderTag`/`ledgerRecordsWeedOrder`). Verified: the `operation !== 'weed'` guard and profile selection.
- Modules/files: `pests`, `agronomy`, `crop-operations`, `application-constraints`, `catalog`; `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (773-815), `src/farmbench/engine/pests.ts#pestTreatmentChargeCents` (304-312), `#weedSpeciesTreatmentChargeCents` (295-302), `src/farmbench/engine/crop-operations.ts` (932-971), `src/farmbench/engine/application-constraints.ts#weedPassChargeCents` (1716), crop_protection.json (36-53).
- Representative findings: `entity-readiness/pests/waterhemp#W-02` - Weed pass can be billed at a non-weed profile's price; `entity-readiness/pests/dry-bean-sclerotinia#DS-3` - Published 3,200c/acre control cost is never charged from state; `entity-readiness/pests/fusarium-head-blight#NEW-02` - The 2,400c/acre control cost is not what a treatment charges; `entity-readiness/pests/potato-late-blight#PB-6` - Treatment cost 4,200c/acre is not what a spray charges. Also corn-rootworm#WLD-CRW-L3, gray-leaf-spot#WLD-GLS-L4, soybean-aphid#WLD-SBA-L3, white-mould#WLD-WM-L3, potato-provisional-diseases#PP-2, waterhemp#W-04.
- Fix sketch: one resolver prices a treatment by the order's guild; charge the profile cost once per matching spray completion (deduped by order id) or label every readout advisory; restrict the weed charge to weed-kind profiles; delete or migrate the duplicate charge-identity helpers.
- Acceptance: a fungicide pass debits the same per-acre cost the threshold used, exactly once on replay; a weeder pass on a waterhemp-settled field debits the weeder price; a non-sclerotinia spray is never billed the sclerotinia price.
- Priority: P1 - the number the agent budgets and the number it pays disagree across nine audits.

### K6. Crop-bound spray windows exist for only three crops (2 Medium, 3 Low; 5 findings across 5 audits)
- Root cause: `CROP_SPRAY_WINDOWS` is keyed `dry_bean | barley | potato`, so `cropSprayWindowAlert` can never fire for corn, soybean, winter wheat or sunflower; sunflower settles with the dry-bean sclerotinia window silently, and the potato window runs to flowering+14 while the potato-specific label cuts off at flowering. Verified: the three-key object.
- Modules/files: `pests`, `observe-alerts`, `application-constraints`, `crop-completion-harvest`; `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (1250-1282), `#cropSprayWindowAlert` (1294), `src/farmbench/engine/observe-alerts.ts` (1310-1328), `src/farmbench/engine/application-constraints.ts` (754-768).
- Representative findings: `entity-readiness/pests/fusarium-head-blight#FB-2` - No crop-bound fungicide window for winter wheat; `entity-readiness/pests/white-mould#WLD-WM-M1` - No soybean fungicide window for white mould; `entity-readiness/pests/gray-leaf-spot#WLD-GLS-L3` - No corn fungicide window despite a three-stage disease; `entity-readiness/pests/potato-late-blight#PB-8` - Advised spray window outlives the potato label stage window. Also dry-bean-sclerotinia#DS-4 (sunflower).
- Fix sketch: widen `CropSprayWindowRule.cropId` and add corn/soybean/winter-wheat/sunflower rules with stage-relative windows and the profile action pressure; align the potato window end with the label stage cut-off or name the alternative product.
- Acceptance: each host at its susceptible stage above action pressure raises an alert with a deadline and `spray_field`; outside the window or below pressure nothing fires; no alert recommends an unsprayable product/stage pair.
- Priority: P1 - a time-boxed decision the agent needs is invisible for four hosts.

### K7. Potato blight settlement reads a parallel pressure model, and leaf wetness has no single authority (2 Medium, 1 Low; 3 findings across 2 audits)
- Root cause: `potatoBlightPressure` uses its own 10-30 C mean envelope and `precipMm/4`, ignoring the profile's 7.2/29 C band, degree days and leaf-wetness threshold; the harvest overlay, protectant window and cure read that model, so tuning `PEST_PROFILES.potato_late_blight` does not move settlement, and a humid rainless day reads near zero there while the profile path reports infection. In the other direction, sclerotinia's `wetnessShare` is 1 when leaf wetness was never persisted, so unknown wetness is treated as full wetness. Verified: the `precipMm/4` moisture term.
- Modules/files: `crop-quality`, `agronomy`, `pests`, `crop-zones`, `crop-completion-harvest`; `src/farmbench/engine/crop-quality.ts#potatoBlightPressure` (63-102), `#potatoBlightQuality` (106-109), `#potatoBlightTimingAdjustment` (2042), `src/farmbench/engine/pests.ts#sclerotiniaDiseasePressure` (569, wetness 581-588), profile path via `src/farmbench/engine/crop-zones.ts` (1931-1947).
- Representative findings: `entity-readiness/pests/potato-late-blight#PB-1` - Two parallel blight pressure models; settlement ignores the profile; `entity-readiness/pests/potato-late-blight#PB-7` - Cure-model blight pressure ignores leaf wetness and dew; `entity-readiness/pests/dry-bean-sclerotinia#DS-5` - Missing leaf wetness is treated as full wetness.
- Fix sketch: derive the blight pressure from `pestDegreeDaysForDay`/`leafWetnessHours`/`diseaseInfectionPressure` with the profile (or prefer the profile-based stand pressure at harvest) and consume `maxYieldLossPct`; return a conservative wetness share when wetness is unknown.
- Acceptance: higher profile degree days at fixed weather settles a monotonically lower potato grade/value; a dew-heavy dry day raises blight pressure above the rotation floor; unknown sclerotinia wetness yields a share below 1.
- Priority: P1 - the published disease model is not the one that settles, and the two authorities disagree on the same weather.

### K8. Published max-loss bands do not bound the applied settlement band (1 Medium, 1 Low; 2 findings across 2 audits)
- Root cause: `fusariumTimingAdjustment` hardcodes its pressure coefficients and never reads the profile's 0.3 `maxYieldLossPct` (value factor 0.6 at pressure 1, i.e. 40% loss), and `potatoBlightQuality` applies `1 - 0.6*pressure` with a 0.4 floor against a published 0.5 maximum. Changing the catalog value changes advice, not outcome.
- Modules/files: `crop-quality`, `pests`; `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment` (2010), `#potatoBlightQuality` (106-109), `src/farmbench/engine/pests.ts` (434, 415).
- Representative findings: `entity-readiness/pests/fusarium-head-blight#FB-3` - Published 0.3 max loss does not bound the head-timing settlement; `entity-readiness/pests/potato-late-blight#PB-9` - Daily blight quality multiplier exceeds the published max loss.
- Fix sketch: pass the profile or its `maxYieldLossPct` into both adjustment functions and derive the untreated factor as `1 - pressure*maxYieldLossPct`.
- Acceptance: raising `maxYieldLossPct` lowers the harvest factor monotonically at fixed pressure; zero pressure stays 1.
- Priority: P2 - bounded mis-pricing, no exploit.

### K9. Scouting stores one max scalar and alerts feed it to every guild, ignoring focus (1 Medium, 4 Low; 5 findings across 5 audits)
- Root cause: `scout_field` stores `pressure = max(weeds, insects, disease)` with a weed/pest focus, but `pestObservationAlerts` re-derives a profile from that scalar as all three guild components and ignores the entry's `focus`, so a weed or moisture walk can raise a rootworm alert and a disease spike can name an insect profile; equal components resolve by insertion order. Verified: the entry shape and the alert's three-guild call.
- Modules/files: `field-work`, `pests`; `src/farmbench/tools/registry/field-work.ts` (915-940), `src/farmbench/engine/pests.ts#pestObservationAlerts` (655-688).
- Representative findings: `entity-readiness/pests/waterhemp#W-03` - Scout focus is lost, so a weed read can raise an insect alert; `entity-readiness/pests/corn-rootworm#WLD-CRW-L2` - Threshold alert collapses all guilds and scouting focuses to one scalar; `entity-readiness/pests/gray-leaf-spot#WLD-GLS-L1` - Threshold alert collapses all guilds to one scalar; `entity-readiness/pests/white-mould#WLD-WM-L2` - Threshold alert collapses all guilds to one scalar. Also soybean-aphid#WLD-SBA-L2.
- Fix sketch: store the resolved `profileId`/guild and per-guild pressure on the scouting entry and alert only on that guild.
- Acceptance: a weed-only corn scout yields a waterhemp alert or none, never rootworm; a genuine insect scout still raises the rootworm alert; high disease alone raises no rootworm alert.
- Priority: P1 - the alert pairs a pressure with the wrong enabling decision, and the Medium case is the waterhemp one.

### K10. Live threshold alerts price a constant 100,000c/acre crop value (1 Medium, 2 Low; 3 findings across 3 audits)
- Root cause: the observation call site invokes `pestObservationAlerts(state)` with no catalog, so `pestCropValueCentsPerAcre` is always bypassed to the fallback constant; for potato (660,000c/acre) the threshold is 0.12 instead of 0.018, a 6.6x delay before a clearly paying treatment is named. Verified: the no-catalog call and the fallback.
- Modules/files: `observe-views`, `pests`; `src/farmbench/engine/observe-views.ts` (4975; audits cite 4426), `src/farmbench/engine/pests.ts#PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE` (593), `#pestObservationAlerts` (634-688).
- Representative findings: `entity-readiness/pests/potato-late-blight#PB-4` - Live threshold alert prices a constant crop value; `entity-readiness/pests/white-mould#WLD-WM-L1` - Threshold alert always uses the provisional 100,000 crop value; `entity-readiness/pests/fusarium-head-blight#FB-5` - Pest threshold alert uses a constant crop value.
- Fix sketch: thread the catalog through `ObservationOptions`/`buildObservationContext` and pass it at the call site; keep the fallback explicit and labelled when absent.
- Acceptance: a potato alert computes its threshold from 660,000c/acre; without a catalog the fallback is labelled.
- Priority: P1 - the economic threshold that drives an action alert is off by 6.6x on the most valuable host.

### K11. Provisional potato disease profiles are advisory-only with drifting provenance (1 Medium, 3 Low; 4 findings across 2 audits)
- Root cause: `profileForCropState` excludes provisional profiles unless `includeProvisional`, so PVY/blackleg write no `infectionPressure`, quality, lot stamp or grade; their only surfaces are the advisory scout card and forecast alert. The scout card omits the `provisional` provenance that the alert shows, scouting is allowed to name a profile that never settles, and the "shadowed by late blight" claim holds only from vegetative onward because first-match is insertion order. Verified: provisional stage/profiles and their stated grade scope.
- Modules/files: `pests`, `crop-zones`, `agronomy`, `crop-completion-harvest`, `field-work-advisory`; `src/farmbench/engine/pests.ts#profileForCropState` (544-546), declared scope (437-441), `src/farmbench/tools/registry/field-work-advisory.ts` (109-112, 257-287), `src/farmbench/engine/crop-completion-harvest.ts` (936-1074).
- Representative findings: `entity-readiness/pests/potato-provisional-diseases#PP-1` - No persisted pressure or loss channel for either provisional disease; `entity-readiness/pests/potato-provisional-diseases#PP-3` - Provisional provenance missing from the scout card; `entity-readiness/pests/potato-late-blight#PB-5` - Scouting can name a provisional profile that never settles; `entity-readiness/pests/potato-provisional-diseases#PP-4` - The "shadowed by late blight" premise only holds in late blight's window.
- Fix sketch: either add a bounded persisted pressure channel keyed by profile id plus provisional-gated harvest grade terms, or publish `implemented: false` and `provisional: true` in every readout and state the threshold-alert exclusion; document the per-stage first-match order.
- Acceptance: a high-PVY stand persists a bounded channel and settles a lower grade (if implemented); with the advisory-only choice, the scout card shows `provisional: true` and late blight keeps its threshold alert; an emergence scout names PVY and a flowering scout names late blight deterministically.
- Priority: P2 - an owner decision (implement vs disclose), no wrong money today.

### K12. No beneficial release can target most disease guilds (1 Medium, 4 Low; 5 findings across 5 audits)
- Root cause: `BENEFICIAL_PROFILES` targets only `soybean_aphid`, `corn_rootworm` and `gray_leaf_spot`, so releases for sclerotinia, head blight, white mould and PVY/blackleg are refused as `INCOMPATIBLE_BENEFICIAL` before any ledger write; the agent's only in-season disease lever is chemistry. Note: gray-leaf-spot#WLD-GLS-L2 ("no beneficial targets gray leaf spot") is stale - `BENEFICIAL_PROFILES.predatory_mite` targets `gray_leaf_spot` in current source.
- Modules/files: `beneficials`, `agronomy`, `catalog`; `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (24-57), `#releaseBeneficials` (149-151), `#beneficialTargetsCrop` (315-326), `src/farmbench/engine/agronomy.ts` (1687-1692).
- Representative findings: `entity-readiness/pests/fusarium-head-blight#NEW-04` - No beneficial release can target the head-blight guild; `entity-readiness/pests/dry-bean-sclerotinia#DS-6` - No beneficial can target the sclerotinia guild; `entity-readiness/pests/white-mould#WLD-WM-L4` - No beneficial targets white mould; `entity-readiness/pests/potato-provisional-diseases#PP-5` - No beneficial or wildlife interaction names these pests.
- Fix sketch: add provisional beneficial profiles for the named disease guilds with register rows, or make the refusal data list the supported guilds so the agent stops retrying; no change is required if the inert path is deliberate, but it must be documented.
- Acceptance: a targeting release is accepted and lowers suppression; an unrelated release is still refused with no ledger move.
- Priority: P2 - dead agency, no wrong settlement.

### K13. Weed seedbank control and species machinery is dead; projection assumes a different control law (2 Medium; 2 findings across 2 audits)
- Root cause: the nightly caller hardcodes `controlled: false`, so the `advanceWeedSeedbank` control branch is exercised only by the advisory projection, which subtracts 0.18 per control event - not the multiplicative control of the work-order completion path. Separately, the species-aware seed-return chain (`weedSeedBaseReturn`, `weedSeedReturnShare`, `weedSeedBankEntryAfterControl`, with waterhemp declared a blocking species) has no caller; the live seedbank treats every species identically. Verified: `controlled: false` in the Night tick and the generic `advanceWeedSeedbank` body.
- Modules/files: `agronomy`, `soil`, `application-constraints`; `src/farmbench/engine/agronomy.ts` (1453-1461), `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1249-1266), `#projectWeedSeedbank` (1273-1322), `src/farmbench/engine/application-constraints.ts` (1741-1789).
- Representative findings: `entity-readiness/weeds/weed-seedbank#WS-01` - Control branch without a production caller; `entity-readiness/pests/waterhemp#W-06` - Species seed-return machinery is dead.
- Fix sketch: derive `controlled` from completed weed orders in the 21-day window (reuse `weededRecently`), or make the projection call the live kernels and drop the unused parameter; pass a species id into `advanceWeedSeedbank` (or call `weedSeedBankEntryAfterControl` at escape/control events) so blocking species bank faster.
- Acceptance: one completed pass produces agreeing live and projected reductions; a waterhemp escape raises the seedbank more than a cosmetic species; no pass means `controlled` false and projection equals live growth.
- Priority: P1 - the published control law and the implemented one differ, and declared species behaviour does not exist.

### K14. Weed pressure is independent of the seedbank, and escape growth saturates from a boolean (1 Medium, 1 Low; 2 findings across 2 audits)
- Root cause: `pestPressureComponents` never reads `weedSeedbank`; density enters only as a flat `0.2 * seedbank` quality penalty, so a heavily infested field and a clean field have identical waterhemp pressure and scouting cannot reveal a worse infestation through the profile model. Escape growth is 0.06/day from the 0.15 default, reaching 1.0 in ~15 days, while the alert starts only at the medium stage, leaving a narrow early control window.
- Modules/files: `agronomy`, `soil`, `observe-alerts`; `src/farmbench/engine/agronomy.ts` (863-971, 1032, 1625-1634), `src/farmbench/engine/observe-alerts.ts` (2272).
- Representative findings: `entity-readiness/pests/waterhemp#W-07` - Waterhemp pressure is independent of the weed seedbank; `entity-readiness/weeds/weed-seedbank#WS-03` - Fast saturation from boolean escape growth.
- Fix sketch: pass the seedbank into `pestPressureComponents` for weed profiles and scale pressure by it (bounded, documented); optionally scale escape growth by observed pressure or document saturation in the weed-risk advisory.
- Acceptance: doubling the seedbank raises the waterhemp pressure read, zero seedbank keeps the baseline; a weeded field stays near its opening seedbank and an unweeded field clamps at 1.0.
- Priority: P2 - realism gap; the flat penalty still applies.

### K15. Published pest-model helpers have no production caller (1 Medium, 3 Low; 4 findings across 4 audits)
- Root cause: `pestDegreeDayPressure` is consumed only by observation/advice, `pestDailyGrowth` has no caller outside tests, and `projectResistanceTrajectory` is imported only by its unit test while `fieldMoaResistance` calls `resistanceFactorAfterSpray` directly - so the multi-season resistance calculator an agent could trust never reaches settlement. `pestLossBand`, by contrast, is now live through `pestSettlementEconomics` (audits updated this). Verified: the call-site census.
- Modules/files: `pests`, `agronomy`, `observe-views`, `observe-alerts`, `field-work-advisory`; `src/farmbench/engine/pests.ts#pestDegreeDayPressure` (905-923), `#pestDailyGrowth` (1062-1108), `#projectResistanceTrajectory` (1192-1225), `src/farmbench/engine/agronomy.ts#fieldMoaResistance` (620-730).
- Representative findings: `entity-readiness/weeds/weed-resistance#WR-01` - Multi-season resistance projection has no caller; `entity-readiness/pests/corn-rootworm#WLD-CRW-L1` - Degree-day helpers are advisory-only; `entity-readiness/pests/fusarium-head-blight#NEW-05` - `pestDailyGrowth` is a dead export; `entity-readiness/pests/soybean-aphid#WLD-SBA-L1` - Degree-day helpers are advisory-only.
- Fix sketch: publish the projection as an advisory scout/status block marked `settlementInput: false`, or delete it and correct the implementation note; label or delete `pestDailyGrowth`; add a caller-census test that every exported pest helper has a caller or an advisory label.
- Acceptance: two same-mode passes show a non-decreasing advisory trajectory starting at the settled factor, with no settlement/ledger/invariant consumer; removing the dead exports leaves the live path bit-identical.
- Priority: P2 - misleading surface, no wrong settlement.

### K16. Resistance stamp is unvalidated and the efficacy/block bands leave a silent gap (2 Low; 2 findings in 1 audit)
- Root cause: `WeedResistanceStamp.factor` feeds cross-field uplift and resistance reads but no invariant checks its bounds, streak type, mode union or year/day; and efficacy saturates at resistance 0.5 while the spray is blocked only at 0.9, so the intervening band has no cost and then a hard stop.
- Modules/files: `crop-operations`, `agronomy`, `field-work-resistance`; `src/farmbench/engine/crop-operations.ts` (149-164, 1684-1693), `src/farmbench/engine/agronomy.ts` (1669-1671), `src/farmbench/tools/registry/field-work-resistance.ts` (24).
- Representative findings: `entity-readiness/weeds/weed-resistance#WR-02` - Persisted resistance stamp is unvalidated; `entity-readiness/weeds/weed-resistance#WR-03` - Silent 0.5..0.9 resistance band.
- Fix sketch: validate factor 0..1, a non-negative safe-integer streak, a union mode and a valid year/day; document the cap beside the gate, publish headroom, or derive the block threshold from the efficacy floor.
- Acceptance: factor 1.0/day 365 passes and 1.2 or NaN throws; at 0.7 scouting reports "efficacy capped, 0.2 to block"; an absent stamp stays a no-op.
- Priority: P2 - invariant and decision-clarity gap.

### K17. The live pest pressure "accumulator" is one day deep (4 Low; 4 findings across 4 audits)
- Root cause: `pestPressureComponents` restarts every call from `{weeds:0.1, insects:0.08, disease:0.05}` and computes a closed form of day/days-planted/weather, so `advancePestPressure` implies persistence that does not exist; the persisted infection pressure is a separate value. A zone scoped read does pass a `pressureOverride`, so this may be deliberate for spatial scoping. Verified: the constant base object.
- Modules/files: `agronomy`, `pests`; `src/farmbench/engine/agronomy.ts` (912-944), `src/farmbench/engine/pests.ts#advancePestPressure` (87-116).
- Representative findings: `entity-readiness/pests/corn-rootworm#WLD-CRW-L4` - The live pressure "accumulator" is one day deep; `entity-readiness/pests/gray-leaf-spot#WLD-GLS-L5` - The live pressure "accumulator" is one day deep; `entity-readiness/pests/soybean-aphid#WLD-SBA-L4` - The live pressure "accumulator" is one day deep; `entity-readiness/pests/white-mould#WLD-WM-L5` - The live pressure "accumulator" is one day deep.
- Fix sketch: persist the accumulator on the stand, or document the closed-form model as intentional and remove the persistence-sounding naming.
- Acceptance: multi-day pressure is monotone until a spray and drops after one; a fixed day/seed still reproduces the same value.
- Priority: P2 - owner decision (model intent), determinism preserved.

### K18. Seedbank disclosure differs across three surfaces (1 Low; 1 finding in 1 audit)
- Root cause: `get_field_status` publishes the raw seedbank, the observation tail publishes a band explicitly described as never the raw value, and `scout_field` publishes neither.
- Modules/files: `observability`, `observe-views`, `field-work`; `src/farmbench/tools/registry/observability.ts` (974), `src/farmbench/engine/observe-views.ts` (2940-2962), `src/farmbench/tools/registry/field-work.ts` (874-1007).
- Representative findings: `entity-readiness/weeds/weed-seedbank#WS-02` - Inconsistent seedbank disclosure.
- Fix sketch: one documented policy across the three surfaces, at minimum naming `get_field_status` as the raw reader in the scouting output.
- Acceptance: the same field reports the same stage and the same raw-or-band policy everywhere; an undefined seedbank stays null/absent.
- Priority: P2 - readout consistency.

### K19. Herbicide carryover plant-back gate keys off spray orders and is invisible to scouting (3 Low; 3 findings in 1 audit)
- Root cause: with seeded carryover and no completed spray order, `elapsed` is always 0, so the planting gate stays closed until decay rounds `requiredDays` to 0 (~70 days at 0.25 residue and 3% OM) and the rejection keeps saying the interval has not elapsed; `scout_field` does not show the residue the gate reads; and one residue is penalised twice (planting fitness 15%, harvest yield 10%) though described as one soil-memory effect.
- Modules/files: `field-work`, `observability`, `crop-completion`, `yield`; `src/farmbench/tools/registry/field-work.ts` (323-354, 940-1010), `src/farmbench/engine/crop-completion.ts` (830), `src/farmbench/engine/yield.ts` (377).
- Representative findings: `entity-readiness/weeds/herbicide-carryover#HC-01` - Plant-back elapsed defaults to zero; `entity-readiness/weeds/herbicide-carryover#HC-02` - `scout_field` omits carryover; `entity-readiness/weeds/herbicide-carryover#HC-03` - One residue, two multiplicative penalties.
- Fix sketch: fall back to the carryover stamp/plant-back days when no spray order exists (or return `elapsedDays: null` with the decay-based days to clear); add residue or stage band plus plant-back days to scouting; document or consolidate the two penalty legs.
- Acceptance: seeded carryover with no spray order reports decay-based days and advancing days reduces them; scout and status agree; the combined factor at carryover 1.0 is pinned (0.87875).
- Priority: P2 - bounded, no exploit.

### K20. Potato outlet grade matrix is advisory at settlement (1 Low; 1 finding in 1 audit)
- Root cause: `POTATO_GRADE_OUTLET_ROWS` says a processor refuses `sample` potatoes, but the specialty settlement only reports `potatoGradeAdvisory`; `effectiveGradeForLot` still applies the generic gate, so no money is minted but the advertised outlet rule is not enforced.
- Modules/files: `crop-quality`, `markets-specialty`; `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` (2406-2419), `src/farmbench/tools/registry/markets-specialty.ts` (1603-1627).
- Representative findings: `entity-readiness/pests/potato-late-blight#PB-10` - Potato outlet grade matrix is advisory at settlement.
- Fix sketch: apply the row as a price/refusal gate in specialty settlement, or document it as advisory in `lat.md`.
- Acceptance: a `sample` potato lot is refused at a processor; US No. 1 pays the same as today.
- Priority: P2 - a published rule with no consequence.

### K21. Pest profile metadata and guards drift from the schema (2 Low; 2 findings across 2 audits)
- Root cause: potato's `susceptibleStages` includes `grain_fill`, an alias for tuber bulking documented elsewhere but confusing stage-gating reasoning; and `diseaseInfectionPressure` throws for a weed by type - the waterhemp audit calls this a category guard, not a defect, but the prompt asked whether it produces weed pressure.
- Modules/files: `pests`, `observability`; `src/farmbench/engine/pests.ts` (435, 845-879), `src/farmbench/tools/registry/observability.ts` (1988).
- Representative findings: `entity-readiness/pests/potato-late-blight#PB-2` - `grain_fill` in potato susceptible stages; `entity-readiness/pests/waterhemp#W-05` - `diseaseInfectionPressure` does not apply to a weed.
- Fix sketch: document the tuber-bulking alias in the profile comment without renaming (the observation alias depends on it); document that weed pressure is `advancePestPressure` plus the thermal growth factor and keep the disease-only guard.
- Acceptance: a `grain_fill` potato observation still resolves to the blight profile; `waterhemp` throws the documented `TypeError` rather than a silent zero.
- Priority: P2 - documentation only.

## Cross-cutting root causes
- One scalar per field - K2, K9, K14: scouting stores `max(weeds, insects, disease)`, harvest passes only `diseasePressure` with a persisted profile id, and weed pressure ignores the seedbank; the same collapse defeats guild-specific pricing, alerts and density feedback.
- No persisted per-profile/per-guild truth - K2, K3, K9, K14: `settledPestProfileId` is stored without its pressure, `infectionPressure` is last-value, and scouting pressure is not the persisted disease pressure.
- Advisory-vs-settlement split - K5, K8, K15: published per-acre costs and max-loss bands drive advice, while the ledger and settlement use catalog product value and hardcoded coefficients.
- Rules keyed to three crops - K4, K6, K11: `CROP_SPRAY_WINDOWS` covers dry bean/barley/potato, and DON/provisional handling is uneven across wheat, soybean, corn, sunflower and potato.
- Dead machinery with live documentation - K13, K15, K16: exported helpers and projections exist and are tested but have no production caller, so docs overstate the model.

## Backlog overlap hints
- Pest settlement and pressure - likely overlaps CORE_BACKLOG modules: pests (B344, B648, B775, B228, B239, B769), crop-completion (B094, B096, B098, B371, B373).
- Thresholds, degree days and resistance constants - likely overlaps CORE_BACKLOG modules: pests (B021, B659, B663, B656, B642, B646, B775), machinery (B372, B375).
- Potato disease ordering and models - likely overlaps CORE_BACKLOG modules: pests (B658, B662, B246).
- Weed charges, seedbank and carryover - likely overlaps CORE_BACKLOG modules: crop-completion (B371), field-history (B547, B665), pests (B664, B766).
- Beneficial releases - likely overlaps CORE_BACKLOG modules: pest/beneficial rows (B095, B097, B099, B101, B642, B646).

## Context notes
- Richest audits: potato-late-blight (11 findings), fusarium-head-blight (9), white-mould (8), waterhemp (7), dry-bean-sclerotinia (6); the three weed audits are short table-style reports (3, 3, 3).
- All 12 audits state "runtime not re-probed"; all findings are source-verified. No Critical exists in the chunk; the single High is dry-bean-sclerotinia#DS-1.
- Stale or inaccurate audit claims: gray-leaf-spot#WLD-GLS-L2 says no beneficial targets gray leaf spot, but `BENEFICIAL_PROFILES.predatory_mite` targets `gray_leaf_spot`; corn-rootworm#WLD-CRW-L1 and soybean-aphid#WLD-SBA-L1 correctly record that `pestLossBand` is now settlement-live (older prompts said advisory). Line references drift: the `pestObservationAlerts(state)` call is at `observe-views.ts:4975` now while three audits cite `:4426`; dry-bean#DS-5 notes `sclerotiniaDiseasePressure` is defined at `pests.ts:569`, not the `crop-completion.ts` symbol the prompt named.
- Owner decisions needed: K11 (implement provisional diseases vs publish advisory-only), K17 (persist the pressure accumulator vs document the closed form), K12 (add disease-targeting beneficials vs list supported guilds), K21 (alias documentation).
- Audit inconsistency to reconcile before planning: waterhemp#W-02 says a weeder pass on a waterhemp-settled field is billed 1,800c (profile) rather than 800c, while dry-bean#DS-3 and fusarium#NEW-02 describe the same path from the disease side - one resolver fix covers both, but the expected per-tool prices must come from one catalog decision.
