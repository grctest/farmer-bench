# Digest C20 - certification-competitors
Scope: 10 audits (2 families: 6 certification - grass-fed, local-csa, organic, organic-transitional, pollinator-friendly, welfare-certified; 4 competitor NPCs - hansen, orchard, prairie, willow). Severity totals: C0 H16 M19 L36 I0.
Audits digested: grass-fed, local-csa, organic, organic-transitional, pollinator-friendly, welfare-certified, npc-hansen, npc-orchard, npc-prairie, npc-willow

## Clusters
### K1. Certification premium proration mixes enrolled acres with sale units (H2 M4; 6 findings across 6 audits)
- Root cause: `certificationPremiumPct` computes `premium_pct * min(1, application.acres / saleUnits)` while every production caller passes a product quantity (bu/lb/kg/units/head) as `saleUnits`. The premium therefore collapses to near zero at realistic volumes (e.g. 100 acres over 18,000 bu pays 0.056% instead of 10%), and splitting a lot into acre-sized sales restores the full rate - economically exploitable. Source-verified; runtime not re-probed.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (269-274); callers `markets-tool-sell-spot.ts` (392/398), `markets.ts` (842/850), `logistics.ts` (1849/1855), `market-channels.ts` (1176/1182), `markets-specialty.ts` (1774), `registry-livestock-sales.ts` (925); `lat.md/compliance-trade.md:113`.
- Representative findings: `entity-readiness/certification/grass-fed#GF-02` - Premium proration mixes enrolled acres with sale units; `entity-readiness/certification/organic-transitional#OT-1` - Premium proration mixes acres with sale units, collapsing the 9% (High here); `entity-readiness/certification/welfare-certified#WF-P1` - Premium prorated by acres over sale units, collapsing the 8% (High here); `entity-readiness/certification/organic#ORG-2` - Premium proration treats sale units as acres, collapsing the 18%.
- Fix sketch: make the basis dimensionally coherent once, inside `certificationPremiumPct` - pass acre-equivalents from settlement, or cap the premium quantity by enrolled acres using a state-derived expected yield (`acres * yield`), not per outlet.
- Acceptance: 100 enrolled acres selling 18,000 bu pays the full published rate at every outlet; 1 acre selling 18,000 bu pays ~1/100 of it; no-volume callers keep the full rate; stacked certifications take the max, not the sum.
- Priority: P0 - the premium is effectively never paid in full, and the split-lot workaround is an exploit.

### K2. Premium coverage domain excludes livestock products where the claim is livestock-based (H2; 2 findings across 2 audits)
- Root cause: `certificationCoversCrop` is literal membership in `crop_ids` (corn, oats, barley, sorghum, alfalfa, cover_mix), and the livestock sale caller passes `cropId: productId`. Grass-fed and welfare claims therefore pay nothing on beef/lamb/milk/eggs while paying on unrelated feed-crop sales; welfare enrolment additionally requires feed-crop acreage via `hasCommodity`, so a herd-only farm cannot enrol. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationCoversCrop` (195-202), `#resolveCertificationSale` (978), enrolment (383-403, 446-451); `src/farmbench/tools/livestock/registry-livestock-sales.ts` (128-153, 518, 925-933, 1239); `src/farmbench/catalog/data/certifications/certifications.json` (84-85); `src/farmbench/catalog/schemas.ts` (449-470).
- Representative findings: `entity-readiness/certification/grass-fed#GF-01` - Grass-fed premium unreachable on livestock products, reachable on unrelated crop sales; `entity-readiness/certification/welfare-certified#WF-F01` - No livestock outlet can earn the welfare premium, and a livestock-only farm cannot enrol.
- Fix sketch: add an explicit coverage domain (`product_ids`/`species_ids`/`productFamilies`) to `CertificationDefinition`, consult it in `certificationCoversCrop`, update the schema and catalog rows; make `hasCommodity` accept qualifying herds without feed-crop acreage.
- Acceptance: a certified grass-fed beef or milk sale returns `certificationPremiumPct: 10` and a welfare-certified milk/finished-animal sale earns 8%; a herd-only farm can enrol.
- Negative: a non-certified farm gets 0 and a plain corn sale does not earn a livestock claim; a below-standard herd is still refused.
- Priority: P0 - the headline premium is dead exactly where the certification is meant to apply.

