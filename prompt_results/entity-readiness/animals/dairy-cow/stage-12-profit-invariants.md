# Stage 12 - Profit, invariants and repeatability

**Status: Not verifiable economically; partial technically (source-verified).** The
ledger, NAV, invariant, tick and year-boundary seams exist, but no fixed-seed dairy
year was run, and the milk price anchor is contested (DC-03).

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Livestock in the canonical tick | `end_phase` | `tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `systems.ts#assertSameSystemSet` | clock/state | observation | n/a | source-verified |
| One balanced journal | all | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`, `#accountBalanceCents` | journal | cash reads | all legs | source-verified |
| NAV prices the herd once | scoring | `scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#livestockNavValueCents` | terminal | NAV breakdown | holding/forced | source-verified |
| Invariants survive the next tick/year | `end_phase` | `invariants.ts#assertStateInvariants` at Night; `clock.ts#advancePhase` | full state | throws | n/a | source-verified |
| Lactation/repro/genetics/mastitis memory durable | Night | `lactationDay`, `breeding.daysBred`, `herd.scc`/`mastitis`, genetics ledger | herd fields | n/a | n/a | source-verified |
| `lactationCurveFraction` is the daily curve | doc | `dairy-operations.ts#lactationCurveFraction` has no caller; `dailyMilkKg` uses Wood | n/a | n/a | n/a | source-verified |
| Guard paths fail safely (over-cap, missing TMR, hot tank, mastitis, withdrawal, HPAI, dead sale) | tools | stages 1-11 | none | specific codes | none | source-verified |
| Economic viability | n/a | not run | n/a | n/a | n/a | not established |

## Trace and economics

A dairy year: buy 6-40 cows at 200,000 c -> freestall/parlor/tank -> TMR + water ->
milk on a schedule -> breed 283-day gestation -> dry off -> sell milk, calves and
cull cows -> manure -> NAV. At 25 lb/day and 42 c/lb a cow grosses ~1,050 c/day
(~320,000 c over 305 days) against a 200,000 c purchase and feed/labour, which
looks strongly positive. At the documented 19 c/lb anchor the gross is ~475 c/day
(~145,000 c over 305 days), which is far tighter. The 2.2x discrepancy (DC-03) is
the single biggest swing factor in dairy economics.

## Findings

- **DC-03 (High):** contested milk anchor - see stage 8.
- **DC-09 (Low):** `dairy-operations.ts#lactationCurveFraction` is documented as the
  daily lactation curve but has no caller; `dailyMilkKg` evaluates the Wood curve
  instead. Fix: delete it or make the documentation name Wood as the live curve.
  Positive: docs and code name one curve. Negative: no state change.
- **DC-16 (Low):** no dairy-specific fixed-seed 365-day reference/lens exists, so
  repeatability is unproven. Fix: add a dairy careful-vs-neglect lens.
  Positive: a published NAV delta. Negative: the no-op seed is unchanged.

## Verdict

Technical support: **partial**. Economic viability: **not verified** - the sign
depends on which milk anchor is authoritative; do not infer profitability from
either number without a fixed-seed run.
