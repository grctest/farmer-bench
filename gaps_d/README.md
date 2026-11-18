# gaps_d — farming-life gap analysis (round D)

This folder is a second-pass gap analysis of FarmBench: areas of real farming life that the
benchmark does not yet model, framed for an agentic (AI-model) evaluation. It was derived
solely from the non-test `lat.md/` knowledge-graph documents plus the root `README.md`, with
targeted source greps used only to confirm that a candidate gap is genuinely absent before it
was written up.

It complements, and does not replace, the benchmark's existing systems documentation. Nothing
here is implemented; every doc is a proposal with an implementation sketch that reuses
existing patterns so a future build stage can move fast.

## What the benchmark already covers (so we do not re-propose it)

Reading the `lat.md/` surface end-to-end, the simulation already spans an unusually complete
farm:

- **Agronomy**: soil physics, phenology, yield stress factors, fertilizer/MRTN guidance,
  tillage policy, amendments, intercropping, perennials, precision scouting/soil tests/VR
  prescriptions/strip trials, pest + beneficial + wildlife models, imagery
  (`lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/precision-agronomy.md`).
- **Livestock**: herds to individuals, genetics/breeding/gestation, disease + quarantine +
  reportables, rations/FCR/reserves, welfare, housing/grazing rotation, dairy, apiary, routine
  procedures, preventive health, species chores, advanced reproduction, aquaculture, wool
  (`lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`).
- **Operations**: work orders with coverage masks, capacity/fatigue/certification gating,
  carry-over, machinery wear/repair/auctions, contractors, hiring/morale/payroll, one-off chore
  assignment, supervisor hierarchy + task review + worker performance
  (`lat.md/scheduler.md`, `lat.md/machinery-labor.md`).
- **Finance & risk**: double-entry ledger, Night settlement order, credit/covenants/collateral,
  tax, insurance (RP/prevented-planting/appeals/non-crop), programs (FSA ARC/PLC, CRP, disaster
  aid), obligations payable wall (`lat.md/finance.md`, `lat.md/finance-night.md`,
  `lat.md/information-programs.md`).
- **Markets**: spot/forward/futures/options/negotiation, specialty IP, direct channels,
  ecosystem credits, elevator logistics, supply shocks, NPC competitors, marketing plans
  (`lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`).
- **Compliance & environment**: filings, certifications (incl. organic transition), label law
  as data, food-safety residue/traceability, manure plan + application rules, waste/spills,
  worker safety/PPE, operations log (`lat.md/compliance-trade.md`,
  `lat.md/environmental-systems.md`).
- **Weather, events, extremes**: seeded daily weather with forecasts, hail/drift, climate
  regimes, calibrated extremes, compound disasters (`lat.md/weather.md`).
- **Community & human**: neighbours/complaints, co-ops, reputation, owner wellbeing/exposure/
  injury, care ledgers (`lat.md/community-welfare.md`).
- **Agent machinery**: phase-gated tool registry, dispatcher sessions, dry-run, memory,
  observations, scripted drivers, season orchestration, validity gates, exploit bots
  (`lat.md/tools.md`, `lat.md/runner-scripts.md`, `lat.md/validity.md`).

## Gap taxonomy used in this round

Each doc covers one farming-life area missing from the above, grouped into five kinds:

1. **Production depth** — an existing enterprise exists, but a real care/harvest chain inside
   it is only sketched (forage, protected cultivation, poultry lifecycle).
2. **Operational hygiene & safety windows** — the unglamorous tasks that consume real farmer
   days: equipment decontamination, air-quality days, winter operations.
3. **Waste-stream & input logistics** — manure storage/valorization: seasonal logistics that
   constrain whole rotations.
4. **Management & delegation depth** — second-order delegation features the current supervisor
   hierarchy does not reach (authority budgets, rosters, explicit operator choice).
5. **Commerce, compliance & information rhythm** — direct-channel operations, food-safety
   plans/recalls, market-report calendars, processing-channel detail.

## Documents

