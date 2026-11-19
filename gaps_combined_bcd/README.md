# gaps_combined_bcd — merged farming-gap change plan

This folder merges the best, still-valid proposals from `gaps_b/`, `gaps_c/`, and `gaps_d/`
into one concrete, sequenced change plan for FarmBench, after applying a strict exclusion
list. It was derived from the same evidence base as its sources: the non-test `lat.md/`
knowledge-graph documents plus the root `README.md`.

Nothing here is implemented. Per repo guidance, proposals stay out of `lat.md/` until they
describe implemented state; these docs are the input for future implementation stages, and
each one names the `lat.md/` sections and source anchors that accelerate the build.

## How this plan was assembled

1. **Merged and deduplicated.** The three source folders overlap heavily (forage appears in
   B01/C02/D01; delegation in C01/C07/D08/B11; sprayer hygiene in B03/C04/D03). Each
   combined workstream keeps the best version of each idea: `gaps_b` for breadth and
   scoring/acceptance discipline, `gaps_c` for the farmer/worker task framing, `gaps_d` for
   verified absence checks and the tightest implementation sketches.
2. **Applied the exclusion list** (next section). Excluded material was dropped outright,
   and partially-excluded workstreams were re-scoped so only the surviving parts remain.
3. **Re-sequenced** using the selection criteria from `gaps_b/13`: operational,
   decision-rich, observable, deterministic, composable, bounded, comparable.

## Priority summary

| Doc | Workstream | Tier | Merged from |
|---|---|---|---|
| [01](01-forage-and-feed-chain.md) | Forage and feed production chain (hay/silage/baleage, storage, tests, feed budget) | P0 | B01 + C02 + D01 |
| [02](02-poultry-lifecycle-and-hatchery.md) | Poultry lifecycle: incubation, pullet rearing, layer programs, flock turnover | P0 | D02 |
| [03](03-sprayer-hygiene-and-changeover.md) | Sprayer cleanout, residue, rinsate, pollinator notice, pesticide storage | P0 | B03 (minus nozzle) + C04 (cleanout) + D03 |
| [04](04-worker-skill-authority-and-rosters.md) | Delegation depth: skills that matter, spend authority, standing rosters, surge planning | P0 | D08 + C01 + C07 (parts) + B06 (skill parts) + B11 (authority budgets) |
| [05](05-predation-mortality-and-barn-hygiene.md) | Livestock predation, dead-stock disposal choice, bedding/ventilation/pest hygiene | P0 | B02 (minus people/vehicle biosecurity) + C03 (bedding, mortality method) |
| [06](06-professional-consultations.md) | Paid expert consultations (vet, agronomist, nutritionist, union rep) with postal/lab latency | P1 | B08 survivors (snailmail, paid opinions) + B11 specialist delegation + C03 vet calendar |
| [07](07-manure-storage-and-valorization.md) | Manure storage levels, hauling/export, custom applicators, on-farm composting | P1 | D05 + C02 (storage/spreading items) |
| [08](08-smoke-lightning-and-work-windows.md) | Smoke/air-quality days, lightning cessation, one consolidated work-window view | P1 | D04 (minus snow/winter ops) |
| [09](09-protected-cultivation-climate.md) | Greenhouse climate control loop, under-cover disease, greenhouse IPM, bumblebee boxes | P1 | D07 |
| [10](10-water-operations.md) | Frost-night response, livestock water care, pivot/pump upkeep, controlled drainage | P1 | C05 + B04 (minus nozzle wear and regulatory items) |
| [11](11-shop-parts-and-maintenance.md) | Preventive-maintenance due list, parts inventory, shop capacity, fence/corral repairs | P1 | B05 + C06 (minus roads/snow, DOT, grain-watch) |
| [12](12-market-rhythm-and-live-marketing.md) | Scheduled report days, cash-bid cadence, target-weight live marketing | P1 | D10 (minus carcass grid/grading) |
| [13](13-harvest-logistics-and-residue-fate.md) | Combine + cart + truck choreography, custom harvest crews, straw/stover fate | P2 | C04 (items 4–6) |
| [14](14-herd-work-days.md) | Trimming/footbath/weigh/drench handling days, anthelmintic stewardship, vaccine cold chain | P2 | C03 (minus excluded repro/biosecurity items) + D11 (vaccine fridge) |
| [15](15-implementation-contract.md) | Cross-cutting construction rules, comparability gates, sequencing, definition of done | — | B README + B13 + D README ground rules |
| [16](16-farm-calendar.md) | Seasonal collision crosswalk: what work collides week by week, and which docs answer it | P0 enabler | New (cross-cutting view over all docs) |

