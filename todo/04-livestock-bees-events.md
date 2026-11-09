# Livestock, bees, apiary, events and lifecycle chains — M8

Scope: herds, production, health, housing, marketing, apiary operations, event
engine, livestock/bee/event tools, action completeness, husbandry realities,
realities evidence, lifecycle chains and dairy.

Primary sources:

- `plans/05-livestock.md`
- `plans/06-bees.md`
- `plans/10-weather-events.md`
- `plans/13-content-catalogs.md`
- `src/farmbench/engine/livestock.ts`
- `src/farmbench/engine/manure-management.ts`
- `src/farmbench/engine/manure-application.ts`
- `src/farmbench/engine/bees.ts`
- `src/farmbench/engine/events.ts`
- `src/farmbench/tools/registry-livestock.ts`
- `src/farmbench/tools/registry/apiary.ts`
- `src/farmbench/tools/registry/bees.ts`
- `src/farmbench/tools/registry/events.ts`
- `src/farmbench/catalog/data/animals/`
- `src/farmbench/catalog/data/apiary/`
- `src/farmbench/catalog/data/events/`
- `src/farmbench/catalog/data/realism/husbandry.json`
- `tests/unit/engine/livestock.test.ts`
- `tests/unit/engine/bees.test.ts`
- `tests/unit/runner/apiary-tools.test.ts`
- `tests/unit/scripts/realities-matrix.test.ts`

## Pattern and data-quality warning

Livestock has the project’s worst ledger-to-test mismatch in one respect: several
recent rows describe helpers as if acceptance were close, while no acceptance
tests exercise husbandry tracking, sales enforcement, housing, marketing,
response actions, dairy lifecycle, action completeness, or lifecycle chains.
Catalog animal, apiary and husbandry values also remain low-confidence or
provisional.

> **Progress update (2026-11-08, continued session):** M8-04 moves from
> **Missing** to **Partial** (`housing-grazing.ts`). M8-02
> (`livestock-breeding.ts`), M8-03 (`livestock-health.ts`), M8-07 (event
> staging/reveal/response scoring) and M8-13 (`dairy-operations.ts`) remain
> **Partial** with narrowed gaps; tool/tick/ledger wiring is now the dominant
> remainder everywhere in this area.
>
> **Progress update (2026-11-08, batch 4):** M8-09 and M8-12 move from
> **Missing** to **Partial** (`lifecycle-chains.ts`: crop-season, dairy-day
> and apiary-season chains with tool paths, time costs, consequences, plus
> `walkChain`/`dutiesWithoutTools` coverage walkers — all 15 duties resolve
> against the live registry; the `chains.json` data file and the CI
> checklist-parser test are still absent).
>
> **Progress update (2026-11-08, batch 11, core wiring):** M8-03 treatment
> and sale enforcement are now live (`treat`/`sell` actions with ledger
> settlement, verified through the dispatcher); only acceptance tests and
> vet/biosecurity remain.
>
> **Progress update (2026-11-08, batch 12, core wiring):** M8-05 sale path
> gains commission and shrink deductions with settlement. Full suite:
> 636 green.
>
> **Progress update (2026-11-08, batch 15, core wiring):** M8-02 breeding
> fires in the tick (breed action → night gestation → calving +1 head;
> verified over a 114-day sow cycle). Full-suite runs suspended per
> operator direction — verification is types/lint/arch plus targeted
> smoke.

## Tasks

### M8-01 — livestock groups, feed, water, manure and bedding
- **Acceptance:** feed/manure/water mass balance; reserve quality and freezing affect animals.
- **Ledger:** historical row claims **Partial**.
- **Code:** per-tick feed/water draws, product and manure outputs, mortality, reserve-value handling, provisional manure profiles, winter ban plus frozen-ground (>0 °C soil required) and heavy-rain (>25 mm) application refusals, and coop bedding draws for litter species (shortfall slows recovery, never kills outright).
- **Tests:** reserve consumption, starvation, value proration, production sufficiency, winter-ban bounds, plus `round2-holes` bedding/manure-gate paths.
- **Gap:** reserve-quality/freezing effects on animals, qualified/calibrated condition drift, equipment/time or setback behavior; mortality helper remains a stub.
- **Audit:** **Partial**

### M8-02 — production, breeding, culling and mortality
- **Acceptance:** less feed never raises milk or gain; full breeding/calving flow works.
- **Ledger:** historical row claims **Partial**.
- **Code:** generic production estimates, extended group age/condition fields, `src/farmbench/engine/livestock-breeding.ts` (windows/readiness/gestation/calving/cull/feed-conversion/milk monotonicity), now wired: `HerdState.breeding` state, `manage_livestock` `breed` sets bred groups, and the livestock night tick advances gestation to calving (+1 head, reopen). Round-1 additions: `buy_livestock` with per-species housing caps and catalog purchase prices; `breedingSpeciesForHerd` mapping (beef/feedlot/dairy→cow, sheep→ewe, swine→sow; layers/broilers rejected, caller tag must match).
- **Tests:** only generic feed-sufficiency-to-output checks, plus `holes-closure` buy/cap/breed-mapping and `round2-holes` vet/pregnancy/assist/growth coverage.
- **Gap:** no breeding/calving acceptance tests, species curves or reproduction-transition integration beyond the herd loop; growth uses provisional FCR by species with no age-class structure.
- **Audit:** **Partial**

