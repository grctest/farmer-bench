# Stage 9 — Profit, invariants and repeatability

**Verdict: Not verifiable.** No fixed-seed dispatcher run was performed; economics are not established. Invariant and persistence mechanics are source-verified.

## Evidence matrix

| Gate | Status | Evidence / exact symbol |
|---|---|---|
| NAV counts the line once | Pass | `engine/scoring.ts#computeNav` sums `state.structures` through `structureNavBasisCents` (`scoring.ts:790-796`); line structure `resaleValueCents = 5_600_000` at condition 100. |
| NAV counts finished lots once | Pass | `inventory` bucket sums `lot.valueCents` for every lot including `processed_freezing` (`scoring.ts:771-779`); raw-to-finished transfer is implicit in lot rows, cost posted once to inventory/cash. |
| Harvest/Normalized invariant survives tick | Pass | `engine/state/invariants.ts:158` calls `assertValueAddedState`; `engine/tick.ts#runTick` runs the normal phase/Night loop where `advanceProcessingNight` fires (`labor-system.ts:533`). |
| Persistence across phase/year boundary | Pass | Lines, batches, `batchSequence`, `processedDayKey` live in `state.extendedSystems.valueAdded`; `nextSequenceAfter` retains the high-water mark after sold/disposed batches are pruned (`value-added-processing.ts:1055-1059`, `activeProcessingBatches:721-731`). |
| Second season repeatable | Pass (structural) | No year reset removes lines/batches; a second build of `freezing` is refused with `ALREADY_INSTALLED`, and a second batch uses a fresh sequence. Not runtime-probed. |
| Economic profitability | **Not established** | No fixed-seed 365-day run; published scripted reference driver does not exercise this line. Source-derived arithmetic below is conditional, not a profit proof. |

## Source-derived unit arithmetic (source-verified; NOT a runtime result)

For one full 300 kg/day pass on a `freezing` line, assuming a raw produce lot is actually available:

| Term | Calculation | Cents |
|---|---|---|
| Capital charge (once) | `PROCESSING_LINES.freezing.capitalCents` | 5,600,000 |
| Raw input consumed | 300 kg × source lot book value/kg | variable (e.g. 200¢/kg → 60,000) |
| Labour | 300 kg × 6 min/kg × `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` (25) | 45,000 |
| Energy | 300 kg × 480¢/kg | 144,000 |
| Total transformation cost | labour + energy | 189,000 |
| Output mass | floor(300 × 0.97) = 291 kg | — |
| Gross sale revenue | 291 kg × 1,500¢/kg (`frozen` grade discount 0) | 436,500 |
| Processing margin (excl. raw input) | 436,500 − 189,000 | 247,500 |
| Margin less example raw input (60,000) | — | 187,500 |

Capital recovery is ≈ 22.6 full passes ignoring raw input cost, ≈ 29.9 passes at the example 200¢/kg input. Batches are capped at 24 active; shelf life 180 days, and an unsold lot is haircut 60% at expiry. These figures prove only positive *unit* economics conditional on raw lots; they do not prove a 365-day path, a seed-specific profit, or buyer-standing/delivery-penalty outcomes.

## Complete trace

- **Public tool/action and schema**: n/a for settlement mechanics; `get_nav_breakdown` read for NAV.
- **Registration/availability**: `get_nav_breakdown` is an `observability` read tool (phase `*`).
- **Handler**: `scoring.ts#computeNav`, `state/invariants.ts#assertStateInvariants`.
- **Engine mutation**: none in this stage — settlement occurs at build/process/sale/spoilage time.
- **Scheduler/Night caller**: `advanceProcessingNight` runs Nightly; scoring runs at snapshot/season end.
- **Persisted state/invariants**: all value-added seams are ordinary persisted fields; no transient-only state.
- **Observation/alert**: `get_nav_breakdown` publishes the `structures` and `inventory` buckets.
- **Ledger/NAV settlement**: balanced postings at each action; NAV reconciles (`reconcileNavBreakdown`).
- **Evidence class**: source-verified for mechanics; economics **not runtime-probed** and not established.

**Resolved since prior audit**: CL-01/CL-02 verified — labour is charged as `consumedKg × labourMinutesPerKg × 25` with no `/60` (`value-added-processing.ts:1019-1023`), and finished goods are not capped at book value (`market-sale-paths.ts:556-559,694-695`).