### K3. NPC contractor-capacity share is display-only (H4; 4 findings across 4 audits)
- Root cause: `shareArenaCapacity` is called only inside the read-only `get_competitors`; the real booking path (`hire_contractor` -> `contractorAdjustedRemainingPct`) never reads `state.competitors`, its context being `{bookedCrewDays, contractorScore}`. The advertised shared contractor pool is not shared at the point of pricing/booking. Source-verified.
- Modules/files: `src/farmbench/runner/competitors.ts#shareArenaCapacity` (226-260); `src/farmbench/tools/registry/advanced-systems.ts` (2795-2804); `src/farmbench/tools/registry/machinery/hire-contractor.ts` (140-146, 190-201); `src/farmbench/engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (440-450).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-01` - NPC contractor capacity is display-only; `entity-readiness/competitor/npc-orchard#NO-01`, `npc-prairie#NP-01`, `npc-willow#NW-01` - same defect.
- Fix sketch: make `contractor-capacity.ts` consume a normalised arena pool (NPC shares + farm share) as its pool input, or remove the share from `get_competitors` so the readout cannot overstate competition.
- Acceptance: with the arena present, `hire_contractor` remaining capacity is lower than with the arena removed, and the farm can still book when capacity allows; no-competitor runs stay bit-identical.
- Priority: P1 - a published competition signal with zero economic effect misleads agents.

### K4. Shared-market clearing is display-only (H4; 4 findings across 4 audits)
- Root cause: `clearSharedMarket` output (`SharedMarketClearing`, including the NPC-driven `localBasisCents`) is consumed by no sale handler; prices come from `marketPrice` and channel terms, so NPC supply cannot move what the farm is paid. Source-verified.
- Modules/files: `src/farmbench/runner/competitors.ts#clearSharedMarket` (165-211); `src/farmbench/tools/registry/advanced-systems.ts` (2817-2822); `src/farmbench/engine/markets.ts` (780-860); `src/farmbench/tools/registry/market-channels.ts` (1015-1045).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-02` - Shared-market clearing is display-only; `npc-orchard#NO-02`, `npc-prairie#NP-02`, `npc-willow#NW-02`.
- Fix sketch: feed the clearing price/basis into the single market-price authority used by settlement, or label the readout explicitly advisory.
- Acceptance: doubling NPC supply lowers the farm's quoted local price; with no arena prices are unchanged.
- Priority: P1 - same single-authority split as K3.

### K5. Elevator slot saturation and cosmetic per-slot attribution (H4; 4 findings across 4 audits)
- Root cause: the four NPC shares (35+20+55+10) sum to 120% of the 5,000 bu daily cap, so every slot is 5,000/5,000 and matches the 5,000 bu receiving band; within the rolling 7-day window no farm delivery can be scheduled (`SLOT_FULL`). Per-slot `ownerId` is round-robin and contradicts `bookedUnitsByOwner`, so individual NPCs are economically indistinguishable (removing orchard or willow leaves the aggregate at the cap). Source-verified arithmetic.
- Modules/files: `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (22-23, 110-150, 219-235); `src/farmbench/tools/registry/logistics.ts#competitorQueueBuForDay` (290-298), `scheduleHaulBooking` (687-700), `schedule_delivery` (1355-1390); `src/farmbench/catalog/data/grain-handling/receiving.json` (4-14).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-03` - Elevator saturation and cosmetic per-slot attribution; `npc-orchard#NO-03`, `npc-prairie#NP-03`, `npc-willow#NW-03`.
- Fix sketch: normalise NPC shares to one published pool (or give each competitor its own receiving key), attribute units per owner truthfully, and publish marginal occupancy per NPC.
- Acceptance: the four NPCs leave some bookable capacity and removing one NPC visibly frees its share; no day exceeds capacity and farm reservations still count.
- Priority: P1 - can block all deliveries while attributing them to the wrong NPC.

### K6. NPC NAV path has no downside (M4; 4 findings across 4 audits)
- Root cause: `advanceCompetitorArenaState` uses `returnBps = daily + customWorkBps + capacityBps + phaseNoise`, whose minimum is positive for every NPC (hansen 19, orchard 12, prairie 30, willow 7 bps/day), so NAV compounds monotonically (~2x-3.5x over a year) regardless of farm skill. Source-verified.
- Modules/files: `src/farmbench/engine/competitor-arena.ts#advanceCompetitorArenaState` (282-318).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-04` - NPC NAV has no downside path; `npc-orchard#NO-04`, `npc-prairie#NP-04`, `npc-willow#NW-04`.
- Fix sketch: add a downside/mean-reversion term tied to behaviour and market conditions, and bound compounding.
- Acceptance: an NPC can lose NAV in a bad week; the arena adjustment still applies only when an arena exists.
- Priority: P1 - relative-NAV pressure is insensitive to player decisions.

