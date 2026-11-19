# 16 — Farm calendar: the seasonal collision crosswalk

**Priority: P0 enabler** · New cross-cutting doc (revision addendum)

This doc adds **no new mechanic**. It is a week-by-week index of the workstreams that
collide in a 365-day crop year, so the plan stays about *farming life* rather than fourteen
isolated feature tickets. It is the lens for scenario design: the agentic difficulty is
rarely "can I do task X" but "which of five due tasks wins this morning."

Weeks are approximate (a cool spring or an early frost shifts them) and are a reporting
lens over the existing calendar/phase clock, not a new scheduling system.

## Why this matters

Most new workstreams are individually cheap but *collectively* contend for the same crew
hours, machines, and daylight. Doc 15's duty-hour reservation and tool budget define the
limits; this doc shows where the pressure actually lands and which docs answer it.

## Crosswalk

| Weeks (approx.) | Season pressure | Workstreams in play | Collisions the agent must resolve | Docs |
|---|---|---|---|---|
| 1–6 | Deep winter; settlements dominate | Stored-grain watch stays as-is; stock water/feed rounds, lagoon filling, PM lay-up, vaccine fridge | Frozen waterers vs limited crew; lagoon level vs winter spreading ban; power outage vs fridge | 04, 05, 07, 10, 11, 14 |
| 7–12 | Calving/lambing, late winter | Perinatal night checks, bedding/ventilation, vet bookings, forage-budget finalisation, pre-planting PM, first post | Night checks vs sleep; muster for vet day vs calving watch; lagoon drawdown window before freeze closes | 01, 04, 05, 06, 07, 11, 14 |
| 13–18 | Planting, spring frost risk | Planting windows, orchard frost nights, field PM/parts, ration transition, pasture turn-out, first mail of the season | Planting vs frost arming vs combine repair; a letter carrying a lab/report deadline arrives mid-planting | 01, 04, 06a, 10, 11 |
| 19–26 | First cutting, spray season | Hay window (mow/rake/bale), tank mixes/cleanout, pollinator notices, seasonal labor surge, greenhouse IPM, manure drawdown | Cut-now-or-wait vs spray window vs custom-applicator booking; crew surge vs milking roster; honey bees in bloom | 01, 03, 04, 06b, 07, 09 |
| 27–32 | Summer heat, second cutting, report days | Second cut, smoke/lightning windows, irrigation, market report days, calf weaning/backgrounding, compost turns | Smoke interruption vs spray deadline vs delivery contract; heat hazard vs harvest-ahead-of-rain | 01, 03, 07, 08, 10, 12 |
| 33–40 | Harvest | Combine+cart+truck choreography, custom crews, silage/chop, straw/stover fate, bin readiness, target-weight live sales, vaccination day | Cart/truck starvation vs rain; custom crew field-ready date vs moisture; straw baling vs nutrients/residue; weighing day vs harvest crew | 01, 04, 06b, 11, 12, 13, 14 |
| 41–48 | Fall, freeze approaching | Fall forage budget/buy decision, winterisation deadline, lagoon drawdown before ban, compost curing, flock replacement/hatchery planning, drench decision | Buy hay vs expand storage vs cull; winterisation vs first frost; set eggs for a spring placement vs brooder capacity | 01, 02, 07, 10, 14 |
| 49–52 | Year end | Cheap preventives, power/fridge monitoring, mail triage, trigger/replan review, plan-vs-actual | Low-pressure weeks are where prevention is won or lost — exactly when a 1-year NAV score tempts skipping it | 04, 06a, 14, doc 15 rules 25–28 |

## How to use this crosswalk

1. **Scenario design.** Pick a collision row, not a single mechanic. A scenario should force
   at least two workstreams to compete for the same crew/machine slot; that is where doc 15's
   reservation policy and the benchmark-discrimination test (rule 26) are exercised.
2. **Alert design.** Each row implies a small set of due-work alerts. They flow through
   `buildObservation` with the existing cap (`lat.md/tools.md` §Observations); do not add a
   season-long calendar dump to the prompt.
3. **Wave planning.** W1 workstreams (docs 04, 03, 01) cover rows 7–26; W2/W3 fill the rest.
   A late-starting wave still produces a coherent farmer's year for those weeks.
4. **Neutrality.** This doc is ruleset-neutral and NAV-neutral: a run with none of the new
   seams enabled sees no calendar changes. It is a doc for implementers and scenario authors,
   not a new system in the canonical tick order.

## Optional read surface (no new mechanic)

If agents need the crosswalk at runtime, expose a compact `get_farm_calendar` read that
summarises *currently due* work by domain for the next N days — built from the same seams and
alerts the individual docs already define. It must respect observability levels and never
publish hidden weather or yield truth (`lat.md/providers.md` §Fidelity and perturbation).

## What this doc deliberately does not do

- No new state seam, RNG stream, tool, or tick work.
- No reintroduction of multi-year crop planning, office correspondence, or snow/winter-ops
  gates — those remain excluded in the README.
- No change to any workstream's tier or wave assignment; those live in doc 15.
