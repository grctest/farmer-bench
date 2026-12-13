# Partial plan of attack - scenario personas (enterprise farms)

> Scope: the 76 partially-supported persona reports that each walk one enterprise - dairy, beef, swine, sheep, poultry, crops/grain, flowers or a mixed farm - through the same Guided Farm surfaces (farm-board card, desk, workspace tabs, action preview, season recap). Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): welfare breakdown, flower stand/lot detail, unified sale-gate banner across livestock/milk/flower/grain, herd-work slice, field-card primitive, workspace tabs, ~75 code sentences.
- **Still open in this area**: `scenario-prompts/36-sprayer-hygiene-farmer.md` and `99-seed-production-farmer.md` (Not supported); `93-minimum-input-flower-farmer.md` and `96-flower-zone-specialist-farmer.md` (Needs core work - no-cooler sale path, zone lot provenance).
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Each persona hits the same wall: the engine models its enterprise, a desk or herd page shows fragments, and the guided layer offers a generic form where the game should offer a next action. Because the personas reuse the same surfaces, one foundation (herd workspace, field card, sale gate, typed desk slice, care-verb pattern) lifts many of them at once. The enterprise clusters below decide which persona an item is written for, not who is allowed to benefit.

- **Order:** herd workspace and field card first - they are the two surfaces every other persona touches - then the pest board and apiary desk, which are complete missing desks rather than fragments.

## Reports covered (76)

- **Dairy & cattle herd (19):** scenario-prompts/02-cow-farmer.md, scenario-prompts/37-food-safety-traceability-farmer.md, scenario-prompts/47-breeding-genetics-farmer.md, scenario-prompts/48-preventive-herd-health-farmer.md, scenario-prompts/49-ration-fcr-farmer.md, scenario-prompts/50-welfare-premium-farmer.md, scenario-prompts/52-manure-nutrient-plan-farmer.md, scenario-prompts/54-herd-work-day-farmer.md, scenario-prompts/66-body-condition-reserve-farmer.md, scenario-prompts/67-colostrum-neonatal-farmer.md, scenario-prompts/68-routine-procedures-farmer.md, scenario-prompts/69-dead-stock-disposal-farmer.md, scenario-prompts/70-advanced-reproduction-farmer.md, scenario-prompts/71-milk-component-scc-farmer.md, scenario-prompts/72-dairy-cull-replacement-farmer.md, scenario-prompts/74-movement-certificate-farmer.md, scenario-prompts/75-mineral-copper-safety-farmer.md, scenario-prompts/77-feed-hazard-auditor-farmer.md, scenario-prompts/90-conception-to-weaning-farmer.md
- **Beef (1):** scenario-prompts/103-feedlot-finishing-farmer.md
- **Swine (1):** scenario-prompts/13-swine-pork-farmer.md
- **Sheep (1):** scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md
- **Poultry (2):** scenario-prompts/01-chicken-farmer.md, scenario-prompts/76-species-chore-steward-farmer.md
- **Crops & grain (28):** scenario-prompts/03-crops-only-farmer.md, scenario-prompts/07-greenhouse-specialty-crop-farmer.md, scenario-prompts/08-precision-agronomy-farmer.md, scenario-prompts/17-perennial-orchard-vineyard-farmer.md, scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md, scenario-prompts/23-forage-hay-enterprise-farmer.md, scenario-prompts/24-root-crop-storage-farmer.md, scenario-prompts/27-irrigation-water-rights-farmer.md, scenario-prompts/28-planting-window-farmer.md, scenario-prompts/29-nitrogen-mrtn-steward-farmer.md, scenario-prompts/31-drydown-moisture-farmer.md, scenario-prompts/32-combine-settings-farmer.md, scenario-prompts/33-harvest-logistics-farmer.md, scenario-prompts/40-ipm-scout-farmer.md, scenario-prompts/41-weed-program-farmer.md, scenario-prompts/42-bin-silo-steward-farmer.md, scenario-prompts/56-variety-selection-farmer.md, scenario-prompts/57-seedbed-plant-population-farmer.md, scenario-prompts/58-lime-ph-farmer.md, scenario-prompts/59-compaction-trafficability-farmer.md, scenario-prompts/61-beneficial-insects-farmer.md, scenario-prompts/62-vertebrate-pest-farmer.md, scenario-prompts/63-tile-drainage-farmer.md, scenario-prompts/64-seed-supply-refuge-farmer.md, scenario-prompts/65-input-bulk-buyer-farmer.md, scenario-prompts/84-label-compliant-applicator-farmer.md, scenario-prompts/89-rotation-planner-farmer.md, scenario-prompts/102-transplant-nursery-farmer.md
- **Flowers (5):** scenario-prompts/92-flower-farmer.md, scenario-prompts/94-high-input-flower-farmer.md, scenario-prompts/95-mixed-flower-oilseed-farmer.md, scenario-prompts/97-flower-value-added-farmer.md, scenario-prompts/98-flower-seasonal-labor-farmer.md
- **Mixed & multi-enterprise (19):** scenario-prompts/04-solo-diy-farmer.md, scenario-prompts/06-honey-farmer.md, scenario-prompts/09-certified-organic-ecosystem-farmer.md, scenario-prompts/11-land-expansion-leasing-farmer.md, scenario-prompts/14-aquaculture-fish-pond-farmer.md, scenario-prompts/19-integrated-two-enterprise-farmer.md, scenario-prompts/46-worker-safety-ppe-farmer.md, scenario-prompts/80-flex-crop-share-farmer.md, scenario-prompts/100-pollination-service-apiary-farmer.md, scenario-prompts/101-ecosystem-credit-stacking-farmer.md, scenario-prompts/104-metered-export-outage-lien-farmer.md, scenario-prompts/105-three-enterprise-shared-capacity-farmer.md, scenario-prompts/106-apiary-orchard-pollination-grade-farmer.md, scenario-prompts/109-npc-competitor-benchmark-farmer.md, scenario-prompts/110-paid-information-portfolio-farmer.md, scenario-prompts/111-specialist-consultant-second-opinion-farmer.md, scenario-prompts/112-neighbour-standing-complaint-farmer.md, scenario-prompts/119-supplier-standing-shock-hedger-farmer.md, scenario-prompts/121-fsa-insolvency-recovery-farmer.md

