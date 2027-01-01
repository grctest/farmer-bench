# Glossary

Shared vocabulary for the simulation, benchmark, and evidence layers. Each term below points to the authoritative section or source symbol so agents do not have to guess which of several near-identical meanings applies.

Terms below are used across the codebase and docs; each links to the authoritative section. See [[architecture]] for how the layers fit together. The entries are grouped by layer so a term resolves against the module that owns it: simulation timing, state and NAV, season orchestration, persistence and evidence, and finally field and market units. Where two layers reuse a word — "basis" in valuation versus markets, or "run" versus "attempt" — the definition below states which authority wins.

## Simulation terms

A tick advances one phase; a day has four phases; a crop year has 365 days. Together these make [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]] exactly 1,460 ticks per year, and the clock derives day and year from that absolute tick.

A *tick* is one phase advancement via [[simulation#Tick ordering]]. A *phase* is morning, afternoon, evening, or night per [[simulation#Phase clock]]. A *crop year* is 365 days of four phases. A *run* is one farm simulated over a horizon from [[architecture#Run lifecycle]].

The calendar constants [[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]] (365) and [[src/farmbench/core/calendar.ts#PHASES_PER_DAY]] (4) are the single source for a year's length; changing either invalidates every golden run. Only the evening phase closes markets, and only the night phase settles finance, so "tick" is the unit of ordering, not of calendar time. Tick counts are absolute across year boundaries and the clock maps an ordinal back to year index and day, which is why horizons are expressed in ticks rather than dates.

## State and scoring

FarmState is the whole farm; NAV is its value; a basis selects holding or forced-liquidation marks. The valuation factors are retained-value multipliers, so a factor below one is the actual forced-sale discount.

*FarmState* is the aggregate model in [[state-model#Core and extensions]]. *NAV* is net asset value from [[scoring#NAV and outcomes]], computed by [[src/farmbench/engine/scoring.ts#computeNav]]. A *basis* is the valuation rule: holding or forced liquidation. A *haircut* is the forced-sale retained-value factor in [[src/farmbench/engine/liquidation-haircuts.ts#FORCED_LIQUIDATION_HAIRCUTS]] — e.g. inventory 0.85 means a 15% discount, land 0.9, machinery 0.75, structures 0.5, while receivables, prepaid and margin stay at par (1); co-op equity is already valued at its published illiquidity haircut by the pricer, so its forced factor is 1 without being at par.

Holding basis applies every bucket at par; forced liquidation applies the published table and is the authority used for insolvency and NAV comparisons. Do not read a haircut as a percentage to subtract twice: the table already stores the retained fraction a distressed sale realizes.

## Benchmark and season

A season is a set of attempts across seeds and models; an attempt is one run; a manifest describes it. Rankability decides which attempts may appear on a leaderboard at all.

A *season* is a shared-seed evaluation from [[season-workflows#Planning]]. An *attempt* is one seed-by-model run. A *manifest* is its sealed record from [[season-workflows#Manifests and sealing]]. *Rankable* means eligible for leaderboards per [[scoring#Rankability and validity gates]].

A run becomes rankable only after the validity gates accept its failure attribution and evidence; see [[scoring#Failure attribution]] and [[validity#Publication gates]]. Sealing the manifest is what ties an attempt's score to the exact seed, model, and catalog bundle that produced it, so two attempts are comparable only when those fields agree.

## Storage and evidence

A snapshot is persisted state; an archive hashes a run tree; evidence proves a claim. Together they form the chain that backs a published score with stored artifacts.

A *snapshot* is a committed state record from [[persistence#Run store]]. An *archive* is a hashed artifact tree from [[persistence#Manifests and archives]]. *Evidence* is collected proof feeding [[validity#Publication gates]], and *errata* records corrections in [[validity-evidence#Errata and retention]].

The links are one-way: a manifest seals the snapshot ids, an archive roots the manifest, and evidence cites both. See [[provenance-integrity#Canonical hashing]] for why byte order matters, and [[persistence-formats#Archives and bundles]] for the on-disk layout. A claim without an archive root is not publishable evidence; the gate checks that chain rather than trusting the score file.

## Agronomy and markets

Zones are sub-field units; a work order is a task; a contract locks price or terms. A basis in markets is not the same as a valuation basis — here it is the spot-versus-delivered reference.

A *zone* is a sub-field unit from [[spatial-realism#Field zones]]. A *work order* is a schedulable task from [[scheduler#Work orders]]. A *forward contract* locks price in [[marketing-channels#Forward contracts and collections]], and a *basis* in markets refers to spot versus delivered pricing in [[events-markets#Markets and prices]].

A bunch is the canonical sale unit for the flower enterprise, not a bushel — see [[flowers#Catalog identity and units]]. Confusing the two units is why market quote resolution fails closed on a mismatch rather than converting silently. A forward contract "locks price" but not delivery or grade: its settlement still runs through the market night pass and the buyer's standing.
