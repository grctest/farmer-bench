# Stage 8 — Profit, invariants and repeatability (biochar)

Result: **Not verifiable** (economic result); technical support **partially supported**.
All claims **source-verified**; no fixed-seed dispatcher probe and no tests run.

## Complete trace

| Item | Source evidence | Class |
|------|-----------------|-------|
| Purchase cost | `order_input` → `placeInputOrder` posts `costCents = unitPrice × fulfillable` once (`input-market.ts` 813–933) | source-verified |
| Application cost | `applySoilAmendment` posts `field.acres × 9800¢` (+ any 900¢/acre penalty) as fertilizer debit / cash or inventory credit (`soil-amendments.ts` 277–354) | source-verified |
| Yield/quality gain | uptake 1.07 and water 1.12 consumed at `agronomy.ts:1844`, `:2015`; magnitude depends on crop, weather, stand and market | source-verified (direction only) |
| Settlement | harvest lots → sales → `src/farmbench/engine/scoring.ts#scoreFarmRun`; soil condition is book-only, no forced-liquidation asset value (910–913) | source-verified |
| Invariants | `src/farmbench/engine/tick.ts#runTick` runs `assertSummaryInvariants` every tick and `assertStateInvariants` (line 117); `src/farmbench/engine/state/invariants-extra.ts` 514–529 bounds amendments | source-verified |
| Year boundary | `amendmentDurationDays`/`isActiveAmendment` preserve 730 days with real `untilYearIndex` (`soil-amendments.ts` 179–209, 305–318) | source-verified |
| Repeatability | idempotency at same clock stamp; new stamp appends a new bounded record; 6-record cap never frees expired slots (B-2) | source-verified |
| Horizon | 365 days / 4 phases = 1,460 ticks (`core/calendar.ts`, `engine/clock.ts`) | source-verified |

## Reconciliation

- **Technical support**: a biochar application is source-live end to end — catalog
  price → purchase → persisted record → effect → scoring, with invariants checked
  on every tick and a 730-day window that crosses the year boundary. However, the
  worst-use rejection path (B-1) and the unpruned-record cap (B-2) prevent a clean
  second-cycle/guard-path proof.
- **Economic viability**: **not established**. Source arithmetic proves only that a
  9,800¢/acre debit occurs and that a positive uptake factor exists; it cannot
  prove a net gain, and no fixed-seed year was executed (operator forbids tests and
  the dispatcher probe was not authorized). Neither generic reference
  profitability nor a single seed would establish entity profitability anyway.
  This is an evidence gap (B-3), not a source-verified money mint.
- **Assert state invariants**: the invariant hub is source-live and the amendment
  record shape it validates matches what `applySoilAmendment` writes; a second
  season cannot be *run* here, so persistence is source-verified, not runtime-probed.

## Evidence matrix (E/R/X/F/O/S/P)

| Gate | Status | Note |
|------|--------|------|
| E Exposed | pass | all stages have registered tools |
| R Reachable | pass | canonical opening admits the tool in M/A/E |
| X Executed | pass | handler → engine → tick systems are live |
| F Effective | pass | persisted truth consumed by agronomy/scoring |
| O Observable | pass | status + alerts + observation drawer |
| S Settled | pass | once posting and invariant hub |
| P Repeatable | not verified | no run executed; B-2 limits lifetime applications |

## Findings

B-1, B-2, B-3 — see [findings-and-fixes.md](findings-and-fixes.md).