Tier meaning: **P0** = highest agentic value, reuses existing seams directly; **P1** = strong
coverage win, moderate design work; **P2** = depth polish after P0/P1.

## Waves at a glance

The full wave/dependency map lives in [doc 15](15-implementation-contract.md), but the short
version is: **W0** enablers (docs 15, 16, and the letters + latency half of doc 06) →
**W1** (docs 04, 03, 01 — rosters/skills, sprayer hygiene, forage; they share the scheduler,
observation, and active-domains surfaces) → **W2** (docs 02, 05, 07 — poultry stays P0 but
waits for doc 04's duty/skill foundations) → **W3** (the specialist half of doc 06, plus docs
08–12) → **W4** (docs 13–14). If only one wave ships, ship W0 + W1.

## Exclusions applied to the source folders

The following were deliberately dropped. This table exists so a future stage does not
re-propose them, and so the reasoning is auditable.

| # | Excluded | Dropped from | What survived instead |
|---|---|---|---|
| 1 | Farm office work: inbox/outbox, document extraction, commitments, written replies, multi-party coordination | B08, most of B11 | Doc 06 keeps only the interesting survivors: postal/lab latency ("snailmail" as deterministic response delay, not an inbox), paid expert opinions, and union-rep help |
| 2 | Visitor/vehicle logs | B02, C03 | Nothing; people/vehicle biosecurity is out |
| 3 | Nozzle wear (spray and irrigation) | B03, C04, C05 | Sprayer hygiene is kept (doc 03) without nozzle state; pivot upkeep (doc 10) stays coarse (system condition, not per-nozzle) |
| 4 | Written food-safety plans, recall drills, micro handling of foodstuffs | B07, D06 | Only macro product care is retained, and most already exists (dairy tank tick, shelf-life haircuts); no HACCP/GAP/water-test-for-produce layer |
| 5 | Housing/transport of employees (teleport to the farm entrance assumed) | B06, C07 | Nothing |
| 6 | Training records as paperwork | B06, C07 | Doc 04 replaces them with training that actually raises worker skill/specialty and certifications that gate real work |
| 7 | Regulatory, technology, and multi-year planning: DOT/IFTA/vehicle compliance, licenses and permits, organic transition, tech adoption/data/drones, multi-year crop and soil-health programs | B09, B10, B12 entirely | Nothing |
| 8 | On-call relief, shift handoff notes | C01, D08 | The standing chore roster itself is kept (doc 04) without relief dispatch or handoff-note systems |
| 9 | Heat detection + AI tech, storage of animal reproductive fluids, biosecurity of people/vehicles | C03, B02 | Nothing; incoming-animal isolation is kept only as a light animal-side option in doc 05 |
| 10 | DOT logs, grain-watch, roads/snow | C06, D04 | Doc 08 keeps smoke/lightning; snow assumed traversable |
| 11 | Crew housing, morning huddle, log-chasing | C07 | Nothing (grievance handling survives as the union-rep consult in doc 06) |
| 12 | Enterprise budgets, 13-week cash forecast, landlord/lender meetings, dealer bids, basis/carry execution, direct-market routes, audit-packet readiness | C08, D09 entirely | Nothing |
| 13 | Snow-clearing / winter ops gates | D04 | Vehicles and people traverse snow by assumption; winter chores remain ordinary winter-day work |
| 14 | Custom/on-farm slaughter channels, carcass grading/cut-yield | D11 | Live animals are sent to an abattoir for large-scale processing (existing processor slots stay); eggs are the only non-alive animal product handled on-farm. Vaccine cold chain survives in doc 14 |

Benchmark-inherited exclusions still apply: farmer home life, succession after death,
multi-decade forestry, utility easements, water-quality trading, exchange brokerage.

**Addendum on snailmail (operator decision, applies to row 1):** "Snailmail" means *physical
letters that arrive and are opened, flagged, prioritized, and routed to an existing engine
action* — not merely a deterministic response delay. Doc 06 therefore keeps the latency rule
**and** adds a bounded `letters` seam with light triage (`get_mail`, `open_letter`,
`flag_letter`, `route_letter`). There is still no inbox/outbox, no threads, no drafts, no
written replies, no document extraction into obligation records, and no commitment register;
routing means calling an existing tool (book a vet visit, pay a bill, escalate to the owner),
and triage is scored on correctness and timeliness rather than prose. The original
latency-only note in row 1 remains accurate as the foundation; this addendum narrows what
"interesting" meant in the operator's brief.

