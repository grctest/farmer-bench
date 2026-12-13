# Core proposal 04 - Livestock and wildlife

> Theme: animals, their health, their housing and what eats them. Modules:
> `livestock-husbandry`, `livestock-health`, `housing-grazing`, `predation`, `wildlife`.
> Source: [`gameplay_ux_reports/CORE_BACKLOG.json`](../gameplay_ux_reports/CORE_BACKLOG.json).
> Items: 67 clusters.

## 1. Why this theme

The livestock reports read like a tour of a real production system: milk yield and SCC,
mastitis, flystrike and parasites, HPAI holds, drug withdrawal and residue lineage, genetics,
pollination, grazing. Nearly all of it already exists in the engine - the reports' core
dependency bullets say so - but the *player-facing state* is thin: `TurnContext.herds` still
collapses every herd to a handful of fields in the farm board, and several lifecycle verbs
(incubate, molt, cull, pickup scheduling) are reachable only as specialist tools. The
proposals here are about making the animal's state and the vet's rules visible and coherent,
not about inventing biology.

## 2. Where this sits today

- Herd state is rich (`engine/state/herd-state.ts#HerdState`): health, feed, product units,
  bedding, heat danger, welfare, breeding, calving due, withdrawal and more are observed.
- Livestock health, disease, genetics, nutrition, processing and welfare each have engine
  modules (`engine/livestock-*.ts`), and a veterinary treatment model exists.
- Drug pharmacology, withdrawal math, residue detection and lot lineage are engine-owned
  (B180).
- HPAI and other compliance holds are engine rules surfaced as events (B027, B052).
- Grazing and pasture state come from the land and livestock systems; the pasture view
  exists.
- Predation is modelled by the environmental systems with a risk formula, and dog protection
  has a measured magnitude (B054).

## 3. Proposals

### P-04-1 A typed herd detail projection `[exposure]`

**Backlog items:** B078, B087, B071, B075, B325, B280, B113, B226.

**Today:** the full herd observation is dropped by the view-model; the farm board shows a
label and a head count.

**Change:** add `HerdDetailView` to the wire (the same fields the engine already observes:
health %, feed reserve, product units, bedding dryness, heat danger, welfare band, breeding
state, calving due, withdrawal, capacity) and split it into `desks.animals`. The animals desk
renders a per-herd header plus tabs (Home, Feed, Health, Products, Lifecycle, Sell, History) as
proposed by the layer-hen report.

**Acceptance:** every field in `HerdDetailView` exists in `HerdObservation`; no engine type is
imported into the wire; a test asserts the projection survives redaction.

### P-04-2 Treatment, withdrawal and residue lineage are one chain `[state]`

**Backlog items:** B180, B146, B052, B181, B044, B411.

**Today:** treatment, withdrawal, residue detection and lot lineage are engine-owned; the UI
explains a withdrawal block only after the fact (`WITHDRAWAL_ACTIVE`).

**Change:**