### K7. Two competing arena models (M4; 4 findings across 4 audits)
- Root cause: the engine (`competitor-arena.ts`, capacity/custom-work formulas) and the runner (`competitors.ts#advanceCompetitorArena`, priceStrength volatility, used only by `validity/competitors.ts`) implement different return models; `get_competitors` builds a runner arena from persisted rows and ranks/clears with runner functions while NAV rows come from the engine arena. Source-verified.
- Modules/files: `src/farmbench/engine/competitor-arena.ts`; `src/farmbench/runner/competitors.ts` (93-132); `src/farmbench/validity/competitors.ts`; `src/farmbench/tools/registry/advanced-systems.ts` (2771-2822).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-05` - Two arena models; `npc-orchard#NO-05`, `npc-prairie#NP-05`, `npc-willow#NW-05`.
- Fix sketch: one authority - derive all display from `state.competitors` (engine model); delete or clearly scope the runner model to validity checks.
- Acceptance: ranks come from persisted NAV; no hidden NAV is exposed.
- Priority: P1 - ranking compares against a return model that never produced the NAV.

### K8. Pollinator enrolment evidence is caller-attestable (M1; 1 finding across 1 audit)
- Root cause: the low-drift arm only checks ticket fields the caller supplies at booking (with a bare-boolean `readBack`), and the habitat arm accepts any operations-log entry whose free-text `action` contains "habitat". No state-derived drift day or real habitat action is required. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded` (316-340), `#certificationHabitatWorkRecorded` (342-376), `#certificationPracticeReady` (446-455); `src/farmbench/tools/registry-work-orders.ts` (1916-1935, 2125-2130); `src/farmbench/engine/spray-ticket-terms.ts` (480-499); `src/farmbench/tools/registry/records.ts` (22-60).
- Representative findings: `entity-readiness/certification/pollinator-friendly#PF-01` - Enrolment evidence is caller-attestable.
- Fix sketch: derive drift conditions from the completed pass (`sprayDriftDecision` + persisted weather at completion), and require an ecosystem enrolment or completed habitat work order for the habitat arm.
- Acceptance: a declared 15 m buffer on a state-derived high-drift day does not unlock enrolment, while a genuinely low-drift completed pass or an ecosystem `habitat_strip` enrolment still does.
- Priority: P1 - lets an agent unlock a certification without meeting its premise.

### K9. Pollinator evidence stops counting after harvest (M1; 1 finding across 1 audit)
- Root cause: both practice predicates resolve the field's crop through `field.cropStand?.cropId`, but harvest clears the stand and records the crop in `fieldHistory`; a season's spray/habitat action therefore cannot support enrolment (or a second application) afterwards, with no explanatory message. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts` (334-339, 356-360, 370-374); `src/farmbench/engine/crop-completion-harvest.ts` (161, 388); `src/farmbench/engine/crop-completion.ts` (1558).
- Representative findings: `entity-readiness/certification/pollinator-friendly#PF-02` - Completed evidence stops counting after harvest.
- Fix sketch: fall back to `fieldHistory`/`zoneHistories` when the stand is cleared.
- Acceptance: last month's completed low-drift spray on a harvested field still unlocks enrolment; a spray on a field that never grew a covered crop still does not.
- Priority: P2 - same stand-versus-history mistake should be checked in every predicate that reads `field.cropStand`.

