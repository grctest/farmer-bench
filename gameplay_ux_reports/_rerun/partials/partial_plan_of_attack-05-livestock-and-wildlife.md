# Partial plan of attack - Livestock, beneficials and wildlife

> Scope: the 18 partially-supported reports grouped because they share the Animals desk / Herd page, the Pest desk release and wildlife surfaces, and the species-specific projections that exist server-side but reach no component. Parent plan: `PLAN_OF_ATTACK.md`.

## Wave status (2026-12-13)

- **Delivered in the wave run** (per the wave report): complete herd projection, species module registry, pond/wildlife/beneficial cards, species verbs, shop species cards, herd standstill/withdrawal.
- **Still open in this area**: No area report is below Partially supported. Milk hold/fat/protein projection and the remaining Phase 2/3 herd, wildlife and beneficial `[L]` items are still open.
- **Verified state:** the ledger now reads 697 partially supported, 28 not supported, 13 needs core work, 0 fully supported, so this doc's remaining items are still live.

## Why these belong together

Every report here is a species or a field creature whose data already exists in the engine but whose dashboard face is a generic herd row, a generic record list or a specialist tool form. The same three roots repeat: `HerdDetailView` drops most of the herd observation, `desks.ponds`/`ecology.wildlife`/`apiary` are projected but unread, and the Pest desk shows releases and wildlife only as after-the-fact records. Fix the shared herd page and the shared wildlife/beneficial surface once, and 18 reports move together.

## Reports covered (18)

- Livestock species (10): `plan-prompt/animals-01-layer-hen.md`, `plan-prompt/animals-02-broiler.md`, `plan-prompt/animals-03-beef-cow-calf.md`, `plan-prompt/animals-04-feedlot-cattle.md`, `plan-prompt/animals-05-sheep.md`, `plan-prompt/animals-06-swine.md`, `plan-prompt/animals-07-dairy-cow.md`, `plan-prompt/animals-08-guardian-dog.md`, `plan-prompt/animals-09-honey-bees.md`, `plan-prompt/animals-10-fish-pond.md`
- Beneficials (3): `plan-prompt/beneficial-01-lady-beetle.md`, `plan-prompt/beneficial-02-lacewing.md`, `plan-prompt/beneficial-03-parasitic-wasp.md`
- Wildlife (5): `plan-prompt/wildlife-01-deer.md`, `plan-prompt/wildlife-02-goose.md`, `plan-prompt/wildlife-03-crow.md`, `plan-prompt/wildlife-04-vole.md`, `plan-prompt/wildlife-05-rabbit.md`

## Shared gaps

- **The herd page throws away the observation.** It reads only `herdSections` (`herd-plan.ts:128-235`) plus a few keys, and `HerdDetailView` (`observe.ts:1366-1382`) omits `eggLay`, `flock`, `standstill`, `mineral`, `nutrition` and `withdrawalClocks`. Examples: layer hen (no eggs/hen/day), swine (no standstill banner), dairy (no SCC/mastitis).
- **Species identity collapses to "species · head".** Map tiles (`farm-board.tsx:237-288`), Holdings (`holdings-card.tsx:47-62`) and `selected-entity.tsx:28-37` show a dairy cow, a guardian dog and a hen flock identically; the dog even gets a Sell action.
- **One fixed tab set for every species.** `HERD_TABS` (`animals-desk.tsx:517-548`) keeps Breeding for poultry and has no Eggs, Lifecycle, Milking, Wool, Batch or Litter tab.
- **Projections exist, nothing renders them.** `desks.ponds` (`protocol.ts:951`), `desks.ecology.wildlife` (`protocol.ts:945-948`), `desks.apiary` (`protocol.ts:936`), `parlourCrew` (`observe-views.ts:4687-4709`) and the predation readout (`predation.ts:460-495`) have zero `_astro` readers (fish pond, wildlife 1-5, honey bees, dairy, guardian dog).
- **Wildlife is a record list, not a species card.** The Pest desk (`pest-desk.tsx:625-670`) has no season wheel, threshold card, damage card, control catalogue before purchase, habituation ladder, removal path or staleness chip - the same eight gaps in all five wildlife reports.
- **Beneficial knowledge never reaches the client.** `BENEFICIAL_PROFILES` (`beneficials.ts:24-57`) is not in `DeskViews`, and `release_beneficials` is a specialist form with a free-text `beneficialId` (`field-work.ts:1732-1738`), so target chips, per-acre total, cap and duration cannot be shown (lady beetle, lacewing, wasp).
- **Generic feed/sell forms hide species economics.** Ration completeness, cull quotes, grade schedules, market weight and caps are engine-side only (broiler, beef, sheep, swine, dog).
- **AI cockpit animal visibility is a bucket.** `decision-trace.ts:25-41` shows a domain group of tool names with error counts; none of the 18 reports can show a per-decision reason, state delta or rejected-call code for a species, a release or a wildlife control.
- **No teaching chain for any of these species.** `suggestions.ts` has no wildlife or apiary branch and `tutorial.ts:70-107` has only "Tend an animal", so the first successful loop for a dog, a release or a deer control is untaught.
- **Empty states teach nothing.** The herd board has no brooder, pond or apiary empty state with cost and restart path (`animals-desk.tsx:934-935`), and the wildlife desk has no "scout to start a season log" card.
- **Autonomy is unlabelled.** No surface distinguishes a model-chosen milking, dog walk, bee treatment or stocking from a player one (dairy, dog, bees, pond), so the AI cockpit cannot show what it decided.