## How to read each workstream doc

Every doc follows the same shape:

1. `Why it matters` — the farming-life gap and the agent decisions it creates.
2. `What exists today (do not rebuild)` — with `lat.md/` backlinks.
3. `What to build` — state seam, work-order operations, tick/Night hooks, tools, catalog,
   integration points, observation/alerts.
4. `Out of scope here` — theme-specific exclusions.
5. `First slice` — the narrowest shippable vertical.
6. `Agent test` — what a benchmark persona would ask.
7. `Acceptance criteria`.
8. `lat.md anchors to reuse`.

Doc 15 holds the construction rules shared by all workstreams (seams, RNG streams, catalog
registers, invariants, scoring neutrality, golden/comparability gates, tool budgets, duty-hour
reservation, prevention payoff, and benchmark-discrimination acceptance) so they are stated
once instead of fourteen times. Doc 16 is the seasonal crosswalk: it is not a new mechanic but
a lens over all the workstreams, showing which tasks collide in which weeks of the crop year.

## Implementation status (live)

- **Shipped (W0/W1):** doc 06a physical letters + shared latency primitive; doc 03 sprayer hygiene (changeover gate, cleanout, rinsate, pollinator notice, storage expiry); doc 04 workforce depth (standing rosters, specialties, certification exams, spend authority, skill-sensitive harvest settlement). Each is an opt-in seam with invariants, bounded tool groups, observation alerts, `lat.md` current-state docs and a unit spec (`tests/unit/engine/letters.test.ts`, `sprayer-hygiene.test.ts`, `workforce.test.ts`). Golden hashes unchanged.
- **Also shipped (W1):** doc 01 first slice — weather-driven mow/rake/bale with curing and rain damage, storage spoilage, forage tests with delayed results, and a feed-cover budget (`tests/unit/engine/forage.test.ts`). Golden hashes unchanged.
- **Also shipped (W2):** doc 02 poultry lifecycle (incubation/hatch/rearing/lighting/molt) and doc 05 predation + barn hygiene (seeded risk, controls, disposal choice, paid hygiene rounds). Both are opt-in per-herd seams with invariants, alerts, tool groups and `lat.md` current-state docs; tests at `tests/unit/engine/poultry.test.ts` and `predation.test.ts`. Golden hashes unchanged.
- **Also shipped (W3):** doc 06b paid consultations (fee, latency, noisy confidence-scored replies, per-specialist caps) and doc 07 manure storage (fill levels, overflow fines, freight-priced haul/export, on-farm composting into the existing amendment path). Tests at `tests/unit/engine/consultation.test.ts` and `manure-storage.test.ts`; golden hashes unchanged.
- **Also shipped (final wave):** docs 08–14 — work windows, greenhouse climate/IPM, water operations, shop/parts, market rhythm, harvest logistics and herd-work days. Each is an opt-in seam with invariants, alerts, tools and `lat.md` current-state docs, with tests in the matching `tests/unit/engine/*.test.ts` files. Golden hashes unchanged.
- **Plan status:** all 16 workstreams in `gaps_combined_bcd/` now have an implemented first slice. Remaining depth (silage fermentation detail, custom-crew communications, wider specialist catalog) is follow-on polish rather than missing coverage.
- **Implemented tool surface:** each domain ships one `manage_*` action-dispatch tool (`manage_mail`, `manage_consultation`, `manage_sprayer`, `manage_forage`, `manage_poultry`, `manage_predation`, `manage_workforce`, `manage_work_windows`, `manage_greenhouse`, `manage_water`, `manage_shop`, `manage_markets`, `manage_harvest`, `manage_herd_work`, `manage_manure`), keeping the provider prompt within the 12k-char smoke budget. The single-verb names in the proposal docs above are the design vocabulary; the registry is the implemented surface.

## Verification discipline

Where the source `gaps_d` docs recorded `rg` absence checks, the merged doc repeats the
search terms. Re-run those searches before implementation to confirm the gap has not closed
in the meantime, exactly as `gaps_d/README.md` recommends.
