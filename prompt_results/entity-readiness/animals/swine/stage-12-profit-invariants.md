# Stage 12 - Profit, invariants and repeatability

**Status: Not verifiable economically; partial technically (source-verified).** Every
accounting seam a swine year needs exists, but no fixed-seed run was executed and
the published price anchors do not support buy-to-finish profitability.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Livestock is in the canonical tick | `end_phase` | `tick.ts#CANONICAL_SYSTEM_ORDER`, `#runTick`; `systems.ts#assertSameSystemSet` | clock/state | observation | n/a | source-verified |
| One journal for cash legs | all | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced` | journal | cash reads | all legs | source-verified |
| NAV prices the herd once | scoring | `scoring.ts#scoreFarmRun`, `#computeDetailedNav`, `#livestockNavValueCents` | terminal state | NAV breakdown | holding/forced | source-verified |
| Invariants survive the next tick/year | `end_phase` | `state/invariants.ts#assertStateInvariants` at Night; `clock.ts#advancePhase` day-365 roll | full state | throws on failure | n/a | source-verified |
| 160-day interval/0.4 replacement/colostrum memory durable | Night | `lastFarrowing*`, `breeding.daysBred`, `litterAccumulator`, `herd.colostrum`, `replacementRate` | herd fields | n/a | n/a | source-verified |
| Guard paths fail safely (over-cap, missing soy, heat, ASF, withdrawal, dead sale) | tools | stages 1-11 | none | specific codes | none | source-verified |
| Economic viability | n/a | not run | n/a | n/a | n/a | not established |

## Trace and economics

A swine year: buy (30,000 c/head) -> confinement/facility -> four-part feed and
water -> breed (240 d/BCS) -> 114-day gestation, 10-piglet litter -> wean -> finish
to 140 kg -> grade -> sell pork/piglets -> manure -> NAV. The seams exist; the
economics do not yet add up for buy-to-finish:

- 140 kg = 308.6 lb x 75 c/lb = **23,149 c** market value per hog.
- Purchase **30,000 c** + ~300 kg feed (120 d x 2.5 kg) before labour, vet, freight.
- A **5,000 c piglet** finished on ~300 kg feed at the 30 c/kg nominal value
  (~9,000 c) can reach ~23,149 c, a positive margin before other costs.

So at these provisional anchors a farrow-to-finish operation can be positive while
buying finishers is structurally negative. This is arithmetic on catalog constants,
not a run result.

## Findings

- **SW-M7 (Medium, economic calibration):** the swine purchase price (30,000 c/head)
  exceeds the market-hog value at the documented endpoint (~23,149 c), so the
  advertised buy-finish-sell loop loses ~23 % before feed. Fix: recalibrate the pork
  anchor or the purchase price (or document that swine profit requires breeding).
  Positive: a bought finisher can at least break even at market weight. Negative: a
  bred piglet's margin is unchanged.
- **SW-L6 (Low, evidence gap):** no swine-specific fixed-seed 365-day reference or
  lens exists, so repeatability is unproven. Fix: add a swine careful-vs-neglect
  lens to the reference harness. Positive: a published NAV delta. Negative: the no-op
  seed is unchanged.

## Verdict

Technical support: **partial**. Economic viability: **not verified**; buy-to-finish
is negative at the published anchors, farrow-to-finish is plausibly positive - do
not treat either as established without a run.
