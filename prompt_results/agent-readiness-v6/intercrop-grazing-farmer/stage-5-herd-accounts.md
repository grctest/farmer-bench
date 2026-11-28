# Stage 5: Herd accounts — intercrop-grazing-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

Grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then through `allocateSequentialShares`, `reserveCoverageDays`, `advanceHerdForTick`; whether `manureHandlingEconomics` has a live caller in settlement.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Grazing and herd status tools are single provider-visible registrations | source-verified |
| Reachable | Requires a living ruminant herd | source-verified |
| Executed | `grazeCoverCrop` credits herd reserves and `manureKg`; Night `advanceHerdForTick` consumes persisted reserves | source-verified |
| Effective | `allocateSequentialShares`/`reserveCoverageDays` use the same persisted reserve quantities | source-verified |
| Observable | `get_herd_status` reports reserves, quality, bcs trend, alerts | source-verified |
| Settled | No handling charge: `manureHandlingEconomics` has no production caller | source-verified |
| Repeatable | Reserve depletion is deterministic per head | source-verified |

## Positive path

Grazed forage raises herd feed reserve/value and manure N; Night settlement draws condition and mortality from those persisted quantities.

## Negative / guard path

A short reserve produces specific alerts rather than caller-forged values. **L-60-3:** manure return banks N/feed value but no equipment/labour/haul handling cost is posted.

## Exact source citations

- src/farmbench/engine/intercropping.ts#grazeCoverCrop
- src/farmbench/engine/grazing.ts#manureHandlingEconomics (no callers)
- src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares#reserveCoverageDays#NOMINAL_FEED_VALUE_CENTS_PER_KG
- src/farmbench/engine/livestock-tick.ts#advanceHerdForTick

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **L-60-3 (Low):** `manureHandlingEconomics` dead helper.
