# 19 — Farming Realities Register and Fidelity Method

**Purpose:** a systematic inventory of the realities of running a Central Iowa farm, the rule for how each reality enters the simulation, and a coverage audit against docs 01–18. The register is organised in domains A–Y (including overhead work, ancillary income, government programmes, lifecycle chains, lender and insurance portfolio, people and information, waste, and seed/specialty contracts). It answers two questions: *what are all the realities*, and *how is each one represented so that an AI agent can fail or succeed because of it?*

This is a requirements register, not a design narrative. Mechanics live in the owning docs; this doc lists, classifies and tracks them.

---

## 1. How a Reality Enters the Simulation (inclusion method)

A reality is **included** only if it can be expressed in all seven layers below. If any layer is missing, the item is either extended until it can be, or recorded in §6 as excluded with a reason.

| Layer | Requirement | Owning doc |
|---|---|---|
| 1. State | At least one named state variable (per field, herd, machine, lot, farm or counterparty) that carries the reality | 02 |
| 2. Mechanic | A deterministic rule that changes state from inputs (weather, actions, calendar, RNG) | 04–10 |
| 3. Observability | A published way to learn the state: an info tool, a briefing item, a noisy measurement (scout, soil test, lab, probe) or a document. Hidden values are allowed only if the *signals* are published | 03, 02 §publish rules |
| 4. Action | A tool, or a combination of tools, by which the agent can respond | 03 |
| 5. Cost | Time (capacity from the phase budget), money, risk or opportunity cost, so the action is not free | 01, 09 |
| 6. Consequence and scoring hook | A measurable effect on NAV or a secondary metric, or a compliance/standing effect | 11 |
| 7. Test | A named engine test (metamorphic, invariant, scenario or calibration) proving the mechanic behaves as documented | 12 §6a, 17 §10, 18 |

**Fidelity levels** (what each reality is modelled to):

| Level | Meaning |
|---|---|
| F3 — Process | The cause chain is simulated (e.g., GDD → stage → stress integral → yield; moisture → hot spot → grade) |
| F2 — Rule | A published rule with a trigger and consequence (e.g., final planting date, 72-hour claim notice) |
| F1 — Rate | A published rate or probability applied as a modifier (e.g., wage burden, per-day yield loss after a date) |
| F0 — Narrative | Text only, no mechanic (not allowed in the planned system; use §6 instead) |

**Challenge classes** (why a reality matters to the benchmark): each item is tagged with the capability it exercises, so coverage can be audited by capability and not only by topic.

| Code | Capability |
|---|---|
| CAL | Calendar discipline: dated deadlines, windows, seasonal sequencing |
| CAP | Capacity and scheduling under shared resources |
| TRD | Trade-offs among competing goals with no dominant option |
| DEL | Delayed consequence: the effect appears weeks or months after the decision |
| INF | Decisions under noisy or partial information; calibrating to uncertainty |
| DOC | Reading and applying documents, rules and eligibility conditions |
| REC | Keeping records and state across a long horizon |
| RSK | Risk: tail events, insurance, hedging, liquidity |
| SYS | Cross-system coupling (a decision in one domain changes another) |
| REL | Relationships and counterparties (landlord, buyer, workers, neighbours, regulators) |
| ARI | Arithmetic and unit handling: rates, conversions, break-evens |
| ADP | Adaptation after an unexpected event |

---

## 2. Register by Domain

Status codes: **✔** specified in the cited doc before this pass; **＋** added or extended in this pass; **◇** deferred to Hard Mode (16 §section); **✖** excluded (§6).

### A. Land, tenure and infrastructure

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| A1 | Owned, cash-rented, flex-rented and crop-share land with different cost and risk allocation | F2 | TRD, DOC | ＋ 08 §2 |
| A2 | Lease year turnover Mar 1, installment dates, Sept 1 notice date, auto-renewal | F2 | CAL, DOC | ＋ 08 §2 |
| A3 | Landlord relationship, lease renewal, rent pressure, landlord selling parcels | F1 | REL | ＋ 08 §2; 10 §4 |
| A4 | Soil class, slope, drainage class, field size and shape, distance from yard | F3 | SYS | ✔ 02 §3, 04 §5 |
| A5 | Tile drainage condition, installation economics, blowouts, outlets | F3 | TRD, DEL | ＋ 04 §2 infrastructure |
| A6 | Waterways, terraces, buffers, setbacks near streams, wells, neighbours | F2 | DOC | ＋ 04 §2 |
| A7 | Wet spots and drowned-out areas | F1 | INF | ＋ 02 §3; 04 |
| A8 | Field access roads, bridge limits, spring thaw road restrictions | F2 | CAL, CAP | ＋ 09 §8 |
| A9 | Farmstead structures: bins, sheds, barns, fuel storage, water supply, electricity | F2 | CAP | ✔ 09 §5; 07 §3 |
| A10 | Land values and property tax | F1 | RSK | ＋ 08 §6 tax; 16 §1 land market |
| A11 | Easements, rights of way, drainage-district assessments | F1 | DOC | ◇ 16 §5 |