## Shared gaps

- **Published but unread.** The wire already carries the enterprise truth and no client module reads it: `welfareBand` (50), `flowerCutting`/`vaseLifeDaysRemaining` (92), `speciesChoreView` and predation fields (76), the `valueAdded` slice (97), `desks.ponds` (14). Several slices are typed `unknown` in `protocol.ts`, so no `*-plan.ts` reader can exist.
- **Verbs stranded in specialist tools.** Colostrum, dry-off, calving assist, dispose, sync/ET, routine procedures and beneficial release have engine handlers but no `GameActionDefinition`, so Guided Farm can never offer them (67, 68, 70, 61, 100).
- **Optional args hidden behind "Expert: extra arguments (JSON)".** `deriveInputs` drops optional properties, so combine settings (32), planter settings (57), lime tons/acre (58), the traffic override (59) and manure incorporation fields (52) are only reachable as raw JSON.
- **Record dumps instead of workspaces.** The herd tabs and several desks render linked records with no countdown, cause, or next enabling action (48, 69, 74, 37); the History tab exposes every field of every record.
- **The sale gate is withdrawal-only.** Standstill, quarantine, movement certificate, traceability and buyer test are invisible; refusal codes have no `language.ts` entry (74, 72, 37), so a blocked sale reads as a bug.
- **No per-enterprise reconciliation.** The recap has no per-field or per-enterprise P&L, no cost stack and no estimate-versus-settled split (03, 92, 98, 23), so a persona cannot tell "the enterprise works" from "it made money".
- **Confirm drops the preview.** The manure wizard previews setbacks and winter risk then submits four fields (52); the milk strip shows litres but no SCC/component price, so an estimate reads as settled (71).
- **Domain codes fall through to the generic humanizer.** `COOLING_REQUIRED`, `FLOWER_BUNCH_ONLY`, `STANDSTILL_BLOCK` and `COPPER_TOXICITY` (reported as `OK`) all land in `explainCode` (92, 95, 74, 75).

