# Core plan 08 - Certification and the competitor arena

> **Bundle:** digest C20 - 10 audits (6 certification entities, 4 NPC competitor entities).
> **Evidence:** 71 findings - C0 H16 M19 L36. Source-verified; runtime never re-probed.
> **Read with:** `core_proposals/07-markets-compliance-competition.md`, plans 06 (programs/finance), 17 (sales), 05 (contractors).
> **CORE_BACKLOG modules in scope:** compliance-system, certification, competitor-arena, contractor-capacity, scoring, markets, market-system.

## 1. Why this bundle

Two small subsystems with the same disease: **a published readout and the
settlement/booking authority disagree**. Certification premiums are computed on a
dimensionally wrong basis and cannot cover the products the claim is about; the NPC
arena publishes competition, clearing prices and slot occupancy that no booking or
sale path reads. Both are cheap to fix relative to their economic impact: the two
certification P0s change what every certified sale pays.

## 2. Evidence base

| Slice | Audits | Severity | Notes |
|---|---|---|---|
| Certification | 6 | H4 M10 L17 | organic and welfare-certified richest; grass-fed/local-csa shortest |
| Competitors | 4 | H12 M9 L19 | npc-hansen richest; the four are near-clones (NH/NO/NP/NW-01..08) |

Duplicate ids: `CF-01` filed in both organic and organic-transitional; `GF-02/LC-01/ORG-2/PF-03` are one defect graded Medium in four audits and High in two.

## 3. Shared root causes

1. **Definition does not describe what it covers or measures** - `crop_ids` used for livestock claims; acres divided by sale units.
2. **Single-authority split** - arena economics never consumed by booking/settlement; certification readouts with 2-3 authorities.
3. **Read-tool overstatement** - published numbers no settlement path uses.
4. **Dead state branches** - `expiresAt`, field-history corroboration, boolean outlet option, `starting_parcel_ids`.
5. **Runner vs engine duplication** - two arena models.

## 4. Work packages

### WP-C01 Certification premium on one coherent basis (P0)
- **Problem:** `certificationPremiumPct` computes `premium_pct * min(1, application.acres / saleUnits)` while every production caller passes a product quantity (bu/lb/kg/units/head) as `saleUnits`. At realistic volumes the premium collapses (100 acres over 18,000 bu pays 0.056% instead of 10%), and splitting a lot into acre-sized sales restores the full rate - an exploit.
- **Evidence:** `certification/grass-fed#GF-02`, `organic-transitional#OT-1`, `welfare-certified#WF-P1`, `organic#ORG-2`, `local-csa#LC-01`, `pollinator-friendly#PF-03`.
- **Files:** `engine/certifications.ts#certificationPremiumPct` (269-274); callers `markets-tool-sell-spot.ts` (392/398), `markets.ts` (842/850), `logistics.ts` (1849/1855), `market-channels.ts` (1176/1182), `markets-specialty.ts` (1774), `registry-livestock-sales.ts` (925); `lat.md/compliance-trade.md:113`.
- **Change:** Fix the basis once inside `certificationPremiumPct`: pass acre-equivalents from settlement, or cap the premium quantity by enrolled acres × state-derived expected yield. Never patch per outlet.
- **Acceptance:** 100 enrolled acres selling 18,000 bu pays the full published rate at every outlet; 1 acre selling 18,000 bu pays ~1/100 of it; no-volume callers keep the full rate; stacked certifications take the max, not the sum.
- **Coordination:** touches every sale outlet - coordinate with plan 17 (sales) and WP-C02; check for in-progress claims on `certifications.ts`.

### WP-C02 Certification coverage domain: livestock products and herd-only enrolment (P0)
- **Problem:** `certificationCoversCrop` is literal membership in `crop_ids` (corn, oats, barley, sorghum, alfalfa, cover_mix), and the livestock sale caller passes `cropId: productId`. Grass-fed and welfare claims therefore pay nothing on beef/lamb/milk/eggs while paying on unrelated feed-crop sales; welfare enrolment requires feed-crop acreage via `hasCommodity`, so a herd-only farm cannot enrol.
- **Evidence:** `certification/grass-fed#GF-01`, `welfare-certified#WF-F01`.
- **Files:** `engine/certifications.ts#certificationCoversCrop` (195-202), `#resolveCertificationSale` (978), enrolment (383-403, 446-451), `tools/livestock/registry-livestock-sales.ts` (128-153, 518, 925-933, 1239), `catalog/data/certifications/certifications.json` (84-85), `catalog/schemas.ts` (449-470).
- **Change:** Add an explicit coverage domain (`product_ids`/`species_ids`/`productFamilies`) to `CertificationDefinition`, consult it in coverage, update schema and catalog rows; make `hasCommodity` accept qualifying herds without feed-crop acreage.
- **Acceptance:** a certified grass-fed beef or milk sale returns the 10% premium and a welfare-certified milk/finished-animal sale earns 8%; a herd-only farm can enrol; a non-certified farm gets 0 and a plain corn sale earns no livestock claim; a below-standard herd is still refused.