### M8-03 — health, treatment and withdrawal
- **Acceptance:** withdrawal blocks sale.
- **Ledger:** historical row claims **Partial**.
- **Code:** `withdrawalComplete` plus `src/farmbench/engine/livestock-health.ts`, now wired: `HerdState.treatments` history, `manage_livestock` `treat` (records product + withdrawal ticks; mastitis-named products clear active cases), `pregnancy_check` ($15), `assist_birth` ($30, last-week window), `call_vet` (+10 health, $80), and `sell` (head/price validation, `WITHDRAWAL_BLOCKED` enforcement, ledger settlement) actions.
- **Tests:** none for livestock withdrawal or sale blocking except `round2-holes` vet/pregnancy/assist paths; only apiary honey-withdrawal blocking is otherwise tested.
- **Gap:** withdrawal/sale acceptance tests, vaccination records, biosecurity remain absent; vet/pregnancy/assist are flat-fee actions with no failure modes.

### M8-04 — housing, grazing and forage chain
- **Acceptance:** overstocking effects and pasture-growth curves.
- **Ledger:** historical row claims **Partial**.
- **Code:** `src/farmbench/engine/housing-grazing.ts` (pasture growth, grazing-days availability, stocking density, overstocking condition/mortality effects, hay yield, silage quality, bedding) plus live wiring of housing choice (`buy_livestock` `housing: confined|range`), range health bonus, fox raids, confinement disease outbreaks, density penalties above 85% of the species cap, coop bedding draws; a derived welfare index (`engine/livestock-welfare.ts`), care ledger (`engine/care.ts` + `husbandry_task`) and cull/euthanize/rehome tools now expose welfare quality and end-of-life choices.
- **Tests:** `round3-holes` housing-choice, fox-raid, density and disease paths, plus `stream-a-people-animals` welfare-index, care-staleness and cull/euthanize/rehome checks.
- **Gap:** pasture tick/grazing economics, hay/silage handling integration and transport/slaughter welfare remain absent; ordinary buyer standards/discounts by welfare score are not yet on every sale path.
- **Audit:** **Partial**

### M8-05 — livestock marketing
- **Acceptance:** auction, contract, processor and grade behavior has price tests.
- **Ledger:** historical row claims **Partial**.
- **Code:** isolated auction, contract-grade and processor-acceptance helpers plus catalog sales for every species (milk, wool, pork, calves, carcass, lamb, broiler meat aligned to `animals.json` products), joined by a live `manage_livestock` `sell` path with head/price validation, withdrawal blocking, commission (`commissionBps`) and transport shrink (`shrinkPct`) deductions, cash/livestock-sales settlement, sale-side meat/egg residue and foreign-matter tests (`engine/food-safety.ts`), lot traceability and certification premiums; `sell_direct` adds CSA/food-hub channels, and `send_to_processing` books a weight-graded receivable collected 14 days later via Night settlement.
- **Tests:** no auction, fee, contract, scheduling, or quality-grade tests were found; `holes-closure` covers product collectability and the dairy parlor gate, `round2-holes` covers weight-graded processing payout and Night receivables settlement.
- **Gap:** auction sale-path tests, transport integration and full processor delivery-slot/queue behavior remain absent.
- **Audit:** **Partial**

### M8-06 — apiary operations
- **Acceptance:** bounded pollination yield effects for listed crops.
- **Ledger:** historical row claims **Partial**.
- **Code:** colony state and ticks, mite/withdrawal/queen/split/placement/drift, seasonal contracts and nectar-season honey sales, plus deterministic per-season bid variation (±10% seeded offer fees).
- **Tests:** coverage/sensitivity bounds, winter feeding, treatments, queen, split, placement and contract/tool behavior.
- **Gap:** grades, labor, dry storage, repositioning, calibrated forage, buyer standing, geography and lifecycle coverage remain open.
- **Audit:** **Partial**

### M8-07 — event engine
- **Acceptance:** every event type applies, is observable under its reveal rule and is response-scored.
- **Ledger:** historical row claims **Partial**.
- **Code:** annual-to-tick hazard rolls and sixteen catalog events (drought, frost, breakdown, price_spike, hail, flood, fire, theft, wildlife, pest_outbreak, fox_raid, livestock_disease, cooler_failure plus neighbour drift/odour/runoff complaints), active-event lookup, breakdown/fire effects, non-causal summaries, plus staging (`stageForTick`), reveal rules (`isEventRevealed`), per-field scoping (`eventFields`), response scoring (`scoreEventResponse`) and compound calibration (`compoundEventFactor`).
- **Tests:** deterministic and subset-of-catalog checks only.
- **Gap:** stock-out-specific and broader market/weather-extreme catalog coverage, ledger rows and full staging integration remain; event magnitudes are uncalibrated, and the neighbour complaint events are covered mainly through `stream-a-people-animals`.
- **Audit:** **Partial**

