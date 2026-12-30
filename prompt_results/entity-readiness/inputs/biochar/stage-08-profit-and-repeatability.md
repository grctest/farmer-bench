# Stage 8 — Profit, invariants and repeatability

**Verdict: Not functional (economics not evidenced; technical persistence
close to functional)**

## Scope

Reconcile a fixed-seed year for `biochar` through purchase and application cost
against the yield/quality gained, repeat a second season to prove state
persistence and `assertStateInvariants` holds, and report technical support and
economics separately.

## Technical support (source-verified)

| Gate | Symbol | Observation | Evidence class |
|---|---|---|---|
| Tick validation | `tick.ts#runTick` (L83-L124) | `assertStateInvariants(current)` runs each tick by default; `assertSummaryInvariants` runs first | source-verified |
| Dispatcher validation | `runner/dispatcher.ts` post-handler | `assertStateInvariants(nextState)` after every mutating tool | source-verified |
| Ledger balance | `ledger.ts#postLedgerEntry` (L150), `#accountBalanceCents` (L418) | balanced double entry; `cashCents` derived from the ledger | source-verified |
| Scoring | `scoring.ts#scoreFarmRun` (L1408), `#computeNav` | NAV = cash + ledger receivables + inventory at book value + machines + structures … ; `inventory` contributes `lot.valueCents`; **amendment records contribute nothing** | source-verified |
| Expense treatment | `ledger.ts` L92 | `fertilizer` is an `expense` account; the biochar cost is recognised immediately | source-verified |
| Multi-year persistence | `amendmentDurationDays` (L179), `isActiveAmendment` (L200), `amendmentEndOrdinal` | absolute ordinals `appliedYearIndex*365 + appliedDay + durationDays`; a 730-day biochar survives the year boundary even though `untilDay` is capped at 730 | source-verified |
| Invariant on persisted records | `invariants-extra.ts` L566-L578 | closed id, day bounds, `untilDay ≤ 730`, count ≤ 6; does **not** validate `appliedYearIndex`, `durationDays`, `untilYearIndex` (B-10) | source-verified |
| Repeatability of a 2nd season | `runTick` clock continues; ordinal comparison is year-aware | structurally supported; **no committed test exercises a second season for biochar** | source-verified (structure) / committed-artifact (unit tests cover only the day-365/730 window) |
| Record pruning | none | after the 6th application the field is permanently capped (B-5) | source-verified |

## Economics (source arithmetic; **not** a profitable demonstration)

All figures are source-derived for the standard opening (field `F-001`, 40
acres, starting cash $100,000) and must not be read as a runtime result.

- Cost: `9,800¢/acre × 40 = 392,000¢` at the catalog price; `coop_standard`
  bulk tier ≥10 units gives 4%, i.e. `376,320¢` at order time. Either way the
  full cost is an immediate `fertilizer` expense. If the agent buys the lot and
  applies it exactly, the cash is already spent and the apply step credits
  inventory (no second cash). If the purchased units do not exactly cover
  `field.acres`, the apply step charges cash **again** and leaves the lot
  untouched (B-2).
- Effect: `amendmentUptakeFactor = 1.07` multiplies the daily *physical* quality
  component; `amendmentWaterFactor = 1.12` multiplies the daily *water* quality
  component. Both components are clamped, and cumulative quality is clamped to
  `[0,1]`. There is no soil-water, pH, organic-matter or leaching change.
- Ceiling: the largest possible improvement is bounded by the 1.07/1.12
  multipliers on two of the daily-quality components. At a high base quality
  (components already near 1) the gain approaches zero. At a low base quality
  the gain can approach the multipliers, but the harvested value effect is
  `quality.valueFactor` (published band 0.75-1.2, `crop-quality.ts` L281) and
  the yield effect is through `cumulativeQuality`.
- Break-even: for a representative 40-acre corn crop (~$81,000 gross at 180
  bu/ac × 450¢), the $3,920 gross cost needs roughly a +4.8% revenue gain; for
  lower-value crops the required gain is much larger. Whether the quality
  multipliers can produce that depends on the base quality and on crop
  settlement, which the audit did not solve through the dispatcher.
- Horizon mismatch: the 730-day effect spans **two** 365-day years, but the
  scored horizon is 365 days and the record has no NAV value. The second year's
  benefit is outside the score; the full cost is inside it (B-4).
- No committed artifact or source helper reconciles cost against the realized
  yield/quality gain.

## Gate result

- **Technical support**: the record persists across year ordinals and the
  invariants hold. The out-of-window path (B-1) and the lifetime cap (B-5) are
  the remaining technical defects.
- **Economic viability**: **not demonstrated**. Source arithmetic suggests the
  cost is likely net-negative within the 365-day horizon; no fixed-seed
  reconciliation exists; runtime behaviour was not re-probed.
- **Repeatability**: a second season is structurally supported by the ordinal
  arithmetic (`appliedYearIndex`/`durationDays`), but no committed test covers a
  repeated biochar season and no dispatcher probe was run.