### WP-C03 Certification outlet gate symmetry (P2)
- **Problem:** `certificationOutletMatches` is consulted only for `local_csa`; organic, transitional and welfare pay at any buyer regardless of the channel's declared requirement. When `outletRequiresCertification` is boolean the matcher returns true for every definition - latent today, a universal unlock for a future `true` caller.
- **Evidence:** `certification/organic#ORG-3`, `organic-transitional#OT-2`, `welfare-certified#WF-L1`, `local-csa#LC-03`.
- **Files:** `engine/certifications.ts#certificationOutletMatches` (523-530), options (242-262, 987-1013), `tools/registry/market-channels.ts` (1183-1185).
- **Change:** Apply the channel requirement for every definition that declares an outlet scope (or document channel neutrality); remove the boolean option or require the catalog string.
- **Acceptance:** a channel requiring a different certification pays no organic/transitional/welfare premium; `outletRequiresCertification: true` no longer unlocks `local_csa`; an unrestricted elevator sale still pays.

### WP-C04 One expected-record authority (P1)
- **Problem:** The gate requires `annual_record_requirement` per year since `startedAt.yearIndex` (transition years included), `certificationExpectedRecords` returns `max(1, certifiedYears+1)*annual`, and the observation uses a third value - so `get_certifications` can report `expectedRecords: 1` beside `recordsComplete: false`, and the sales view keeps naming `log_certification_record` for an uncertifiable application.
- **Evidence:** `certification/organic#ORG-1`, `organic-transitional#OT-5`, `grass-fed#GF-07`, `local-csa#LC-04`, `pollinator-friendly#PF-07`.
- **Files:** `engine/certifications.ts#certificationExpectedRecords` (280-295) vs gate (533-564), `tools/registry/certification.ts` (456-465), `engine/observe-views.ts` (1195-1216).
- **Change:** Have `certificationExpectedRecords` return the gate's count, use it in the sales view, and state or remove the transition-year requirement.
- **Acceptance:** at year 3 the published count equals the gate and `recordsComplete` flips exactly when met; zero-transition programs keep their counts; an uncertified application reports 0.

### WP-C05 Certification expiry writer and renewal (P2)
- **Problem:** `expiresAt` is read by status and the expiry alert but nothing writes it at enrolment, so a certified application stays certified forever and the expiry branch can never fire.
- **Evidence:** `certification/grass-fed#GF-05`, `local-csa#LC-05`, `organic#ORG-5`, `organic-transitional#OT-4`, `welfare-certified#WF-L2`.
- **Files:** `engine/certifications.ts` (85-133, 791-827), `engine/observe-alerts.ts` (683-694), `tools/registry/certification.ts` (120-134).
- **Change:** Set a published expiry at enrolment and renew on complete records, or remove the field and alert and document perpetual status.
- **Acceptance:** a past-term application reports `expired` and can re-enrol; an in-term one stays `certified` and cannot duplicate-enrol.

### WP-C06 Certification evidence corroboration from history (P2)
- **Problem:** `certificationEvidenceCorroborated` reads `(entry as {day?: number}).day` from `FieldHistoryEntry`, which is `{cropId, yearIndex, yieldPerAcre?}` - so the field-history arm is always undefined and only work orders/herd procedures corroborate.
- **Evidence:** `certification/grass-fed#GF-03`, `local-csa#LC-02`, `pollinator-friendly#PF-04`.
- **Files:** `engine/certifications.ts#certificationEvidenceCorroborated` (466-513), `engine/state/field-state.ts` (438-442).
- **Change:** Persist the completion day on the history row at harvest, or delete the branch and correct the doc.
- **Acceptance:** a record dated to a harvest day is accepted; a future-dated or non-work day is still rejected.