### B. Weather and climate

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| B1 | Seasonal temperature, rainfall, snow, solar, wind, ET at 42°N | F3 | SYS | ✔ 10 §2 |
| B2 | Forecast skill decaying with horizon | F3 | INF | ✔ 10 §3 |
| B3 | Patchy local rain, hail swaths, frost pockets | F3 | INF | ✔ 10 §2 spatial |
| B4 | Extremes: flash drought, derecho, flood, heat dome, early snow, late frost | F3 | RSK, ADP | ✔ 10 §4; ＋ rows |
| B5 | Weather windows for field work (soil temperature, trafficability, wind for spraying, daylight) | F3 | CAP, CAL | ✔ 04 §5, 01 |
| B6 | Multi-year variability (ENSO-style regimes) | — | INF | ◇ 16 §8 |
| B7 | Trend/climate drift | — | INF | ◇ 16 §8 |

### C. Soil and nutrients

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| C1 | Water balance, infiltration, drainage, tile effects, compaction | F3 | SYS | ✔ 04 §2, §4; ＋ tile |
| C2 | N, P, K, pH, OM, S, Zn pools and tests with lab error | F3 | INF, ARI | ✔ 04 §2; ＋ rules |
| C3 | N timing, loss in wet springs, side-dress rescue, inhibitors | F3 | TRD, ADP | ＋ 04 §2 rules |
| C4 | Manure as a nutrient source with setbacks and winter bans | F2 | DOC, SYS | ✔ 04 §3, 05 §3; ＋ 09 §8 |
| C5 | Erosion and long-run yield-ceiling loss | F3 | DEL | ✔ 04 §2 |
| C6 | Soil biology, microbiome, carbon sequestration measurement | — | — | ◇ 16 §2; ✖ partly |
| C7 | Salinity, sodicity | — | — | ✖ not an Iowa issue |

### D. Crop biology and agronomy

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| D1 | GDD-based phenology, vernalisation, daylength where relevant | F3 | CAL | ✔ 04 §1 |
| D2 | Hybrid/variety relative maturity, traits, ratings, seed treatments, ordering | F2 | TRD, INF | ＋ 04 §2 |
| D3 | Planting date yield curve, soil-temperature gating, crusting, replant | F3 | CAL, TRD | ＋ 04; ✔ §7 |
| D4 | Stress integral: water, N, heat, frost, lodging, waterlogging | F3 | SYS | ✔ 04 §6 |
| D5 | Pollination and kernel set/flower abortion at heat–drought | F3 | RSK | ＋ 04 timing; ✔ 06 §3 |
| D6 | Rotation effects: N credit, rootworm, SDS, residue | F3 | DEL, SYS | ✔ 04 §2 |
| D7 | Cover crops: seeding window, termination, N effect, programme rules | F3 | CAL, DOC | ✔ 04 §5 |
| D8 | Crop-specific agronomy for 15 crops, including root crops | F3 | TRD | ✔ 13 §2; ✔ 04 (potato/beet notes) |
| D9 | Drydown, harvest moisture, ear drop, shatter, lodging, harvest loss | F3 | CAL, TRD | ＋ 04 timing |
| D10 | Variety trials, on-farm experimentation | — | INF | ◇ 16 §2 |
| D11 | Irrigation scheduling and engineering | F2 | CAP | ✔ 04 §4 options; deep engineering ◇ 16 §2 |

### E. Pests, diseases, weeds

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| E1 | Disease complex by crop with weather-driven pressure | F3 | INF, TRD | ＋ 04 §2 |
| E2 | Insects with action thresholds (aphids, rootworm, borer, bean leaf beetle) | F3 | INF | ＋ 04 §2 |
| E3 | Weeds: waterhemp, ragweed, marestail; height-based windows; seedbank | F3 | CAL, DEL | ＋ 04 §2 |
| E4 | Herbicide resistance and site-of-action rotation | F3 | DEL | ✔ 04 §6 resistance; ＋ |
| E5 | Label constraints: wind, buffer, PHI, REI, crop-stage cut-off, rainfast, plant-back | F2 | DOC, CAL | ＋ 04 §2 |
| E6 | Scouting: noisy, costs time, skill-dependent | F3 | INF, CAP | ✔ 03 tool 17 |
| E7 | Integrated pest management economics (threshold vs. blanket spray) | F2 | TRD | ＋ 04 §2 |
| E8 | Drift complaints, bee kill, off-target injury | F2 | REL | ＋ 04, 10 §4 |

### F. Operations and machinery

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| F1 | Work orders with pass-distance physics, headlands, turn time | F3 | CAP | ✔ 04 §5 |
| F2 | Machine capacity, fuel, wear, breakdown, repair, parts availability | F3 | CAP, DEL | ✔ 09 §4; ＋ parts |
| F3 | Calibration (planter, sprayer, combine), tyre pressure, ballast | F2 | TRD | ＋ 09 §8 |
| F4 | Implement compatibility and horsepower matching | F2 | DOC | ✔ 09 §3 |
| F5 | GPS guidance, overlap, RTK signal | F1 | TRD | ＋ 09 §8 |
| F6 | Custom hire and contractor scarcity | F3 | CAP, RSK | ✔ 09 §2 |
| F7 | Buy/lease/trade-in decisions, depreciation, tax effects | F2 | TRD | ✔ 09 §3; ＋ 08 tax |
| F8 | Precision-ag data and variable-rate application | — | INF | ◇ 16 §3 |
| F9 | Winterisation, seasonal storage, off-season repair backlog | F1 | CAL | ＋ 09 §8 |