### K10. Expected-record count has three disagreeing authorities (M1 L4; 5 findings across 5 audits)
- Root cause: the gate loop requires `annual_record_requirement` evidenced records for every year since `startedAt.yearIndex` (transition years included), `certificationExpectedRecords` returns `max(1, certifiedYears+1)*annual`, and `observe-views.ts` uses yet another value (`annual_record_requirement`). `get_certifications` can report `expectedRecords: 1` beside `recordsComplete: false`, and the sales view's enabling tool stays `log_certification_record` forever for an uncertifiable application. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationExpectedRecords` (280-295) vs gate (533-564); `src/farmbench/tools/registry/certification.ts` (456-465); `src/farmbench/engine/observe-views.ts` (1195-1216).
- Representative findings: `entity-readiness/certification/organic#ORG-1` - Published expected-record count disagrees with the sale gate (Medium); `entity-readiness/certification/organic-transitional#OT-5` - Record-count readouts diverge after the first year; `entity-readiness/certification/grass-fed#GF-07` and `local-csa#LC-04` - `salesView.expectedRecords` ignores the derived expectation; `entity-readiness/certification/pollinator-friendly#PF-07` - Observation, expiry and NAV drifts (record part).
- Fix sketch: one authority - have `certificationExpectedRecords` return the gate's count, use it in the sales view, and state (or remove) the transition-year requirement.
- Acceptance: at year 3 the published count equals the gate and `recordsComplete` flips exactly when it is met; zero-transition programs keep their counts; an uncertified application still reports 0 from `get_certifications`.
- Priority: P1 - the Medium variant makes a certification look achievable when it is not.

### K11. Outlet gate is asymmetric and a boolean fallback unlocks everything (L4; 4 findings across 4 audits)
- Root cause: `certificationOutletMatches` is only consulted for `local_csa`; organic, transitional and welfare pay at any buyer regardless of the channel's declared certification requirement. Separately, when `outletRequiresCertification` is boolean the matcher returns true for every definition - latent today (production passes strings) but a future `true` caller would unlock every certification at every outlet.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationOutletMatches` (523-530), options (242-245, 254-262), (987-989), (1005-1013); `src/farmbench/tools/registry/market-channels.ts` (1183-1185); tests `labour-verification-apiary.test.ts` (861), `contractors-certification-auditor.test.ts` (594).
- Representative findings: `entity-readiness/certification/organic#ORG-3` - Outlet eligibility is enforced only for `local_csa`; `entity-readiness/certification/organic-transitional#OT-2` - same; `entity-readiness/certification/welfare-certified#WF-L1` - same; `entity-readiness/certification/local-csa#LC-03` - Boolean outlet fallback over-matches.
- Fix sketch: apply the channel's `requires_certification` match for every definition that declares an outlet scope (or document channel-neutrality); remove the boolean option or require the catalog string.
- Acceptance: a channel requiring a different certification pays no organic/transitional/welfare premium, and `outletRequiresCertification: true` no longer unlocks `local_csa`; an unrestricted elevator sale still pays.
- Priority: P2 - Low today, but the boolean is a latent universal unlock.

### K12. Expiry is dead state - no writer, no renewal (L5; 5 findings across 5 audits)
- Root cause: `expiresAt` is read by `certificationStatus` and the expiry alert but nothing writes it at enrolment, so a certified application stays certified forever, the annual record duty has no real deadline, and the expiry branch can never fire. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts` (85-99, 94-99, 128-133, 791-827); `src/farmbench/engine/observe-alerts.ts` (683-694); `src/farmbench/tools/registry/certification.ts` (120-134).
- Representative findings: `entity-readiness/certification/grass-fed#GF-05` - `expiresAt` has no writer; `local-csa#LC-05` - same; `organic#ORG-5` - Certified applications never expire or renew; `organic-transitional#OT-4` and `welfare-certified#WF-L2` - same.
- Fix sketch: set a published expiry at enrolment (e.g. one year after certification) and renew on complete records, or remove the field and the alert branch and document perpetual status.
- Acceptance: a past-term application reports `expired` and can re-enrol; an in-term application stays `certified` and cannot duplicate-enrol.
- Priority: P2 - dead state and a missing failure mode, no ledger corruption.

### K13. Field-history corroboration branch is structurally dead (M3; 3 findings across 3 audits)
- Root cause: `certificationEvidenceCorroborated` reads `(entry as {day?: number}).day` from `FieldHistoryEntry`, which is `{cropId, yearIndex, yieldPerAcre?}` - so the field-history arm is always `undefined` and only work orders/herd procedures corroborate. An agent filing a harvest-day record must hunt for the work-order due day instead of the visible history row. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (466-472 doc, 485-513); `src/farmbench/engine/state/field-state.ts` (438-442).
- Representative findings: `entity-readiness/certification/grass-fed#GF-03` - Field-history corroboration branch is structurally dead; `local-csa#LC-02` and `pollinator-friendly#PF-04` - same.
- Fix sketch: persist the completion day on the history row at harvest, or delete the branch and correct the doc comment.
- Acceptance: a record dated to a harvest day is accepted; a future-dated or non-work day is still rejected.
- Priority: P2 - documented evidence path silently does not exist.