## Shared foundations (build once)

- **Typed desk slices.** Replace `unknown` slices and add bounded `flower`, `herdDetail`, `capacity`, `ponds` and `herdWork.sessions` views in `src/_elysia/app/src/protocol.ts` and `sessions/observation.ts`, capped per farm, so desks read typed data instead of raw records.
- **One ordered sale gate.** A `SaleGateView` (withdrawal, quarantine, standstill, certificate, traceability, buyer test) plus one `SaleGateBanner` component used by livestock, milk, flower, grain and cull sales, each block carrying a remedy link.
- **One care-verb pattern.** Catalog definition + preview `details` + skill badge/training route + follow-up card, reused for calving, farrowing, procedures, disposal and breeding protocols instead of five bespoke dialogs.
- **One field-card primitive.** A per-field card fed by `FieldObservation` (pH and lime age, moisture/WFPS, population, pest pressure, drainage, trafficability) read by the Crop, Water and Pest desks instead of one-off chips.
- **One workspace tab shell.** List + selected detail + "next enabling action" footer + estimate/settled labels, replacing record lists in `animals-desk.tsx`, `storage-desk.tsx` and `pest-desk.tsx`.
- **A domain language pack.** Glossary entries and `language.ts` mappings for every enterprise code, plus units and non-colour status icons used everywhere.

## Plan of attack

Each item states what every persona in its cluster needs from the Guided Farm; ids in `serves` map to the covered list above.

**Phase 1 - Shared foundations and safety gates (P0)**

First step: herd workspace shell over `HerdObservation` plus the ordered sale gate, then the field card over `FieldObservation`.

- **[L] Herd workspace + ordered sale gate + manure tab.** Species header (stage counts, tank, feed days, manure days, withdrawal, standstill), tabs Home/Feed/Health/Breeding/Care/Sell/History, the ordered sale-gate panel, and a Manure tab with application map/setback rings, compost workflow, penalty row and a confirm that keeps every previewed check. Serves: 02-cow, 12-sheep, 13-swine, 01-chicken, 37-food-safety, 52-manure, 72-dairy-cull, 74-movement (8).
- **[L] Field card + season workspace + rotation board + soil programme.** Per-field card (pH with lime age and soil-class ceiling, moisture diamond with wait-or-go, population band, stand series, drainage state), a real multi-step season wizard, harvest panel with shrink/drying cost and bin passport, per-field P&L, rotation plan board with pre-plant acceptance preview, and a soil programme (cover-age/credit, MRTN band, N credit stack, timing card, mass balance, season trend). Serves: 03-crops, 22-regenerative, 28-planting-window, 29-nitrogen, 56-variety, 57-seedbed, 58-lime, 59-compaction, 89-rotation (9).
- **[L] Health Programme + minerals/copper card.** Today list, schedule calendar, diagnostic bands, vaccine inventory, cold-chain card (fridge temperature, excursion minutes, efficacy), coverage bars, quarantine card, vet account; plus mineral cover, deficiency flags with source and age, copper-risk band before a dose, 28-day withdrawal and a toxic-dose outcome that is never "OK". Serves: 48-preventive-health, 50-welfare, 66-BCS, 75-mineral-copper (4).
- **[L] Pest & beneficial board.** Field pest card (pressure versus threshold), scouting walk sheet with age/author/noise, threshold drawer with three drivers, spray decision dialog with label card, gate summary (blocked/warned/priced/not enforced), buffer map with zone picker, PHI/REI clock, seedbank drawer, wildlife tab with control catalogue/timeline/complaint card, and a beneficial release picker with active-release timeline and spray-conflict warning. Serves: 40-ipm, 41-weed, 61-beneficial, 62-vertebrate, 84-label (5).
- **[L] Apiary desk.** Hive cards (colony, queen, stores, health), bloom/forage strip, siting hazards, and a pollination board with offers, accept flow, reserved/free hive list, standing timeline, hive-credited count per block and a priced bloom-spray dialog. Serves: 06-honey, 100-pollination, 106-apiary-orchard (3).