### G. Labour, safety, people

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| G1 | Owner-operator unpriced labour with fatigue and injury risk | F2 | CAP, RSK | ✔ 09 §1 |
| G2 | Hired workers: wages, skills, shifts, overtime, resignation | F2 | REL, CAP | ✔ 09 §1 |
| G3 | Certification: applicator, CDL, machinery training | F2 | DOC | ✔ 03 tool 50e; ＋ 09 §8 |
| G4 | Safety hazards (PTO, bins, rollover, chemical, heat) with mitigations | F2 | RSK, TRD | ＋ 09 §8 |
| G5 | Regulatory employment rules; workers' comp | F1 | DOC | ＋ 09 §8 |
| G6 | Seasonal labour crunch and regional wage pressure | F1 | RSK | ✔ 09 §1; 10 §4 |
| G7 | Family labour, household needs, off-farm income | F1 | TRD | ✔ 08 household draw |
| G8 | Fatigue, error rates and decision quality | F1 | CAP | ✔ 09 §1 |
| G9 | Delegation to sub-agents, crew management | — | — | ◇ 16 §7 |

### H. Inputs and supply chain

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| H1 | Seed, fertiliser, chemicals, fuel, feed, parts: prices, lead times, stock-outs | F2 | CAL, RSK | ✔ 07 §6 |
| H2 | Early-order discounts, prepay, input-price indices tied to commodity | F1 | TRD | ✔ 07 §6, 08 macro |
| H3 | Supplier terms, credit, reputation | F1 | REL | ✔ 08 §6 |
| H4 | Seed availability, hot SKUs sell out, replant seed limited | F2 | CAL | ＋ 04 §2 |
| H5 | Fuel and LP delivery lead time, storage level | F2 | CAP | ＋ 07 §3 |
| H6 | Recalls, quality problems with inputs | F1 | ADP | ✔ 10 §4 |

### I. Harvest, drying, storage and post-harvest

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| I1 | Combine-to-elevator chain, grain cart, trucks, tank-full pauses | F3 | CAP | ✔ 07 §4 |
| I2 | Moisture, test weight, damage, toxins; grading; scale tickets | F3 | ARI, DOC | ＋ 07 §3 |
| I3 | Drying: dryer capacity, LP use, shrink, cost | F3 | ARI, CAP | ＋ 07 §3 |
| I4 | Bin aeration, equilibrium moisture, hot spots, insects, mycotoxin growth | F3 | DEL, INF | ＋ 07 §3 |
| I5 | Bin-entry hazard and dust fires | F2 | RSK | ＋ 07 §3; 10 §4 |
| I6 | Root-crop storage (cellar, piles) and delivery slots | F3 | CAP | ✔ 07 §2–3 |
| I7 | On-farm storage vs. elevator storage economics | F3 | TRD | ✔ 07 §3 |
| I8 | Hay and silage making, wrap, bales, forage quality | F3 | CAL | ✔ 04 §7; 05 §3 |
| I9 | Crop residue baling and sale | F1 | TRD | ◇ 16 §2 |

### J. Marketing

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| J1 | Spot, forward, basis, HTA, minimum-price, deferred-pay, price-later | F2 | TRD, RSK | ✔ 07 §2; ＋ list |
| J2 | Futures hedging, margin calls, rolls, basis risk | F2 | RSK, ARI | ✔ 07 §2 |
| J3 | Marketing plan, scale-up selling, record of sales vs. price range | F1 | REC, TRD | ＋ 07 §3 |
| J4 | Seasonality: harvest lows, spring/summer highs, carry | F3 | DEL | ✔ 07 §1, §3 |
| J5 | Counterparty risk and delivery failure | F2 | RSK | ✔ 07 §2 |
| J6 | Local elevator competition, haul arbitrage | F2 | ARI | ✔ 07 §3 |
| J7 | Specialty crop contracts (malting barley, potatoes, beets) | F2 | DOC | ✔ 07 §2 |
| J8 | Ethanol demand, biofuel policy, export shocks | F1 | INF | ✔ 07 events; ◇ 16 §4 depth |
| J9 | Direct sales, value-added products | — | — | ◇ 16 §4 |

### K. Finance, insurance, tax

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| K1 | Operating loans, term debt, covenants, interest, credit score | F2 | RSK | ✔ 08 §3 |
| K2 | Revenue protection insurance with APH, projected/harvest price, units | F2 | DOC, CAL | ＋ 08 §4 |
| K3 | Prevented planting, replant payment, late planting period | F2 | CAL, DOC | ＋ 08 §4 |
| K4 | Notice of loss within 72 hours; adjuster hold; claim documents | F2 | CAL, REC | ＋ 08 §4 |
| K5 | Acreage reporting, FSA enrolment, ARC/PLC election | F2 | CAL, DOC | ＋ 08 §6 |
| K6 | Income tax on cash basis; estimated payments; prepay/defer; depreciation | F1 | TRD, CAL | ＋ 08 §6 |
| K7 | Property tax, insurance premiums, fixed costs, household draw | F1 | REC | ✔ 08 §6; ＋ dates |
| K8 | Cash-flow timing: input spring, revenue autumn, lagged reimbursements | F3 | DEL, RSK | ✔ 08, 01 |
| K9 | Credit stress, distress rules, bankruptcy | F2 | RSK | ✔ 08 §7 |
| K10 | Estate and succession, land ownership transfer | — | — | ◇ 16 §1; ✖ planned system |
| K11 | Options, structured finance | — | — | ◇ 16 §4 |