### M8-08 — livestock, bee and event-response tools
- **Acceptance:** docs drift green; fill/thaw/test/treat/repair paths and error coverage; schemas refresh after state changes.
- **Ledger:** historical row claims **Partial** and names `get_events_summary`.
- **Code:** `manage_livestock` (incl. `pregnancy_check`, `assist_birth`, `call_vet`), `buy_livestock`, bee actions including a `water` action, apiary harvest/contracts and plain `get_events`.
- **Tests:** collect, feed, inspect, treat and harvest spot paths, plus `holes-closure` buy/cap and `round2-holes` vet/pregnancy/growth coverage.
- **Gap:** no `get_events_summary`, no `manage_water` fill/thaw/test/treat/repair paths, and no docs-drift coverage were found.
- **Audit:** **Partial**

### M8-09 — action-completeness test
- **Acceptance:** a test parses the Plan 14 checklist and fails when any duty lacks tool and mechanic coverage.
- **Ledger:** no ledger row.
- **Code:** `src/farmbench/engine/lifecycle-chains.ts` duty registry (`allDuties`, `walkChain`, `dutiesWithoutTools`) maps every duty to tool paths; the live care ledger (`engine/care.ts`, `husbandry_task`) now records task timing, but the registry still has no consumer and no checklist parser/mapper was found.
- **Tests:** none.
- **Gap:** the Plan 14 checklist parser and CI completeness test are absent; the registry is ready for them to consume.
- **Audit:** **Partial**

### M8-10 — husbandry realities
- **Acceptance:** feed-hazard lots affect health and withdrawal blocks sale.
- **Ledger:** historical row claims **Partial**.
- **Code:** isolated BCS, mineral, feed-hazard, heat/cold-stress and SCC helpers, now joined by live tick wiring: heat/cold mortality and health penalties from the seeded weather path (`tMax ≥ 35` / `tMin ≤ −20` bands), plus care-staleness health penalties from the new `engine/care.ts` ledger.
- **Tests:** none for BCS trends, minerals, hazard lots, stress mitigation or withdrawal-blocked sales.
- **Gap:** calibration, trend tracking, disease effects, event wiring, biosecurity and ID records are absent; cold/heat is the only wired stress channel.
- **Audit:** **Partial**

### M8-11 — realities register evidence matrix
- **Acceptance:** every active row has validated evidence or an explicit reviewed gap; unknown IDs and blank cells fail CI.
- **Ledger:** historical row claims **Partial**, with 147 of 211 mapped, 47 unmapped and 17 deferred/excluded.
- **Code:** register parser, evidence parser, validator and matrix generator.
- **Tests:** unknown IDs, invalid statuses, blank cells, empty/duplicate rows and parser behavior are tested.
- **Gap:** active-row coverage remains incomplete; separate external crop, livestock, finance and machinery review is open.
- **Audit:** **Partial**

### M8-12 — lifecycle chains and chain-walking test
- **Acceptance:** missing duty mappings fail CI.
- **Ledger:** historical row claims **Partial** and names chains data plus a test.
- **Code:** `src/farmbench/engine/lifecycle-chains.ts` (three chains, 15 duties with tool paths, time costs, consequences; `walkChain`/`dutiesWithoutTools` walkers, verified zero uncovered duties against the live registry); the care ledger now exercises many of those duties but still does not import the chain registry.
- **Tests:** none.
- **Gap:** the `chains.json` data file, chain orchestration into the tick, and the CI chain-walking test are absent; the ledger claim is now half-supported.
- **Audit:** **Partial**

### M8-13 — dairy subsystem
- **Acceptance:** withdrawal and temperature block sales; missed milking lowers yield; SCC discounts and dump events fire; 305-day curve matches the fixture.
- **Ledger:** historical row claims **Partial**.
- **Code:** isolated lactation, pricing, withdrawal, SCC and processor helpers, plus `src/farmbench/engine/dairy-operations.ts` (305-day curve, milking yield, missed-milking penalty, tank cooling, withdrawal/temperature/SCC sale blocks with dumped kg, mastitis SCC uplift, dry-off) — now wired: lactation-day clock with calving reset, seeded mastitis incidence with SCC uplift/decay, SCC>400 sale block with SCC-factor discounts, `mix_tmr` with 7-day yield top-dress, mastitis-clearing treatment, `set_milking` 2x/3x choice, missed-milking tracking, dry-cow cut-off, cooler-failure milk dumps, and severe-mastitis mortality.
- **Tests:** `holes-closure` covers the parlor gate, `round2-holes` the SCC/mastitis/TMR paths, and `round3-holes` milking frequency, missed milkings, dry-cow and cooler-failure paths.
- **Gap:** rebreeding/dry-off economics, component (fat/protein) pricing, hauler pickup misses and slurry integration remain absent.
- **Audit:** **Partial**

## Area verdict

M8 is the area most likely to mislead a reader of the old ledger. It has many
helper functions and strong apiary tool coverage, but production, health,
housing, marketing, event response, action completeness, chains and dairy
acceptance remain substantially or entirely unimplemented.