**Phase 2 - Enterprise loops (P1)**

- **[L] Care, breeding & species screens.** Care card with curated verbs (colostrum, calving/farrowing assist, dry-off, dehorn/castrate/tag/hoof, dispose render/compost), each with preview, skill gate and follow-up; breeding board with gestation bar, loss-risk band, calving pen, newborn tray, sync/AI/ET protocol cards with AI countdown and EPD/pedigree mating plan; species screens - Sheep Flock (Wool/Pasture/Predation/FEC/shearing/guardian dog), Poultry Flock (brooder, litter, egg basket, range premium, lifecycle), Swine pen board (farrowing, four-part ration, welfare factors, processor slots, curing line). Serves: 47-breeding, 54-herd-work, 67-colostrum, 68-routine-procedures, 69-dead-stock, 70-advanced-repro, 76-species-chore, 90-conception-to-weaning (8).
- **[M] Feed, dairy & feedlot desk.** Bunk gauge, TMR builder with components and adequacy, water card (troughs, flow, temperature, frozen share, repair), growth curve, feed-hazard tab with active-lot card and refusal recovery; dairy milk ticket with SCC/fat/protein on the tank strip, component price preview, dry-off economics and settled-versus-estimate lines; feedlot pen view with target-weight gauge, bunk/heat readout and batch close-out. Serves: 49-ration, 71-milk-SCC, 77-feed-hazard, 103-feedlot (4).
- **[M] Grain, storage, harvest & machine desk.** Field dry-down card, dryer batch preview (accepted versus overflow), aeration panel with expected moisture/value change, bin strip with per-bin actions, prep drawer, outlet comparison, root harvest-quality card and sale ticket, forage windrow curing/pending lab/head-day budget; combine settings panel with levers and bounds, loss meter by cause (header/rotor/cracked/moisture), header card, operator skill card; per-field harvest board with cart chip, starvation badge, straw fate drawer and crew calendar grid. Serves: 23-forage, 24-root-crop, 31-drydown, 32-combine, 33-harvest-logistics, 42-bin-silo (6).
- **[M] Inputs, water, protected & perennial ops.** Supply header, order basket, refuge tracker and stewardship card; yard fuel gauge, machine burn list, tiered order dialog, delivery queue and shock board; water ops with charged-versus-delivered water, frost arm action, fertigation pairs, season reconciliation against the right, field drainage card, install design dialog, repair queue and outlet modes; Greenhouse card + Protected desk climate panel, transplant batch card and pack line; tabbed Block screen, profile comparison, orchard calendar, exit preview and season reconciliation; precision zone map, prescription flow and information-spend reconciliation. Serves: 07-greenhouse, 08-precision, 17-perennial, 27-irrigation, 63-tile-drainage, 64-seed-supply, 65-input-bulk, 102-transplant (8).
- **[L] Flower desk.** Stand card (bloom stage, cuts taken/expected, next window), cut panel (stems to bunches, grade band, labour, "stand stays open"), grading and cooler panel, florist channel panel (standing, window, accepted grades, capacity, estimate versus settled), shelf-life board; Workshop desk with lines panel, batch builder, packaging tag, lineage drawer and spoilage transition; structure/climate card and payback drawer; two-block board, inventory split, channel router and profit split; peak calendar, hire market, payroll/PPE/filing card and cost per cut. Serves: 92-flower, 94-high-input-flower, 95-mixed-flower-oilseed, 97-flower-value-added, 98-flower-seasonal-labor (5).
- **[L] Capacity board & competitor arena.** Enterprise lanes, shared-resource strip, contention dialog, settlement split table, loop board/flow diagram for integrated enterprises, scripted competitor view, relative-rank card, contention chip and route-around. Serves: 19-two-enterprise, 105-three-enterprise, 109-npc-competitor (3).
- **[M] Standing & supplier boards.** Neighbour standing card with drift-risk card before a pass, complaint/donation card, sale-block banner and standing-recovery path; supplier board with shock banner, hold card, advertised-versus-delivered quote and substitution picker. Serves: 112-neighbour-standing, 119-supplier-standing (2).
- **[M] Land & lease desk.** Parcel map, single standing header, expansion ledger, guided acquisition verbs, lease structure labels (fixed/flex/crop-share/grazing), terms comparison, notice calendar with window shading, share settlement sheet, pasture basis switch and installment rows. Serves: 11-land-expansion, 80-flex-crop-share (2).