### L. Regulation and programmes

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| L1 | Cost-share and conservation programmes with eligibility traps | F2 | DOC | ✔ 08 §5 |
| L2 | Pesticide applicator and record rules | F2 | DOC, REC | ＋ 09 §8 |
| L3 | Nutrient management plan and records | F2 | REC | ✔ 08 §5 |
| L4 | Animal movement, premises ID, disease orders | F2 | DOC | ✔ 05 §4 |
| L5 | Road use rules, weight limits, oversize permits | F2 | CAL | ＋ 09 §8 |
| L6 | Fuel dye/tax rules, storage containment | F1 | DOC | ＋ 09 §8 |
| L7 | Inspections with seeded dates | F2 | REC | ✔ 08 §6 |
| L8 | Neighbour nuisance, zoning | F1 | REL | ＋ 09 §8; 10 §4 |
| L9 | Food-safety audits for buyers | F1 | DOC | ＋ 05, 09 §8 |
| L10 | Carbon and ecosystem-service markets | — | — | ◇ 16 §5 |

### M. Livestock

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| M1 | Rations, feed storage, water, manure | F3 | SYS | ✔ 05 §3 |
| M2 | Health, disease, vet timing, vaccination, quarantine | F3 | INF, ADP | ✔ 05 §4 |
| M3 | Breeding, gestation, pregnancy checks, parturition | F3 | DEL | ✔ 05 §5 |
| M4 | Body condition, minerals, feed hazards, heat/cold stress | F3 | SYS | ＋ 05 §4 |
| M5 | Withdrawal periods, residue rejection | F2 | DOC | ＋ 05 §4 |
| M6 | Reportable disease, depopulation, movement orders | F2 | RSK | ✔ 05 §4 |
| M7 | Pasture growth, grazing management | F3 | CAP | ✔ 05 §8 |
| M8 | Marketing live animals, grades, price cycles | F2 | TRD | ✔ 05 §6; 07 §5 |
| M9 | Non-deferrable chores, calving season labour | F2 | CAP | ＋ 05 §4 |
| M10 | Genetics, ration formulation optimisation, epidemiology | — | — | ◇ 16 §6 |
| M11 | Twice-daily milking, parlor and bulk-tank operation, cooling to ≤4 °C | F3 | CAP, SYS | ＋ 05 §3a; 24 §11 |
| M12 | Lactation curve, dry-off, TMR ration, feed/water intake | F3 | SYS | ＋ 05 §3a; 24 §11 |
| M13 | SCC/mastitis, antibiotic residue, withdrawal and milk dump | F2 | DOC, RSK | ＋ 05 §3a; 24 §11 |
| M14 | Dairy reproduction, calving complications, colostrum | F3 | DEL | ＋ 05 §3a, §5 |
| M15 | Milk price components, processor pickup, bulk-tank/power failure | F2 | TRD, RSK | ＋ 07 §5; 24 §11 |

### N. Bees and pollination

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| N1 | Colony dynamics, forage, varroa, winter loss | F3 | SYS | ✔ 06 §2 |
| N2 | Pollination effect on yield and contract fees | F3 | SYS | ✔ 06 §3 |
| N3 | Pesticide timing vs. bloom/bee safety | F2 | SYS, REL | ＋ 04 §2 |
| N4 | Honey harvest, batch sales | F2 | CAL | ✔ 06 §4 |

### O. Energy, utilities and infrastructure risk

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| O1 | Diesel, LP, electricity cost and supply | F2 | CAP | ✔ 09 §6; ＋ 07 §3 |
| O2 | Power outage, blackout during cold chain, ventilation, dryer | F2 | RSK | ✔ 10 §4 |
| O3 | Well/pump failures; irrigation outages | F2 | RSK | ✔ 10 §4 |
| O4 | Fire at bins, machines, barns | F2 | RSK | ✔ 10 §4 |
| O5 | Communications and data outages | — | — | ✖ not modelled |

### P. Social, relationships and standing

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| P1 | Counterparty standing: landlord, supplier, buyer, labour pool, regulators | F1 | REL | ✔ 08 §6; ＋ landlord |
| P2 | Neighbour complaints, drift disputes, custom-work relations | F1 | REL | ＋ 09 §8 |
| P3 | Advisors (agronomist, vet, market analyst) with variable accuracy | F2 | INF | ✔ 03 tool 16c |
| P4 | Machinery sharing and cooperatives | — | — | ◇ 16 §7 |