## Shared foundations (build once)

- **Herd projection completeness.** Extend `HerdDetailView` (`observe.ts:1366-1382`) with the already-observed fields and type `TurnContext.herds` (`protocol.ts:1200`, currently `readonly unknown[]`). Serves 01-07 with one change. Publish `poultryNextActions` too, so "next step" chips never re-derive engine logic.
- **Species module registry.** One data-driven descriptor per species in `animals-desk.tsx` + `herd-plan.ts`: header facts, tabs, lifecycle strip, warning set, empty state. New species become a module, not a fork. Serves all 10 livestock reports.
- **Render-what-is-published pass.** Wire `desks.ponds`, `desks.ecology.wildlife`, `desks.apiary`, `parlourCrew` and `PredationRiskView` into the Animals and Pest desks before adding any new projection. Serves 07, 08, 09, 10, 14-18.
- **One Pest desk home for releases and wildlife.** Extend the existing release and wildlife cards (`pest-desk.tsx:573-670`; `pest-plan.ts:451-580`) rather than adding a second panel per species; species cards are rows in one table, not new panels.
- **One verb list.** Add the missing species verbs to `action-catalog.ts` (`perform_species_chore`, dry-off, apiary verbs, `release_beneficials`) so Guided Farm and Manual share the same actions.
- **One honest-numbers rule.** Where the engine does less than the prompt assumes, the UI states the engine's number and the reason; it never reconstructs a nicer value client-side.

## Plan of attack

- **Phase 1 - One herd page, many species (P0):**
  - `[M] Complete the herd projection` - publish `eggLay`, `flock`, `standstill`, `mineral`, `nutrition`, `withdrawalClocks` and `poultryBatches`; type `herds`. Serves: animals-01, 02, 03, 05, 06, 07.
  - `[M] Species-aware herd tabs` - a registry adding Eggs + Lifecycle (poultry), Milking (dairy), Wool (sheep), Batch (broiler/feedlot), Litter (swine). Serves: animals-01, 02, 05, 06, 07.
  - `[S] Standstill + withdrawal banner` - persistent header card naming cause, radius, days left and the treatment behind each clock. Serves: animals-01, 06, 07.
  - `[M] Herd lifecycle strip` - batch/phase/breeding timeline with year-index-safe countdowns (fix `herd-plan.ts:260-266`). Serves: animals-01, 02, 03, 04, 05, 06.
  - `[S] Shop Animals tab as species cards` - per-head price, housing options, cap and a bees redirect (`shop-dialog.tsx:114-123`). Serves: animals-01, 08, 09.
- **Phase 2 - Species depth (P1):**
  - `[M] Dairy Milk room 2.0` - thermometer with 3/4/9 °C marks and dump threshold, milking card from `parlourCrew`, milk-check card with grade/components/docks, dry-off verb. Serves: animals-07.
  - `[M] Wool + small-ruminant card` - wool clip grade, fleece age, copper band warning, FAMACHA rows, flystrike banner. Serves: animals-05.
  - `[M] Swine maternity card` - four-slot ration, sow calendar, litter cards, ventilation row. Serves: animals-06.
  - `[M] Beef/feedlot finish card` - phase strip, days-on-feed clock, finish curve, grade forecast, sell-now vs hold compare. Serves: animals-03, 04.
  - `[M] Working-dog identity + predation panel` - no-Sell guard, retire flow with disposal cost, protection readout, herd picker, walk chore. Serves: animals-08.
  - `[M] Apiary card + hive grid` - hives, queens, stores, mite clock, winter bar, pollination chip in the Animals desk. Serves: animals-09.
  - `[M] Pond card` - water gauge, season band, readiness meter, grade forecast, harvest work-order link. Serves: animals-10.
  - `[M] Grazing + heat tab` - THI/heat-danger row, pasture link, paddock rest for sheep, grazing view for cow-calf and dairy. Serves: animals-03, 05, 07.
  - `[S] Herd-linked manure and crew chores` - manure tab deep-links from the herd, chore coverage (vet, shearing, milking, dog walk) in the crew panel. Serves: animals-01, 03, 05, 06, 07, 08.