**Phase 3 - Enterprise services and long tail (P2)**

- **[M] Credits & certification tabs.** Credits desk with claim map, evidence timeline, verification wizard, permanence ledger and payment receipt; certification premium-at-sale line, unified deadline wall, ecosystem clawback confirmation and "unreachable this run" warning. Serves: 09-organic, 101-ecosystem-credit (2).
- **[M] Advisor bench, info portfolio & solo owner desk.** Advisor bench with question composer, reply/compare card, contract review, union gate and advice ledger; info portfolio with before/after bands, freshness strip, decision ledger and trial-to-decision link; solo Day desk with owner card, no-hire rule, resume drawer, rest planner and owner-hours ledger. Serves: 04-solo-diy, 110-paid-information, 111-consultant (3).
- **[M] Power, FSA distress, safety & ponds desks.** Power desk with grid header, outage incident card, critical-load list, read-only export meter, lien chip and settlement receipt; distress/FSA card with trigger checklist, recovery range, terminal banner and one-time settlement confirmation; Safety desk with PPE store, heat card, bin-entry checklist, incident log and compliance calendar; Ponds card with water gauge, growth timeline and harvest card. Serves: 14-aquaculture, 46-worker-safety, 104-metered-export, 121-fsa-insolvency (4).

## Core dependencies

- Project engine state the UI needs but does not receive: `speciesDetail` into `HerdObservation` (76), varieties into `TurnContext` (56), feed hazard into `allAlerts` (77), standstill into `HerdDetailView` (74), flower `labourCents`/cost stack/headroom into `FlowerEnterpriseView` (92, 98) and settlement views derived from the engine settlement rather than generic records (121).
- Fix outcome semantics before the UI can teach them: a toxic copper dose must not return `code: OK` (75), and confirm paths must accept the fields the preview validated (52).
- Where the engine cannot answer, the item ships an honest unavailable state: dairy-only margin, pasture basis, burial disposal, transport welfare inputs, and the unreachable-this-run certification warning.
- Keep `redactSeeds` unchanged: every new slice publishes only what the observation already exposes, and demand caps stay published numbers rather than seeds (92).

## Quick wins

- Render `welfareBand` and its component breakdown on the herd tile (50).
- Make the pH gauge per field instead of first-reported-field farm-wide (58).
- Read `flowerCutting` and `vaseLifeDaysRemaining` into the stand and lot cards (92).
- Map `COPPER_TOXICITY`, `STANDSTILL_BLOCK` and the flower codes in `language.ts` and show them on the existing banners (75, 74, 92).

## Exit criteria

- Re-run the group's 76 prompts; each verdict must stay the same or improve, and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- A student can finish each persona's core task without reading JSON, a tool name or a raw engine slice.
- No enterprise promise is reachable only through the raw-arguments editor or a specialist tool name.
- Every sale action (livestock, milk, flower, grain, cull) shows the same ordered gate and names a remedy for each block.
- Every enterprise card shows a next enabling action plus an estimate or settled label; no domain code falls through to the generic humanizer.