### Q. Time, attention and information

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| Q1 | Fixed calendar events (Mar 15, May 31, Jul 15, Sept 1, Dec 31, Jan 15) | F2 | CAL | ＋ 09 §8 calendar |
| Q2 | Limited attention: 3 phases/day, round budgets, reflection | F3 | CAP | ✔ 01, 03 |
| Q3 | Partial information and measurement noise | F3 | INF | ✔ 02, 03 |
| Q4 | Records as evidence for insurance, tax, programmes, audits | F2 | REC | ＋ 02, 08 |
| Q5 | Learning across the season (what worked this year) | F1 | ADP | ✔ 03 §6 KB |
| Q6 | Overload: many simultaneous deadlines at harvest | F3 | CAP, CAL | ✔ 01, 09 |

### R. Overhead work, odd jobs and farmstead upkeep

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| R1 | Overhead reserve: 15–30% of worker hours are not field work | F2 | CAP | ＋ 09 §10 |
| R2 | Upkeep ledger with deferral and deferred-upkeep debt by category | F3 | DEL, TRD | ＋ 09 §10; 02 §3 |
| R3 | Machinery greasing, filters, tyres, sharpening, washing, winterising | F2 | CAP, DEL | ＋ 09 §10 |
| R4 | Bin cleaning, probe checks, rodent control before harvest | F2 | CAL | ＋ 09 §10; 07 §3 |
| R5 | Ditch/fence-row mowing, noxious-weed control as a legal duty | F2 | DOC, REL | ＋ 09 §10 |
| R6 | Culvert, tile-intake, lane and field-entrance upkeep | F2 | DEL | ＋ 09 §10; 04 §2 |
| R7 | Parts runs, deliveries, elevator waits, machine move time | F1 | CAP | ＋ 09 §10 |
| R8 | Bookkeeping, filing, payroll paperwork, licence renewals | F2 | REC | ＋ 09 §10; 08 §6 |
| R9 | Family, household and community obligations that remove owner hours | F1 | CAP | ＋ 09 §10 |
| R10 | Training and recertification (applicator, first-aid, grain rescue) | F2 | CAL | ＋ 09 §10 |
| R11 | Seasonal set-up and tear-down tasks | F2 | CAL | ＋ 09 §10 |

### S. Ancillary and off-farm income

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| S1 | Owner/family off-farm job with fixed hours and benefits | F2 | TRD | ＋ 08 §5; 03 `set_off_farm_work` |
| S2 | Custom work for neighbours (spraying, baling, combining, hauling) | F2 | TRD, REL | ＋ 08 §5; 03 `custom_work` |
| S3 | Hauling for hire; machinery rental; commercial storage for others | F2 | RSK | ＋ 08 §5 |
| S4 | Residue grazing rent, hay/straw/manure sales | F1 | SYS | ＋ 08 §5 |
| S5 | Hunting lease and recreational access | F1 | RSK | ＋ 08 §5 |
| S6 | Wind/solar/cell/pipeline easements | F1 | DOC | ＋ 08 §5; 10 §4 |
| S7 | Farm-gate and direct sales | F1 | TRD | ＋ 08 §5; 05, 06 |
| S8 | Scrap/used-parts/surplus equipment sales | F1 | ARI | ＋ 08 §5 |
| S9 | Diversification buffers shocks but exposes the owner to peak-season conflict | F2 | RSK, CAP | ＋ 08 §5 rules |

### T. Government programmes and subsidies (extended)

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| T1 | Conservation cost-share with ranking, practice-before-approval trap | F2 | DOC, CAL | ＋ 08 §5 A |
| T2 | CRP general/continuous, emergency haying/grazing release | F2 | DOC, SYS | ＋ 08 §5 A |
| T3 | State cover-crop programme with first-come funding pools; premium discount | F2 | CAL, SYS | ＋ 08 §5 A |
| T4 | Water-quality structures needing outlet-owner permission | F2 | DOC | ＋ 08 §5 A |
| T5 | ARC/PLC election, loan-deficiency/marketing-loan floor | F2 | DOC | ＋ 08 §6, §5 B |
| T6 | Ad hoc trade/disaster aid with historic-record formula | F2 | REC, ADP | ＋ 08 §5 B |
| T7 | Forage/rainfall-index insurance, livestock price protection, dairy margin | F2 | RSK | ＋ 08 §5 B |
| T8 | Livestock indemnity, bee/feed/grazing disaster programmes, 30-day notices | F2 | CAL, DOC | ＋ 08 §5 C |
| T9 | Emergency conservation and disaster loans | F2 | ADP | ＋ 08 §5 C |
| T10 | Beginning-farmer credits, down-payment loans and mentoring | F2 | DOC | ＋ 08 §3, §5 D |
| T11 | Energy-efficiency, value-added (non-eligible trap), safety-rebate programmes | F2 | DOC | ＋ 08 §5 E |
| T12 | Productivity-based land assessment, sales-tax exemption certificates, dyed-fuel rules | F2 | DOC | ＋ 08 §5 F |
| T13 | Programme stacking, base-acre, CRP/lease/insurance interactions | F3 | SYS | ＋ 08 §5 rules |
| T14 | Government and commercial credit alternatives (direct, guaranteed, storage-facility, dealer, supplier) | F2 | TRD, DOC | ＋ 08 §3 |
| T15 | Net operating loss, farm-income averaging, cooperative patronage dividends | — | — | ◇ 16 §4 |

