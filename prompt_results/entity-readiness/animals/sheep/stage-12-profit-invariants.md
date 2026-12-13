# Stage 12 - Profit, invariants and repeatability

**Status: Not verifiable economically; partial technically (source-verified).** The
accounting seams a 365-day sheep year needs exist (ledger, NAV, scoring, invariants,
year boundary), but no fixed-seed run was executed and the provisional prices do not
establish flock profitability.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Tick choke point includes livestock | `end_phase` | `tick.ts#CANONICAL_SYSTEM_ORDER` (livestock slot), `#runTick`, `systems.ts#assertSameSystemSet` | clock, state | observation | n/a | source-verified |
| Ledger is the only money writer | all | `ledger.ts#postLedgerEntry` (balanced, monotonic POST ids), `#accountBalanceCents`, `#assertLedgerBalanced` | journal | cash readouts | all cash legs | source-verified |
| NAV prices the flock once | scoring | `scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#livestockNavValueCents` (head/health/condition rescaled, capped 1.5x/1.2x) | terminal state | NAV breakdown | holding/forced bases | source-verified |
| Invariants survive the next tick/year | `end_phase` | `state/invariants.ts#assertStateInvariants` at Night close; `clock.ts#advancePhase` rolls day 365 | full state | failure throws | n/a | source-verified |
| Annual clip gate is durable across years | shear | `woolLastShearYearIndex` compares year index; lot id includes year | herd + inventory | `ALREADY_SHEARED` in-year, allowed next year | n/a | source-verified |
| Gestation/litter/replacement memory durable | Night | `breeding.daysBred`, `litterAccumulator`; `SPECIES_GROWTH_CURVES.sheep.replacementRate=0.2` (projection) | herd | n/a | n/a | source-verified |
| Guard paths fail safely (out-of-range, mineral-mix, second shear, withdrawal sale) | tools | stages 1-11 citations | none | specific codes | none | source-verified |
| Economic viability for a fixed seed | n/a | not run | n/a | n/a | n/a | not established |

## Trace

A full sheep year would be: buy 8-80 head (cash debit) -> assign pasture/paddock ->
feed hay + sheep-mineral (or graze) -> water -> breed (240 d/BCS gate) -> 147-day
gestation with a 1.5-litter birth -> tag/deworm/shear -> sell lamb/wool/cull ->
manure -> NAV. Each leg has a source-verified settlement seam, and the year boundary
is structural (`clock.ts#advancePhase`, `absoluteRunDay`). What is missing is a
fixed-seed run proving the sequence completes without harness faults and that it
is profitable; the reference artifact is not sheep-specific and is dated evidence.

## Findings

- **SHP-23 (Low, evidence gap):** no sheep-specific fixed-seed 365-day reference exists, so "repeatable and economical" is unproven. A committed sheep lens (careful vs neglect) in `docs/reference/scripted-year-baseline.json` would make the wool/lamb/copper deltas auditable. Positive: a published sheep NAV delta. Negative: an unchanged no-op seed.
- Repeating-cycle risk: SHP-07 (re-breed age gate) limits a second lamb crop within a year; the annual shear gate itself is durable.

## Verdict

Technical support: **partial**. Economic viability: **not verified** - do not
infer flock profitability from the scripted reference or one seed.