- **Phase 3 - Releases and wildlife (P1-P2):**
  - `[M] Beneficial release planner` - project the profiles; species picker with target chips and a coverage matrix, per-acre x acres total, cap meter, expiry reminder, wasp-vs-lacewing strip, plain-language codes. Serves: beneficial-01, 02, 03.
  - `[L] Wildlife desk + field wildlife chip` - species cards (deer, goose, crow, vole, rabbit) with season wheel, threshold card, damage card, control catalogue, habituation ladder, staleness chip, glossary and suggestion branch; where the engine does less than the prompt assumes (see Core dependencies) the card states the engine number and reason honestly. Serves: wildlife-01, 02, 03, 04, 05.
  - `[S] Species teaching anchors` - one suggestion branch and one tutorial step each for the dog walk, a beneficial release, a deer scout, an apiary mite check and the pond harvest; glossary chips for threshold, habituation and standstill. Serves: animals-08, 09, 10, beneficial-01, wildlife-01.
  - `[S] AI decision summary for species, releases and wildlife` - per-decision line with the chosen species or control, cost, target check, autonomy badge (player vs model) and rejected-call code in plain words. Serves: animals-01, 07, 08, beneficial-03, wildlife-03.

## Core dependencies

- No `remove_wildlife_control` exists: the Remove button ships disabled with "removal is not available yet".
- Installed controls persist only id and install day (`wildlife.ts:717-722`): efficacy/days-left/habituation columns show "not reported" until the projection carries them.
- Vole pressure decays to zero 120 days after the day-30 peak (`wildlife.ts:223-228`): the wheel shows the real curve, and winter control stays labelled "no modelled pressure".
- Rabbit has only repellent; the deer fence targets deer alone (`wildlife.ts:97-123`): the "fence the edge" decision is unavailable with a stated reason.
- Crow stand-thinning is not modelled (plant count is never reduced): the card says "yield effect only".
- Deer cap is 18% in the engine (`wildlife.ts:150-157`), not the prompt's 40%: show 18%.
- Apiary mite threshold day is `null` (`observe-views.ts:3813-3822`): the mite clock shows the band, not a day-190 marker.
- The bulk tank is farm-wide (`bulkTankObservation`): per-herd attribution is unavailable until the tank is split.
- The pond projection drops season/water/oxygen/disease (`observe-views.ts:4719-4734` vs `animal-enterprises.ts:375-420`): extend it before the pond card ships.
- The sell tool returns no guardian-specific refusal today: until a refusal code exists, the UI filters dogs from the sell target list and logs the attempt without changing state.

## Quick wins

- Shop Animals tab as species cards with prices and the bees redirect (S).
- Standstill banner on the herd header (S).
- Wildlife staleness chip on the field card, with install disabled on stale data (S).
- Beneficial cap meter and plain-language `DUPLICATE_RELEASE`/`RECORD_CAP_EXCEEDED` copy (S).
- Fix the calving countdown year-index bug (`herd-plan.ts:260-266`, mirroring the dairy guard at `dairy-desk.tsx:97-103`) so the cow-calf timeline is correct before any new card rides it (S).

## Exit criteria

- Re-run the group's 18 prompts; each verdict stays the same or improves, and the ledger is regenerated with `python3 gameplay_ux_reports/_rerun/rebuild_ledger.py`.
- Every species herd shows a species header with its own facts (eggs, milk, wool, batch phase) and no field is dropped by `HerdDetailView`; the calving countdown is correct across a year boundary.
- Every wildlife card shows pressure, season, threshold and damage with the engine's cap, and a stale observation blocks install.
- A beneficial release can be planned with target chips, per-acre total and a cap meter without opening a raw specialist form.
- No guardian dog is offered a Sell button anywhere; retiring it states the disposal cost and the herds that lose protection.
- Apiary and pond enterprises each have a card with a real number on it (hive stores, pond water delivered vs required), not a specialist form.