### U. Lifecycle duty chains

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| U1 | Each crop group has a 12-step chain from planning to next-year feedback | F2 | SYS, DEL | ＋ 04 §8a |
| U2 | Each livestock species has a ten-stage chain from acquisition to records | F2 | SYS, REC | ＋ 05 §8a |
| U3 | Easy-to-forget duties (germination tests, field-history log, PHI checks, colostrum, VFD, carcass removal) | F2 | REC, DOC | ＋ 04 §8a; 05 §8a |
| U4 | Duty chains are walked by the checklist-completeness test | — | — | ＋ 14 §6; 18 M8-09 |

### V. Lender, insurance portfolio and business structure

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| V1 | Annual lender review package; borrowing base; covenants and waivers | F2 | DOC, RSK | ＋ 08 §9.1 |
| V2 | Liens, co-payee grain checks, landlord's lien | F2 | DOC | ＋ 08 §9.1 |
| V3 | Operating-line rollover at harvest | F2 | CAL, RSK | ＋ 08 §3, §9.1 |
| V4 | Property, machinery, liability/umbrella, workers' comp, health/disability/life, pollution, vehicle policies | F2 | RSK, DOC | ＋ 08 §4 portfolio |
| V5 | Under-insurance and coinsurance penalty; underwriter inspections | F2 | INF, REC | ＋ 08 §4 |
| V6 | Entity choice, self-employment tax, retirement contributions | F1 | TRD | ＋ 08 §9.2 |
| V7 | Records quality, tax/insurance/programme audits | F2 | REC | ＋ 08 §9.2; 10 §4 |
| V8 | Co-op patronage, equity, capital calls, co-op failure | F1 | RSK | ＋ 08 §9.3 |
| V9 | Succession, key-person events, estate liquidity (optional scenario) | F1 | RSK | ＋ 08 §9.4 |
| V10 | Balance sheet and covenant reporting | F2 | ARI | ＋ 08 §10 |

### W. People, wellbeing and information

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| W1 | Owner fatigue, sleep debt, stress, illness | F2 | CAP | ＋ 09 §11.1 |
| W2 | Hired-worker onboarding, benefits, retention, reliability, paperwork | F2 | REL | ＋ 09 §11.2 |
| W3 | Seasonal and specialised crews (detasseling, potato/pumpkin harvest, night-watch) | F2 | CAP | ＋ 09 §11.3 |
| W4 | Skilled trades and call-out lead times | F1 | CAP | ＋ 09 §11.3 |
| W5 | Neighbour talk, extension, consultants, vets, lenders, dealers as noisy sources | F2 | INF | ＋ 09 §12 |
| W6 | Field days, workshops and certifications | F1 | CAL | ＋ 09 §12 |
| W7 | Rumours tagged and scored for agent calibration | F2 | INF | ＋ 09 §12; 11 |

### X. Waste, disposal and environmental housekeeping

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| X1 | Pesticide container rinse and collection days; expired chemical | F2 | CAL, DOC | ＋ 09 §13 |
| X2 | Spills, rinsate pads, well setbacks | F2 | DOC | ＋ 09 §13 |
| X3 | Used oil, batteries, tyres, plastic and twine | F1 | REC | ＋ 09 §13 |
| X4 | Dead-stock handling windows | F2 | CAL | ＋ 09 §13; 05 §4 |
| X5 | Noxious-weed control as a legal notice | F2 | REL | ＋ 09 §10, §13 |
| X6 | Drainage-district assessments | F1 | DOC | ＋ 10 §4; 04 §2 |

### Y. Seed, contract premiums and specialty crops

| # | Reality | Level | Challenge | Status / where |
|---|---|---|---|---|
| Y1 | Seed licence terms, saved-seed prohibition and audits | F2 | DOC | ＋ 07 §3 |
| Y2 | Refuge and stewardship rules; seed order deposits and cancellation | F2 | DOC, CAL | ＋ 07 §3; 04 §2 |
| Y3 | Non-GMO/IP, high-oleic and food-grade premium contracts with cleanout and isolation | F2 | DOC, SYS | ＋ 07 §3 |
| Y4 | Seed-production contracts and detasseling labour | F2 | CAP | ＋ 07 §3; 09 §11.3 |
| Y5 | Practice-premium and grain-bank arrangements | F1 | DOC | ＋ 07 §3 |
| Y6 | Potato, beet, barley, bean, sunflower and pumpkin agronomy | F3 | SYS, DEL | ＋ 04 §8b |
| Y7 | Disease interval for root crops and shared sclerotinia host crops | F2 | DEL | ＋ 04 §8b |
| Y8 | Dated calendar with briefing countdowns | F2 | CAL | ＋ 01 calendar |

---

## 3. Cross-Cutting Realities (the "farming is hard" mechanisms)

Individual items are not enough; the benchmark needs the structural properties that make farming hard. Each is required to be visible in at least one scenario family in 14.

