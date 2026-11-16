# Glossary

Shared vocabulary for the simulation, benchmark, and evidence layers.

Terms below are used across the codebase and docs; each links to the authoritative section. See [[architecture]] for how the layers fit together.

## Simulation terms

A tick advances one phase; a day has four phases; a crop year has 365 days.

A *tick* is one phase advancement via [[simulation#Tick ordering]]. A *phase* is morning, afternoon, evening, or night per [[simulation#Phase clock]]. A *crop year* is 365 days of four phases. A *run* is one farm simulated over a horizon from [[architecture#Run lifecycle]].

## State and scoring

FarmState is the whole farm; NAV is its value; a basis selects holding or forced-liquidation marks.

*FarmState* is the aggregate model in [[state-model#Core and extensions]]. *NAV* is net asset value from [[scoring#NAV and outcomes]]. A *basis* is the valuation rule: holding or forced liquidation. A *haircut* is the forced-sale discount in [[src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS]].

## Benchmark and season

A season is a set of attempts across seeds and models; an attempt is one run; a manifest describes it.

A *season* is a shared-seed evaluation from [[season-workflows#Planning]]. An *attempt* is one seed-by-model run. A *manifest* is its sealed record from [[season-workflows#Manifests and sealing]]. *Rankable* means eligible for leaderboards per [[scoring#Rankability and validity gates]].

## Storage and evidence

A snapshot is persisted state; an archive hashes a run tree; evidence proves a claim.

A *snapshot* is a committed state record from [[persistence#Run store]]. An *archive* is a hashed artifact tree from [[persistence#Manifests and archives]]. *Evidence* is collected proof feeding [[validity#Publication gates]], and *errata* records corrections in [[validity-evidence#Errata and retention]].

## Agronomy and markets

Zones are sub-field units; a work order is a task; a contract locks price or terms.

A *zone* is a sub-field unit from [[spatial-realism#Field zones]]. A *work order* is a schedulable task from [[scheduler#Work orders]]. A *forward contract* locks price in [[marketing-channels#Forward contracts and collections]], and a *basis* in markets refers to spot versus delivered pricing in [[events-markets#Markets and prices]].