1. Project the active withdrawal clock per herd/product with the treatment that caused it.
2. Disable sell surfaces while withdrawal is active and state the days remaining (the layer-hen
   report's acceptance criterion).
3. Show residue-test results and lineage on the lot passport (theme 05 already has the panel).

**Acceptance:** a treated animal cannot be sold in a test; the sell surface is disabled with
the cause and countdown; after withdrawal it re-enables with no other change.

### P-04-3 Lifecycle verbs are guided, not specialist-only `[exposure]`

**Backlog items:** B334, B070, B076, B085.

**Today:** `manage_poultry` (incubate, place chicks, molt, cull) and pickup scheduling exist only
as specialist tools or not at all; a pickup-scheduling verb and dump action may be missing in
the engine (B334).

**Change:** add guided actions for the lifecycle verbs the engine already supports, and for the
missing ones either add the engine verb or show an honest unavailable state. Milking, feeding and
product collection get adequacy meters rather than raw form fields.

**Acceptance:** each guided verb maps to a real tool in a test; unavailable verbs are labelled as
such and never open a dead dialog.

### P-04-4 Genetics and reproduction: direction, not promises `[exposure]`

**Backlog items:** B037, B103.

**Today:** EPD effects on offspring are engine rules; the UI may only visualize direction.
Certification carryover across runs is a runner/persistence decision.

**Change:** show genetic direction arrows with the breeding decision, and show carryover only
when it exists, saying plainly when it does not.

**Acceptance:** no numeric EPD promise is shown that the engine cannot settle; carryover copy
matches persisted state.

### P-04-5 Predation: the measured effect, never the formula `[state]`

**Backlog items:** B029, B054, B055, B492, B109, B490, B700, B1034.

**Today:** predation risk and dog protection are engine math; pasture assignment refusal and
theft uplift from fence condition are engine-owned; breakout and predation outcomes need a
recovery path.

**Change:** the predation card shows the current risk band, the protection in place and its
measured effect on the band (before/after if the player adds protection), plus a recovery path
after a predation event. Pasture condition is read from the environment, never recomputed.

**Acceptance:** the risk band changes only through engine values in a test; a predation event
produces a recoverable state, not a dead end.

### P-04-6 Wildlife damage settles into lots `[exposure]`

**Backlog items:** B779, B784, B787, B790.

**Today:** observation noise/expiry, crop damage settlement and stand-loss are engine rules.

**Change:** project the damage settlement into the harvest summary (theme 02) and show the
observation's age and confidence instead of a false precision.

**Acceptance:** the same damage number appears in the lot and in the harvest summary.

## 4. Full item inventory

All 67 items.

## 5. Cross-theme dependencies

- Lot passport and storage (theme 05).
- Harvest summary and explain block (theme 02).
- Veterinary costs and standing (themes 01 and 03).
- Compliance holds (theme 07).

## 6. Risks

| Risk | Mitigation |
|---|---|
| Herd detail exposes hidden state | Project only what `HerdObservation` already publishes; keep redaction |
| Withdrawal blocking hides a legitimate sale | Show the countdown and the enabling action; test the re-enable path |
| Predation recovery path creates an exploit | Recovery uses the engine's own state transition; no free restock |

## 7. Owner questions

1. Should hens be named individuals or an aggregate? (Proposal: aggregate - culling and
   accounting stay honest; naming is a later cosmetic layer.)
2. Is pickup scheduling a new engine verb or a UI over existing work orders? (Proposal: UI over
   work orders if possible.)
3. Should certification carry into a later run? (Proposal: only if persisted; otherwise say no.)

| Item | Module | Sub-type | Conf | Reports | Bullet |
|---|---|---|---|---|---|
| B1034 | housing-grazing | rules-model | medium | 1 (49-machinery-auction-farmer) | Hammer formation from book, condition, hours, age and seeded noise is engine logic; the UI shows an estimate range. |
| B109 | housing-grazing | rules-model | high | 1 (certification-04-grass-fed) | Pasture and grazing state come from the engine's land and livestock systems; the UI reads the existing pasture view rather than inventing one. |
| B490 | housing-grazing | tool-contract | medium | 1 (infra-05-fence) | Pasture-assignment refusal and theft uplift from fence condition are engine-owned. |
| B700 | housing-grazing | rules-model | medium | 1 (program-07-grazing-disaster-aid) | Pasture condition is derived from the environmental systems; the UI shows what they publish. |
| B044 | livestock-health | rules-model | high | 1 (animals-05-sheep) | Flystrike, parasite and heat probabilities come from engine disease and weather models. |
| B052 | livestock-health | compliance | medium | 1 (animals-07-dairy-cow) | HPAI hold and withdrawal durations are engine compliance rules. |
| B076 | livestock-health | rules-model | medium | 1 (automation-04-ventilation-controller) | The +0.5 health effect, condition decay and power gating are engine rules. |
| B100 | livestock-health | settlement-nav | medium | 1 (beneficial-04-predatory-mite) | Disease-pressure modelling, suppression and harvest settlement are core-owned; the UI presents the provisional band and observed severity. |
| B1019 | livestock-health | compliance | high | 1 (45-cull-cow-sale-farmer) | Standstill and withdrawal rules come from the herd-health and compliance systems. |
| B1027 | livestock-health | rules-model | high | 1 (47-deadstock-versus-cull-farmer) | Disease-control movement restrictions come from the herd-health system. |
| B146 | livestock-health | rules-model | high | 1 (contractors-10-veterinarian) | Disease progression, treatment efficacy, reproduction and the accuracy/bias reply model are engine-owned. The UX asks only that the results and the advice-versus-procedure split are visible. |
| B149 | livestock-health | rules-model | medium | 1 (contractors-11-crop-consultant-agronomist) | Crop-pest dynamics, nutrient response, advice accuracy/bias and the effect of a treatment are engine-owned; the UX only makes them visible. |
| B164 | livestock-health | rules-model | medium | 1 (contractors-16-beekeeper-pollination-contract) | Pollination yield math, colony health, apiary seams and bloom estimation from GDD are engine-owned; the UX makes their state legible. |
| B180 | livestock-health | persistence-lineage | medium | 1 (contractors-21-food-safety-residue-lab) | Drug pharmacology, withdrawal-period math, residue detection and lot lineage are engine-owned; the UX presents their state and gates. |
| B181 | livestock-health | rules-model | high | 1 (contractors-21-food-safety-residue-lab) | The full veterinary treatment model is the vet's surface; this prompt only reads its records. |
| B206 | livestock-health | rules-model | medium | 1 (crops-02-corn-early) | The disease and yield model that turns hybrid ratings into bushels. |
| B216 | livestock-health | rules-model | medium | 1 (crops-04-winter-wheat) | The Fusarium/DON disease model and straw byproduct registration. |
| B220 | livestock-health | rules-model | medium | 1 (crops-05-oats) | The small-grain disease and frost model. |
| B243 | livestock-health | rules-model | medium | 1 (crops-11-barley) | Fusarium/DON disease pressure and the 48 lb/bu grain profile. |
| B411 | livestock-health | rules-model | medium | 1 (equipment-38-greenhouse) | Climate progression, disease math and pest pressure live in the engine. |
| B412 | livestock-health | rules-model | medium | 1 (equipment-38-greenhouse) | A cold-night degree-hour term may not match the published disease factor; the UI must show the value the engine produces. |
| B437 | livestock-health | rules-model | medium | 1 (finance-05-futures-position) | The payable treatment of losses beyond margin must be readable in the obligations view. |
| B542 | livestock-health | rules-model | medium | 1 (input-06-biologicals) | If the engine has no seed-treatment hook in planting, adding it is core work; the UI must not pretend the treatment was applied. |
| B555 | livestock-health | rules-model | medium | 1 (input-11-mineral-mix-species-safety) | Copper composition, the toxicity model, withdrawal days and the sale gate are engine-owned. |
| B556 | livestock-health | rules-model | medium | 1 (input-11-mineral-mix-species-safety) | Whether an override is allowed at all, and what it requires, is an engine rule; the UI must not invent a vet stamp the engine does not check. |
| B661 | livestock-health | settlement-nav | medium | 1 (pest-07-potato-provisional-diseases) | Whether PVY and blackleg get live pressure, treatment and settlement paths. |
| B662 | livestock-health | rules-model | medium | 1 (pest-07-potato-provisional-diseases) | First-match ordering among potato diseases. |
| B814 | livestock-health | rules-model | high | 1 (workers-08-stockperson) | Diagnostic models, parasite dynamics, disease transmission, skill floors and treatment effects live in the engine. The UX presents readings and consequences. |
| B941 | livestock-health | rules-model | high | 1 (20-honey-grade-buyer-bands-farmer) | Hive health and treatment withdrawal timing come from the apiary systems; the sale UI only reflects them. |
| B991 | livestock-health | rules-model | medium | 1 (37-coop-patronage-farmer) | Tax treatment of the cash half is a finance-system rule the UI merely labels. |
| B037 | livestock-husbandry | rules-model | low | 1 (animals-03-beef-cow-calf) | Genetics/EPD effects on offspring are engine rules; the UI only visualizes their direction. |
| B070 | livestock-husbandry | rules-model | medium | 1 (automation-02-robotic-milker) | The exact `set_milking` effect, condition decay and power gating are engine rules. |
| B071 | livestock-husbandry | rules-model | high | 1 (automation-02-robotic-milker) | Milk production, tank temperature and mastitis come from the dairy system. |
| B075 | livestock-husbandry | rules-model | high | 1 (automation-03-auto-scraper) | Herd manure production and nutrient content come from the livestock and nutrient systems. |
| B078 | livestock-husbandry | rules-model | high | 1 (automation-04-ventilation-controller) | Herd health and welfare are livestock engine state. |
| B087 | livestock-husbandry | rules-model | high | 1 (automation-07-egg-collector) | Flock production, health and withdrawal come from the livestock system. |
| B1011 | livestock-husbandry | rules-model | medium | 1 (43-live-animal-auction-farmer) | Shrink and yardage rates, and transport welfare rules, come from the livestock/logistics systems. |
| B1025 | livestock-husbandry | rules-model | high | 1 (46-calf-piglet-product-farmer) | Breeding and weaning ages come from the herd model. |
| B1028 | livestock-husbandry | rules-model | medium | 1 (47-deadstock-versus-cull-farmer) | Cull pricing and gates come from the livestock engine. |
| B103 | livestock-husbandry | persistence-lineage | medium | 1 (certification-01-organic) | Whether certification carries into a later run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not. |
| B1059 | livestock-husbandry | rules-model | medium | 1 (55-biogas-revenue-farmer) | Manure production and digestate nutrient content come from the herd/environmental systems. |
| B1126 | livestock-husbandry | rules-model | medium | 1 (72-deferred-payment-fee-farmer) | Buyer default markers are an engine/market rule; the UX shows risk only when the state supports it. |
| B113 | livestock-husbandry | rules-model | medium | 1 (certification-06-pollinator-friendly) | Hive health and pollination yield effects are engine mechanics; the UI links to them but does not promise a yield increase from the badge alone. |
| B226 | livestock-husbandry | rules-model | medium | 1 (crops-07-sunflower) | The pollination boost model and hive-density response. |
| B259 | livestock-husbandry | rules-model | medium | 1 (crops-15-cover-mix) | Grazing needs herd interaction; a no-herd persona cannot use it. |
| B280 | livestock-husbandry | rules-model | medium | 1 (energy-03-biogas-digester) | Herd head count, digestate inventory and soil application must be server-side state. |
| B300 | livestock-husbandry | rules-model | medium | 1 (equipment-04-self-propelled-sprayer) | Drift tolerance and bee-hazard conditions are server-side checks. |
| B325 | livestock-husbandry | rules-model | high | 1 (equipment-11-tmr-mixer) | The exact milk-yield, SCC and herd-health response to a ration, feed digestibility and per-component nutrient math are engine-owned. |
| B334 | livestock-husbandry | tool-contract | medium | 1 (equipment-13-bulk-milk-tank) | A dedicated pickup-scheduling verb and a player-initiated dump action must exist in the engine before the UI can offer them; today milk settles through sale tools. |
| B408 | livestock-husbandry | tool-contract | medium | 1 (equipment-37-fuel-tank-and-water-system) | Fuel burn, freeze fraction and animal refusal math live in the engine. |
| B551 | livestock-husbandry | rules-model | medium | 1 (input-10-tmr-ration) | Species ration requirements, the component list, completeness evaluation, gain and milk response and the switch penalty are engine-owned. |
| B688 | livestock-husbandry | persistence-lineage | medium | 1 (program-03-eco-carbon-cover) | Whether a contract carries across a run or season is a runner/persistence decision; the UI shows carryover when it exists and says so when it does not. |
| B705 | livestock-husbandry | rules-model | high | 1 (seams-03-manure-digester-power-nutrient) | Herd head count and manure volumes come from the livestock system; field nutrient levels come from the soil system. |
| B806 | livestock-husbandry | rules-model | medium | 1 (workers-05-livestock-worker) | The exact herd-health effect of each chore is engine-driven; the UX surfaces the outcome and the contributing chores. |
| B869 | livestock-husbandry | settlement-nav | medium | 1 (02-report-day-announcement-farmer) | The finance path that turns a changed close into cash or receivables when the player sells. |
| B873 | livestock-husbandry | rules-model | high | 1 (03-cash-bid-weight-advice-farmer) | Live animal weights and herd state that anchor the advice; the UI must read them rather than accept a typed weight. |
| B933 | livestock-husbandry | rules-model | high | 1 (18-milk-components-scc-farmer) | Herd-health and milk-production models that set components and SCC. |
| B937 | livestock-husbandry | rules-model | medium | 1 (19-egg-shell-quality-farmer) | Poultry production, health and housing models that set shell quality. |
| B952 | livestock-husbandry | rules-model | medium | 1 (24-welfare-premium-farmer) | Care-action costs and effects are livestock-system rules. |
| B029 | predation | rules-model | medium | 1 (animals-01-layer-hen) | Predation modelling and pasture state come from the environmental systems. |
| B054 | predation | rules-model | medium | 1 (animals-08-guardian-dog) | The predation-risk formula and the magnitude of dog protection are engine rules; the UI shows the measured effect, not the formula. |
| B055 | predation | rules-model | high | 1 (animals-08-guardian-dog) | Wildlife pressure, predator presence and landscape siting come from environmental systems. |
| B492 | predation | rules-model | medium | 1 (infra-05-fence) | Breakout and predation outcomes need engine state and a recovery path. |
| B779 | wildlife | rules-model | low | 1 (wildlife-01-deer) | Observation noise and expiry are engine rules; the UI shows age and confidence. |
| B784 | wildlife | settlement-nav | low | 1 (wildlife-02-goose) | Crop damage reaching the lot is engine settlement. |
| B787 | wildlife | settlement-nav | low | 1 (wildlife-03-crow) | Stand-loss and lot-quality settlement are engine rules. |
| B790 | wildlife | settlement-nav | low | 1 (wildlife-05-rabbit) | Crop and lot damage settlement are engine rules. |