### K14. NAV values the certification fee as an asset (L2; 2 findings across 2 audits)
- Root cause: `scoring.ts` counts the certification (including its fee) as a positive asset in NAV even though it has no sale outlet, so enrolment changes NAV by more than the cash outflow.
- Modules/files: `src/farmbench/engine/scoring.ts` (893-904, 1105); `lat.md/scoring.md`.
- Representative findings: `entity-readiness/certification/grass-fed#GF-08` - NAV double-counts the certification fee as an asset; `local-csa#LC-06` - NAV double-counts the certification fee (also `pollinator-friendly#PF-07`, NAV part).
- Fix sketch: value a certification at zero in NAV, or document the intangible treatment in `lat.md/scoring.md`.
- Acceptance: enrolment changes NAV only by the cash outflow; suspension still shows a negative standing penalty.
- Priority: P2 - small balance-sheet distortion.

### K15. Transitional organic has two definition authorities (L2; 2 findings across 2 audits)
- Root cause: `ORGANIC_TRANSITIONAL_DEFINITION` (engine constant, `crop_ids: ['*']`) and the catalog row disagree on crop coverage; the catalog shadows the constant today, so it is a dead fallback that could silently revive a `'*'` definition after a catalog edit. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts` (29-41, 175-184); `src/farmbench/catalog/data/certifications/certifications.json`.
- Representative findings: `entity-readiness/certification/organic#CF-01` - Two authorities for the transitional organic profile; `entity-readiness/certification/organic-transitional#CF-01` - same finding id, same defect.
- Fix sketch: delete the constant and require the catalog row, or derive it from the catalog.
- Acceptance: `certificationCoversCrop` is identical whichever authority is used; an unsupported crop is rejected either way.
- Priority: P2 - latent divergence.

### K16. Grass-fed annual record duty is not pasture-specific (M1; 1 finding across 1 audit)
- Root cause: records carry a free-text `kind` and any corroborated field/herd work counts; unlike pollinator's drift/habitat predicates there is no grazing predicate, so a corn spray record satisfies the annual duty for a pasture claim. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts#certificationRecordsComplete` (533-564), `#certificationRecordHasEvidence` (298-312), compare `#certificationLowDriftTicketRecorded` (316-340).
- Representative findings: `entity-readiness/certification/grass-fed#GF-04` - Grass-fed record duty is generic, not pasture/grazing-specific.
- Fix sketch: add a `certificationGrazingRecorded` predicate (paddock rotation, grazing bout, forage harvest) and require it for `category === 'grass_fed'` in `certificationRecordsComplete`/`certificationPracticeReady`.
- Acceptance: a corroborated grazing record passes; a corn spray record alone leaves records incomplete.
- Priority: P1 - the record gate can be satisfied by an unrelated activity.

### K17. Enrolment is validated against total field acres, not covered-crop acres (L1; 1 finding across 1 audit)
- Root cause: `enrol_certification` validates the enrolled acreage against total field acres only, so a farm can enrol more acres than the eligible crop it will claim on. Source-verified.
- Modules/files: `src/farmbench/tools/registry/certification.ts` (135-150); compare `src/farmbench/engine/certifications.ts#certificationPracticeReady` (391-403).
- Representative findings: `entity-readiness/certification/grass-fed#GF-06` - Enrolled acres can exceed eligible-crop acres.
- Fix sketch: validate against the covered-crop acreage, or document the whole-farm fee basis.
- Acceptance: a 1,000-acre farm with 500 eligible acres enrolling 1,000 acres is refused (or explicitly documented); a valid 500-acre enrolment still succeeds.
- Priority: P2 - fee/coverage mismatch.

### K18. Premium is crop-wide, not tied to lot provenance (L1; 1 finding across 1 audit)
- Root cause: sale resolution keys only on crop id + active application; callers pass no field/lot provenance, so a lot grown outside the enrolled acres earns the premium (the acres only scale it). With K1 fixed by acre-share this would let non-enrolled production collect the enrolled share. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts` (233-277).
- Representative findings: `entity-readiness/certification/organic-transitional#OT-3` - Premium is crop-wide, not tied to the enrolled acres or lot provenance.
- Fix sketch: thread the lot's field/planting provenance into `resolveCertificationSale` and require it to fall inside the enrolled acres.
- Acceptance: a lot from a non-enrolled field pays no premium; an enrolled-field lot pays unchanged.
- Priority: P2 - becomes P1 once K1 is fixed.