### WP-C07 Certification fee in NAV (P2)
- **Problem:** `scoring.ts` counts the certification (including its fee) as a positive asset in NAV although it has no sale outlet, so enrolment changes NAV by more than the cash outflow.
- **Evidence:** `certification/grass-fed#GF-08`, `local-csa#LC-06`, `pollinator-friendly#PF-07` (NAV part).
- **Files:** `engine/scoring.ts` (893-904, 1105), `lat.md/scoring.md`.
- **Change:** Value a certification at zero in NAV, or document the intangible treatment.
- **Acceptance:** enrolment changes NAV only by the cash outflow; suspension still shows a negative standing penalty.

### WP-C08 Transitional-organic definition authority (P2)
- **Problem:** `ORGANIC_TRANSITIONAL_DEFINITION` (engine constant, `crop_ids: ['*']`) and the catalog row disagree on crop coverage; the catalog shadows the constant, a dead fallback that could revive `'*'` after a catalog edit.
- **Evidence:** `certification/organic#CF-01`, `organic-transitional#CF-01`.
- **Files:** `engine/certifications.ts` (29-41, 175-184), `catalog/data/certifications/certifications.json`.
- **Change:** Delete the constant and require the catalog row, or derive it from the catalog.
- **Acceptance:** `certificationCoversCrop` is identical whichever authority is used; an unsupported crop is rejected either way.

### WP-C09 Grass-fed record duty must be grazing-specific (P1)
- **Problem:** Records carry a free-text `kind` and any corroborated field/herd work counts; unlike pollinator's predicates there is no grazing predicate, so a corn spray record satisfies the annual duty for a pasture claim.
- **Evidence:** `certification/grass-fed#GF-04`.
- **Files:** `engine/certifications.ts#certificationRecordsComplete` (533-564), `#certificationRecordHasEvidence` (298-312), compare `#certificationLowDriftTicketRecorded` (316-340).
- **Change:** Add `certificationGrazingRecorded` (paddock rotation, grazing bout, forage harvest) and require it for `category === 'grass_fed'`.
- **Acceptance:** a corroborated grazing record passes; a corn spray record alone leaves records incomplete.

### WP-C10 Certification acreage validation and lot provenance (P2)
- **Problem:** `enrol_certification` validates acreage against total field acres only, so more acres can be enrolled than the eligible crop; and sale resolution keys on crop id + active application with no lot provenance, so a lot grown outside the enrolled acres earns the premium.
- **Evidence:** `certification/grass-fed#GF-06`, `organic-transitional#OT-3`.
- **Files:** `tools/registry/certification.ts` (135-150), `engine/certifications.ts#certificationPracticeReady` (391-403), (233-277).
- **Change:** Validate against covered-crop acreage (or document the whole-farm basis); thread lot field/planting provenance into `resolveCertificationSale` and require it inside enrolled acres.
- **Acceptance:** a 1,000-acre farm with 500 eligible acres enrolling 1,000 is refused (or explicitly documented); a lot from a non-enrolled field pays no premium; an enrolled-field lot pays unchanged.

### WP-C11 Certification reachability must be horizon-aware (P2)
- **Problem:** `certificationUnreachableThisRun` compares `transition_years*365 > 365 - clock.day` - a multi-year transition against days left in the current year, ignoring `yearIndex` and the run horizon - so a 3-year transition is flagged unreachable even in a 5-year run and `CONFIRM_REQUIRED` is demanded every time.
- **Evidence:** `certification/organic#ORG-4`.
- **Files:** `engine/certifications.ts` (187-192).
- **Change:** Pass the run horizon or remaining run days and compare against it.
- **Acceptance:** in a 5-year run organic reports reachable; in a 1-year run it still reports unreachable.