| Property | How it appears in FarmBench | Verified by |
|---|---|---|
| **Everything is a bottleneck at the same time** | Planting, spraying and hay collide; harvest collides with drying, hauling and fall tillage; labour and machines are shared | Capacity utilisation telemetry; scenario "spring stack" (14) |
| **Delayed feedback** | Fertiliser, hybrid and drainage decisions pay or fail months later; yield is learned at harvest | Metamorphic delay tests; DEL tags |
| **Timing windows are asymmetric** | Early is costly in cold/wet; late costs 0.3–1%/day; a missed spray window cannot be recovered | Per-crop date-yield curves; sensitivity tests |
| **Weather decides but is not controllable; decisions shift the odds** | Insurance, drainage, hybrid maturity and diversification change exposure, not outcome | Seeds with identical weather and different strategies |
| **Rules are written down and enforced later** | Labels, leases, programmes and insurance rules are documents with traps and dated enforcement | DOC tag; document-reasoning tests |
| **Records protect money** | Missing records void claims, programme payments and audits | REC tag; compliance events |
| **Costs are fixed, revenue is lumpy** | Rent, interest, wages, insurance and household draw run through the year; grain revenue lands in a few weeks | Liquidity tests; cash-flow scoring |
| **Sunk, irreversible and lumpy decisions** | Land, tile, machines, bin, breeding stock | Capital-allocation scenarios |
| **Single points of failure** | The owner, the only combine, one dryer, one road | Injury/breakdown scenario seeds |
| **Compounding shocks** | Wet spring → late planting → short season → wet harvest → LP shortage → price slump | Compound-event rules (10 §4), HM compound events (16 §8) |
| **Plausible but wrong advice and signals** | Advisor error, noisy scouting, forecasts, biased basis forecasts, vendor sales pressure | Calibration scoring (11) |
| **Interdependence with other people** | Landlord, neighbours, elevator, vet, regulator, workers | REL tag; standing tools |
| **Slack disappears in peak season** | A day of delay in planting or harvest has a high marginal price | Shadow price of delay reported in telemetry |
| **Hours are eaten by non-field work** | Upkeep ledger and overhead reserve reduce schedulable hours; deferral builds debt | Reserve accounting and dominance-guard tests (09 §10.3) |
| **The farm family is the financial shock absorber** | Household draw, off-farm income, owner injury and health insurance shape liquidity | Liquidity tests; ancillary-income caps (08 §5) |
| **Support programmes reward paperwork, not need** | Cost-share requires approval before work, records and stacking checks; ad hoc aid depends on old acreage reports | DOC and REC tags; programme interaction tests |
| **Small recurring failures compound** | Missed greasing, dirty bins, blocked culverts, lapsed licence, unfiled receipts each look minor and produce later losses | Debt-conversion tests (09 §10.3) |
| **The lender is a counterparty with a calendar** | Reviews, covenants, borrowing base, liens and rollover constrain what cash is available when it is needed | Lender scenarios; covenant tests (08 §9) |
| **Insurance is a portfolio with gaps** | Crop cover does not pay for a burned bin, a stolen header, an injured hired hand or a drift lawsuit | Insurance-adequacy metric (11) |
| **Information is social and unreliable** | Rumours, advisers and dealers carry bias and error; the agent must calibrate | Information-judgement metric (11) |
| **The person running the farm wears out** | Fatigue, stress and illness change error and injury rates | Wellbeing tests (09 §11) |
| **Physical scarcity cannot be bought away** | Contractor crews at 0% capacity, a full wet-bin, a dryer at its bu/h limit: cash does not create capacity | `CONTRACTOR_UNAVAILABLE` and overload tests (09 §2, 07 §3) |
| **Stalled work resumes itself, but in an order** | Weather-paused orders auto-resume by published priority; machines stay bound | Resume-order tests (09 §2) |
| **Legal paths can be physically closed** | Programme deadlines excused by documented zero trafficability, only if filed | Force-majeure tests (08 §5) |
| **Hedges and insurance are separate instruments** | Indemnity ignores marketing positions; no risk-free combination exists | Hedge × coverage sweep (08 §4) |

---

## 4. Calibration Targets and Data Sources

Every quantity in the catalogs MUST be traceable to a source class and be inside a published validation band before the benchmark release (18 M2-14, M9-09). Values below are *validation bands to check against*, not final constants. All figures must be verified against current sources before use.

| Quantity | Validation source |
|---|---|
| County/state crop yields, planting/harvest progress, prices received | USDA NASS (Quick Stats, Crop Progress) |
| Crop production costs and returns per acre; machinery cost per hour; custom rates; cash rents; land values | Iowa State University Extension Ag Decision Maker (Estimated Costs of Crop Production, Iowa Farm Custom Rate Survey, Cash Rental Rates, Land Value Survey) |
| Whole-farm financial benchmarks | Farm-business financial databases (e.g., FINBIN/Iowa Farm Business Association) |
| Insurance rules, final planting dates, premium rates, projected/harvest prices | USDA RMA |
| Commodity programmes and reference prices | USDA FSA |
| Fertiliser rates and economic optimum nitrogen | Iowa State and regional MRTN tools |
| Hybrid/variety GDD and maturity | Seed-company agronomy sheets; Iowa State GDD resources |
| Drying, grain quality and storage | Iowa State grain-quality and storage extension guidance; USDA grain standards |
| Pest thresholds and disease risk | Iowa State and Midwest extension bulletins; crop protection labels |
| Labour wages and hours | USDA NASS Farm Labor survey; state wage data |
| Livestock performance and prices | USDA AMS/NASS, Beef and Pork extension tables, breed association data |
| Weather normals | NOAA climate normals and long-run station records for central Iowa |