### K19. `certificationUnreachableThisRun` is year-blind (L1; 1 finding across 1 audit)
- Root cause: it compares `transition_years * 365 > 365 - clock.day`, i.e. a multi-year transition against the days left in the current year, ignoring `yearIndex` and the configured run horizon - a 3-year organic transition is flagged unreachable even in a 5-year run and `CONFIRM_REQUIRED` is demanded every time. Source-verified.
- Modules/files: `src/farmbench/engine/certifications.ts` (187-192).
- Representative findings: `entity-readiness/certification/organic#ORG-4` - `certificationUnreachableThisRun` is year-blind.
- Fix sketch: pass the run horizon (or remaining run days) and compare against it.
- Acceptance: in a 5-year run organic reports `reachableThisRun: true`; in a 1-year run it still reports unreachable.
- Priority: P2 - false confirmation prompts.

### K20. Competitor read tool exposes no refusal path (L4; 4 findings across 4 audits)
- Root cause: `get_competitors` is read-only and always succeeds; when the elevator queue is saturated it returns no occupancy status or enabling tool, so an agent cannot tell why a delivery is blocked.
- Modules/files: `src/farmbench/tools/registry/advanced-systems.ts` (2756-2900).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-06` - No refusal path on the read-only competitor tool; `npc-orchard#NO-06`, `npc-prairie#NP-06`, `npc-willow#NW-06`.
- Fix sketch: add an explicit occupancy status/warning with the enabling tool, or document read-only scope.
- Acceptance: a full queue returns `FULL` and the next enabling tool; a non-full day stays `OK`.
- Priority: P2 - recovery quality only.

### K21. `starting_parcel_ids` is validated but unused (L4; 4 findings across 4 audits)
- Root cause: the loader validates the competitor's `starting_parcel_ids` but no engine reader consumes it, so NPC holdings/acreage do not derive from parcels.
- Modules/files: `src/farmbench/catalog/loader.ts` (739-742).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-07`; `npc-orchard#NO-07`, `npc-prairie#NP-07`, `npc-willow#NW-07` - `starting_parcel_ids` unused.
- Fix sketch: model NPC holdings from the parcels or remove the field.
- Acceptance: NPC acreage derives from its parcels; an unknown parcel still fails to load.
- Priority: P2 - catalog dead data.

### K22. Phantom farm reservation after cancellation (L4; 4 findings across 4 audits)
- Root cause: `withFarmSlotReservation` is the only writer of `farmBookedUnits`, and the arena refresh preserves the value; cancelling a delivery does not decrement it, leaving a mirror reservation.
- Modules/files: `src/farmbench/tools/registry/logistics.ts#withFarmSlotReservation` (307-328); `src/farmbench/engine/competitor-arena.ts` (143-146).
- Representative findings: `entity-readiness/competitor/npc-hansen#NH-08`; `npc-orchard#NO-08`, `npc-prairie#NP-08`, `npc-willow#NW-08` - Phantom farm reservation after cancellation.
- Fix sketch: decrement `farmBookedUnits` in the cancellation path (or derive it from `state.scheduled`).
- Acceptance: a cancelled delivery leaves no mirror; the booking gate still reads `state.scheduled`.
- Priority: P2 - over-conservative capacity after cancels.