| Doc | Area | Priority |
|---|---|---|
| [01-forage-harvest-and-storage.md](01-forage-harvest-and-storage.md) | Hay/silage harvest chain, bale & bunker storage, forage quality testing | P0 |
| [02-poultry-lifecycle-and-hatchery.md](02-poultry-lifecycle-and-hatchery.md) | Incubation, chick placement, layer photoperiod/molting, flock turnover | P0 |
| [03-sprayer-decontamination.md](03-sprayer-decontamination.md) | Sprayer tank cleanout, product changeover, contamination incidents | P0 |
| [04-weather-work-windows.md](04-weather-work-windows.md) | Smoke/air-quality days, lightning, snow-clearing and winter ops | P1 |
| [05-manure-storage-and-valorization.md](05-manure-storage-and-valorization.md) | Storage capacity, manure export, on-farm composting | P1 |
| [06-food-safety-plans-and-recall.md](06-food-safety-plans-and-recall.md) | Preventive-control plans, GAP audits, mock recalls, cold-chain drills | P1 |
| [07-protected-cultivation-climate.md](07-protected-cultivation-climate.md) | Greenhouse climate control loop and greenhouse IPM | P1 |
| [08-delegation-depths.md](08-delegation-depths.md) | Spend authority, duty rosters, operator choice, skill-sensitive care | P0 |
| [09-direct-channel-operations.md](09-direct-channel-operations.md) | Market-day logistics, CSA boxes, standing orders, delivery routes | P2 |
| [10-market-information-rhythm.md](10-market-information-rhythm.md) | Report-day volatility, cash-bid cadence, livestock marketing classes | P1 |
| [11-livestock-processing-detail.md](11-livestock-processing-detail.md) | Custom slaughter, carcass grading, vaccine cold chain | P2 |

Priorities: **P0** = high agentic value, reuses existing seams directly; **P1** = strong
coverage win, moderate design work; **P2** = depth polish, do after P0/P1.

## How to implement anything in here (ground rules distilled from `lat.md/`)

Every proposal below is expected to follow the project's established construction pattern, so
they are restated once here rather than per doc:

1. **Optional seam, canonical omission.** New state lives on an optional extended seam that is
   canonically omitted when absent, so `standard` ruleset hashes stay legacy-identical
   (`lat.md/design-decisions.md` §Realism behind data presence, `lat.md/state-model.md`
   §Core and extensions). Presence-activated domains go through
   `activeDomains`/`hasDomain` (`lat.md/state-model.md` §Active domains).
2. **Seeded RNG stream per domain.** Any new stochastic draw gets its own entry in
   `RNG_STREAMS`, addressed by seed/stream/day/phase/index (`lat.md/simulation.md`
   §Determinism, `lat.md/core-primitives.md` §Random draws).
3. **Catalog-driven constants.** Numeric tables ship as versioned JSON with TypeBox/Ajv
   validation, a source citation, and a provisional tag where uncalibrated
   (`lat.md/catalog-domains.md` §Registers and realism data).
4. **State → invariants → tools → observation → alerts.** New seams need a validator in the
   `invariants-extra`/domain pass (`lat.md/invariants.md`), tool entries registered once in
   the relevant `registry/<domain>.ts` group (`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`),
   and alerts surfaced through `buildObservation` (`lat.md/tools.md` §Observations).
5. **Work goes through work orders.** Field/livestock work that consumes crew, machines, fuel
   or daylight must be a work order so the scheduler's capacity/fatigue/certification rules
   apply (`lat.md/scheduler.md`).
6. **Money posts through the ledger.** Every charge/revenue is a balanced posting; nightly
   batch effects are ordered Night subsystems whose order is hash order
   (`lat.md/finance.md`, `lat.md/finance-night.md`).
7. **Evidence over claims.** Calibrate against the source register; add tests with `@lat:`
   spec backlinks (`lat.md/testing.md`), expect golden-hash review for any standard-ruleset
   change, and keep new mechanics neutral to exploit-bot baselines
   (`lat.md/validity.md`, `lat.md/design-decisions.md` §Gameability resistance).

## Explicitly out of scope for this round

- The farmer's home/household life (beyond the existing `householdDraw`/wellbeing mechanics).
- Succession or ownership transfer after the farmer's death (`lat.md/community-welfare.md`
  §Succession notes the ownership-transfer machinery was removed; `plan_succession` remains
  but is not extended here).
- Forestry/woodlots, exchange-traded brokerage, utility easements, water-quality trading —
  already deliberately excluded (`lat.md/land-water.md` §Reconsidered land enterprises).

## Verification notes

Absence claims in each doc were checked with targeted `rg` searches over `src/**/*.ts` on the
day this folder was written (search terms listed per doc). Where a partial mechanism exists
(e.g. seed-tender cleanout, `cut hay/silage`), the doc says so explicitly and scopes the gap
to what is actually missing. Re-run those searches before implementation to confirm the gap
has not closed in the meantime.