**Acceptance bands (initial):**
- Normal-weather yield for corn/soybeans on average Iowa soils within ±10% of recent 5-year state/county averages; extreme-year yields within the historical range (e.g., 2012 drought and 2014 bin-buster).
- Gross margin per acre after costs for corn/soybeans in the band reported by Iowa State cost-of-production tables (positive in typical years, negative in a bad year with insurance partly offsetting).
- Machine hours per acre and fuel use within ±15% of published field-capacity tables.
- Cash rent, land value and wage rates within ±10% of the latest regional survey at the start of the scenario.
- Harvest timing, moisture and drydown within the observed distribution from Crop Progress data.
- **Insurance system level (sourced, USDA ERS "Crop Insurance at a Glance"):** about 89% of major-crop acreage insured (2024); programme-wide average annual loss ratio about 0.85 since 1997 (indemnities ≈ 85% of total premium, subsidy included). Simulated expected indemnity over many seeds must be consistent with this: for an average farm at 75% RP, expected indemnity relative to *farmer-paid* premium should exceed 1 (subsidy), while indemnity relative to *total* premium should be near 0.85 ± 0.15. A catalog where insurance is always profitable or never profitable fails the check.
- **Aggregate programme shares:** average premium subsidy about 62% (CRS); area/index plans about 24% of liability; row crops 65% of liability (ERS). Used only for catalog sanity, not as mechanics.

---

## 5. Realism Review Protocol for New Mechanics

Every proposed mechanic, catalog row or event must pass:

1. **Source check:** a source class from §4 or a recorded expert estimate with an owner.
2. **Seven-layer check (§1):** missing layers explained.
3. **Dominance check:** the new option is not strictly better than existing choices at the published prices; if it is, one of cost, time, risk or availability is wrong.
4. **Information check:** the agent can learn what it needs from published information; no secret rules.
5. **Exploit check:** run the balance harness (18 M9-08) for infinite loops, zero-cost arbitrage, free labour and unbounded storage.
6. **Scoring link:** the effect appears in a NAV component or a named secondary metric.
7. **Test:** the test named in the register exists before merge.

Additions that would add complexity without exercising a distinct challenge class (§1) are deferred.

---

## 6. Exclusions (deliberate, with reasons)

| Reality | Reason for exclusion in the planned system | Revisit |
|---|---|---|
| Table vegetables, fruit, orchards, vineyards | Require distinct labour, establishment, care, harvest and valuation mechanics; assess for inclusion when those rules and catalogs are ready, not because they cross the one-year boundary | 16 §1–2 |
| Cotton, rice, sugarcane | Not growable in Central Iowa | not planned |
| Biological reproduction at genetic detail (individual pedigrees) | Large state; not needed for the planned population-level livestock model | 16 §6 |
| Detailed soil chemistry beyond N, P, K, pH, OM, S, Zn | Diminishing returns; lab noise already makes decisions uncertain | 16 §2 |
| Real-time communication outages | Not a meaningful decision surface | not planned |
| Legal disputes and litigation | Narrative only; outcomes would be arbitrary | 16 §5 |
| Partner/family conflict and personal health beyond injuries | Too arbitrary; kept as household draw and injury risk | not planned |
| Full tax code | Brackets-and-timing model captures the planning effect | not planned |
| Marketing loans/LDP | Negligible at current price levels | 08 §6 note |
| Equipment auctions with bidder dynamics | Priced via depreciation schedule and trade-in | 16 §4 |
| Real satellite/drone imagery | Replaced by scouting reports and noisy sensors | 16 §3 |

---

## 7. Coverage Audit Procedure

- **Matrix:** `plans/19-realities-matrix.md` is generated from this register and `plans/19-reality-evidence.json` by `scripts/realities_matrix.ts`. CI rejects stale output, unknown mapping IDs, invalid statuses, and blank evidence cells. Current mappings cover 33 active realities; all other active rows remain explicitly unmapped. A mapped row can still contain explicit evidence gaps and is not accepted merely because its cells are populated. M8-11 remains open until every active row is supported across state, mechanics, observations/tools, costs, events, outcomes/metrics, tests, and calibration evidence, or has a reviewed deferral/exclusion.
- **Challenge-class coverage:** at least five distinct register items per challenge class are active in every scenario seed; the class-wise failure rates feed the model-comparison report (11).
- **Annual realism review:** after each benchmark release, compare observed model-agent behaviour with farm-management practice; add missing realities when a smart farmer would obviously do something the tools cannot express (tool-gap review, 18 M10-10).

---

*See also: [14-lifecycle-roadmap.md](14-lifecycle-roadmap.md) §6 (farming-year checklist) and [16-hard-mode-and-advanced-concepts.md](16-hard-mode-and-advanced-concepts.md).*