### K23. Remaining certification policy gaps (single audits) (L7; 7 findings across 6 audits)
- Root cause: independent one-off gaps rather than one shared defect, grouped for space: `cover_mix` is a certified crop with no sale outlet (PF-05); pollinator practice gate ignores apiary health while the catalog documents neutrality (PF-06); the `certifications.ts` header comment describes an older allow-all-sales design (ORG-6); welfare certification and processor reputation are parallel systems that never read each other (WF-L3).
- Modules/files: `src/farmbench/catalog/data/certifications/certifications.json` (120-133); `src/farmbench/catalog/data/markets/markets.json` (180-186); `src/farmbench/engine/certifications.ts` (1-9, 430-455); `src/farmbench/engine/reputation.ts` (438-456); `src/farmbench/tools/registry/markets.ts` (1899-1903).
- Representative findings: `entity-readiness/certification/pollinator-friendly#PF-05` - `cover_mix` has no sale outlet; `pollinator-friendly#PF-06` - Apiary neutrality is a realism gap; `organic#ORG-6` - Header comment describes an older design; `welfare-certified#WF-L3` - Welfare certification and processor reputation are parallel, not linked.
- Fix sketch: drop `cover_mix` from `crop_ids` or add a sale path; add a bounded apiary-health term (or keep documented neutrality); update the header; have the processor-delivery welfare record read `welfare_certified` status and expose standing on the card.
- Acceptance: every certified crop has a reachable premium path; the header matches `resolveCertificationSale`; a certified delivery moves standing differently from an uncertified one; no premium change from hive count unless decided.
- Priority: P2 - realism/doc gaps; items need owner decisions (see Context notes).

## Cross-cutting root causes
- Single-authority splits: the arena computes economics (contractor share, clearing price, slot ownership) that the booking and settlement authorities never consume - K3, K4, K5; and the certification readouts each have 2-3 authorities - K10, K12, K15.
- Read-tool overstatement: `get_competitors` and `get_certifications` publish numbers no settlement path uses (K3, K4, K10), and `get_competitors` ranks with a model different from the NAV it ranks (K7).
- Dead state branches: `expiresAt` (K12), field-history corroboration (K13), boolean outlet option (K11), `starting_parcel_ids` (K21).
- Dimension/domain mismatch in the premium: acres vs sale units (K1) and crop list vs livestock product (K2) - both are the same "definition does not describe what it covers/measures" shape.
- Runner vs engine duplication: two arena models (K7); the arena refresh also preserves a stale reservation (K22).

## Backlog overlap hints
- competitor-arena - likely overlaps CORE_BACKLOG modules: B116 (basis formation, NPC seeded economics, arena advancement are core/runner-owned), B120 (NPC seeded economics, apiary supply pressure), B121 (honey/pollination settlement), B574 (neighbour auction bid behaviour), B588 (neighbour bidders and parcel-level profit), B1046 (reserve derivation and neighbour bid generation).
- contractor-capacity - the backlog index carries 14 contractor-capacity items; K3 is the only one where the arena share and the booking pool disagree.
- compliance-system / certification - B111 (audit draws and transition accounting), B176 (certification standards and record schemas), B694 (certification overlap rules), B792 (qualification and certification logic), B950 (compliance evidence requirements), B994 (certification state), B174 (bookable inspector); inspection-clock items B017, B018, B485, B488, B500.
- scoring - K14 touches the NAV valuation path (32 scoring items in the backlog index).
- markets / market-system - K4 and K1 touch premium/price settlement (3 markets + 3 market-rhythm + 2 market-system items).

## Context notes
- Every one of the 10 audits is source-only/source-verified; organic, organic-transitional and welfare-certified explicitly say "runtime not re-probed" (seed 42, realism_v1, 365 days), and the grass-fed, local-csa, pollinator and four competitor reports are source-only audits. No finding here is a runtime measurement.
- Duplicate defect ids across audits: `CF-01` is filed identically in organic and organic-transitional; `GF-02`/`LC-01`/`ORG-2`/`PF-03` are the K1 defect (Medium in four audits) while `OT-1` and `WF-P1` are the same defect graded High - an audit inconsistency in severity assignment; I treated it as one cluster (K1) with the highest grade noted.
- The four competitor reports are near-clones: 8 findings each with identical ids modulo prefix (NH/NO/NP/NW-01..08) and the same locations; npc-hansen is the richest (full 120% arithmetic and marginal-occupancy numbers), willow adds the "removal leaves 5,500 -> cap 5,000" case.
- Richest certification audits: organic (multi-authority analysis, summary table) and welfare-certified (links certification to reputation). Grass-fed and local-csa are the shortest.
- Items needing owner decisions: should the NPC arena be economically binding or advisory-only (K3-K5); should certifications expire/renew (K12); should organic-style programs be channel-neutral or outlet-gated (K11); should welfare/grass-fed premiums extend to livestock products (K2); should `cover_mix` stay certified without an outlet and should apiary health feed the pollinator gate (K23).
- Audit files unread: none - all 10 `findings-and-fixes.md` files exist and were read; stage docs and verification.md were not needed.