### WP-C12 Pollinator enrolment evidence derived, and durable across harvest (P1/P2)
- **Problem:** The low-drift arm checks caller-supplied ticket fields with a bare-boolean `readBack`, and the habitat arm accepts any operations-log entry whose free-text `action` contains "habitat"; both practice predicates read `field.cropStand?.cropId`, which harvest clears, so a season's evidence stops counting after harvest.
- **Evidence:** `certification/pollinator-friendly#PF-01`, `#PF-02`.
- **Files:** `engine/certifications.ts#certificationLowDriftTicketRecorded` (316-340), `#certificationHabitatWorkRecorded` (342-376), `#certificationPracticeReady` (446-455), `registry-work-orders.ts` (1916-1935, 2125-2130), `spray-ticket-terms.ts` (480-499), `registry/records.ts` (22-60).
- **Change:** Derive drift conditions from the completed pass (`sprayDriftDecision` + persisted weather at completion), require an ecosystem enrolment or completed habitat work order, and fall back to `fieldHistory`/`zoneHistories` when the stand is cleared.
- **Acceptance:** a declared 15 m buffer on a state-derived high-drift day does not unlock enrolment while a genuinely low-drift completed pass or an ecosystem `habitat_strip` enrolment does; last month's completed low-drift spray on a harvested field still unlocks enrolment.

### WP-C13 Certification policy residuals (P2)
- **Problem:** `cover_mix` is certified with no sale outlet; the pollinator practice gate ignores apiary health while the catalog documents neutrality; the `certifications.ts` header describes an older allow-all design; welfare certification and processor reputation never read each other.
- **Evidence:** `certification/pollinator-friendly#PF-05`, `#PF-06`, `organic#ORG-6`, `welfare-certified#WF-L3`.
- **Files:** `catalog/data/certifications/certifications.json` (120-133), `catalog/data/markets/markets.json` (180-186), `engine/certifications.ts` (1-9, 430-455), `engine/reputation.ts` (438-456), `tools/registry/markets.ts` (1899-1903).
- **Change:** Drop `cover_mix` from `crop_ids` or add a sale path; add a bounded apiary-health term or keep documented neutrality; update the header; make processor-delivery welfare records read certification status.
- **Acceptance:** every certified crop has a reachable premium path; the header matches `resolveCertificationSale`; a certified delivery moves standing differently from an uncertified one.

### WP-C14 Arena economics must be binding (P1)
- **Problem:** `shareArenaCapacity` is called only inside the read-only `get_competitors`; the real booking path (`hire_contractor` → `contractorAdjustedRemainingPct`) never reads `state.competitors`. Likewise `clearSharedMarket` output (including NPC-driven `localBasisCents`) is consumed by no sale handler, so NPC supply cannot move what the farm is paid.
- **Evidence:** `competitor/npc-hansen#NH-01`, `#NH-02`, `npc-orchard#NO-01`, `#NO-02`, `npc-prairie#NP-01`, `#NP-02`, `npc-willow#NW-01`, `#NW-02`.
- **Files:** `runner/competitors.ts#shareArenaCapacity` (226-260), `#clearSharedMarket` (165-211), `tools/registry/advanced-systems.ts` (2795-2822), `tools/registry/machinery/hire-contractor.ts` (140-146, 190-201), `engine/contractor-capacity.ts#contractorAdjustedRemainingPct` (440-450), `engine/markets.ts` (780-860), `tools/registry/market-channels.ts` (1015-1045).
- **Change:** Make `contractor-capacity.ts` consume a normalised arena pool (NPC + farm share), or remove the share from `get_competitors`; feed the clearing price/basis into the single market-price authority used by settlement, or label the readout advisory.
- **Acceptance:** with the arena present, `hire_contractor` remaining capacity is lower than with it removed and the farm can still book when capacity allows; doubling NPC supply lowers the quoted local price; no-competitor runs stay bit-identical.

### WP-C15 Elevator slot pool: normalise shares and attribute truthfully (P1)
- **Problem:** The four NPC shares (35+20+55+10) sum to 120% of the 5,000 bu daily cap, so every slot is saturated and no farm delivery can be scheduled in the rolling week (`SLOT_FULL`); per-slot `ownerId` is round-robin and contradicts `bookedUnitsByOwner`, so individual NPCs are economically indistinguishable.
- **Evidence:** `competitor/npc-hansen#NH-03`, `npc-orchard#NO-03`, `npc-prairie#NP-03`, `npc-willow#NW-03`.
- **Files:** `engine/competitor-arena.ts#elevatorSlots` (22-23, 110-150, 219-235), `tools/registry/logistics.ts#competitorQueueBuForDay` (290-298), `scheduleHaulBooking` (687-700), `schedule_delivery` (1355-1390), `catalog/data/grain-handling/receiving.json` (4-14).
- **Change:** Normalise NPC shares to one published pool (or give each competitor its own receiving key), attribute units per owner truthfully, publish marginal occupancy per NPC.
- **Acceptance:** the four NPCs leave some bookable capacity and removing one visibly frees its share; no day exceeds capacity and farm reservations still count.

### WP-C16 NPC NAV needs a downside and a bound (P1)
- **Problem:** `advanceCompetitorArenaState` uses `returnBps = daily + customWorkBps + capacityBps + phaseNoise`, whose minimum is positive for every NPC (19/12/30/7 bps/day), so NAV compounds monotonically (~2x-3.5x a year) regardless of farm skill.
- **Evidence:** `competitor/npc-hansen#NH-04`, `npc-orchard#NO-04`, `npc-prairie#NP-04`, `npc-willow#NW-04`.
- **Files:** `engine/competitor-arena.ts#advanceCompetitorArenaState` (282-318).
- **Change:** Add a downside/mean-reversion term tied to behaviour and market conditions, and bound compounding.
- **Acceptance:** an NPC can lose NAV in a bad week; the arena adjustment still applies only when an arena exists.

### WP-C17 One arena model (P1)
- **Problem:** The engine (`competitor-arena.ts`) and the runner (`competitors.ts#advanceCompetitorArena`, priceStrength volatility, used only by `validity/competitors.ts`) implement different return models; `get_competitors` ranks/clears with runner functions while NAV rows come from the engine arena.
- **Evidence:** `competitor/npc-hansen#NH-05`, `npc-orchard#NO-05`, `npc-prairie#NP-05`, `npc-willow#NW-05`.
- **Files:** `engine/competitor-arena.ts`, `runner/competitors.ts` (93-132), `validity/competitors.ts`, `tools/registry/advanced-systems.ts` (2771-2822).
- **Change:** Derive all display from `state.competitors` (engine model); delete or scope the runner model to validity checks.
- **Acceptance:** ranks come from persisted NAV; no hidden NAV is exposed.

### WP-C18 Competitor read tool and slot reservation hygiene (P2)
- **Problem:** `get_competitors` has no refusal/warning path when the elevator queue is saturated, so an agent cannot tell why a delivery is blocked; a cancelled delivery leaves a phantom `farmBookedUnits` mirror; `starting_parcel_ids` is validated but unused.
- **Evidence:** `competitor/npc-hansen#NH-06`..`#NH-08`, `npc-orchard#NO-06`..`#NO-08`, `npc-prairie#NP-06`..`#NP-08`, `npc-willow#NW-06`..`#NW-08`.
- **Files:** `tools/registry/advanced-systems.ts` (2756-2900), `tools/registry/logistics.ts#withFarmSlotReservation` (307-328), `engine/competitor-arena.ts` (143-146), `catalog/loader.ts` (739-742).
- **Change:** Add occupancy status/warning with the enabling tool; decrement the reservation on cancel or derive it from `state.scheduled`; model NPC holdings from parcels or remove the field.
- **Acceptance:** a full queue returns `FULL` and the next enabling tool; a cancelled delivery leaves no mirror; NPC acreage derives from parcels.

## 5. Suggested session split

| Sub-session | Work packages | Rationale |
|---|---|---|
| A - Certification money | WP-C01, WP-C02 | P0s; both touch premium resolution |
| B - Certification state | WP-C04, WP-C05, WP-C06, WP-C08, WP-C09, WP-C10, WP-C11 | Readout/history authority |
| C - Certification evidence | WP-C03, WP-C07, WP-C12, WP-C13 | Outlet/practice/NAV polish |
| D - Arena economics | WP-C14, WP-C15, WP-C16, WP-C17, WP-C18 | One arena context |

## 6. Coordination and deferral notes

- `certifications.ts` is also touched by plan 06 (programs) and plan 17 (sales). `competitor-arena.ts` / `contractor-capacity.ts` are shared with plan 05. Check for in-progress claims and `git status`; defer contended WPs to the back of your queue (see `00-coordination-and-deferral-protocol.md`).
- `core_proposals/07` frames the backlog side; link it.
- Owner decisions: arena binding vs advisory; certification expiry; channel neutrality vs outlet gating; livestock premiums; cover_mix certification; apiary health in pollinator.

## 7. Definition of done

- Each P0/P1 WP lands with targeted positive/negative tests and a re-read of one representative audit.
- Only targeted checks; never the full suite or check chain.
- Record closed finding ids per audit path in the progress note.
