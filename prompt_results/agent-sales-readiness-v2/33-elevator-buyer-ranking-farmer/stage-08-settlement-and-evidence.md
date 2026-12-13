# Stage 8 - Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (source-verified)

- **Cash and NAV.** A ranked sale settles through the real paths: `sell_spot` posts cash (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:750-779`), `haul_load` posts freight (`src/farmbench/tools/registry/logistics.ts:1238-1254`), haul completion posts handling (`src/farmbench/engine/crop-haul.ts:563-572`), `settle_elevator` posts the ticket cash (`logistics.ts:1904-2007`), and `computeNav` reads cash and inventory (`src/farmbench/engine/scoring.ts:1063-1069`).
- **Standing.** Sales record buyer reputation (`logistics.ts:1945`; `src/farmbench/engine/reputation.ts:264-271`) and missed windows lower delivery standing (`src/farmbench/engine/market-system.ts:1026-1134`).
- **Receivables.** None on the spot/elevator path; they belong to contract/deferred paths.

## What is broken or missing for an agent

### N33-07 - No 365-day evidence for the ranking loop

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, `scenarioSeed: 1`) does not assert buyer ranking, caller-basis rejection or competitor occupancy. Its crop sales use `sell_spot` with `scheduleHaul: true` in a run with no opening elevator (`src/farmbench/runner/scripted.ts:829-834`), where the scheduling branch is skipped (see prompt 32).
- The mechanic scenarios include no ranking scenario; the elevator settlement scenario is a synthetic lot (`scripted.ts:1199-1201`).
- This batch forbids running a probe or the test suite, so the 365-day end-to-end behaviour is **not re-probed**; it is argued from source.

### N33-01 / N33-03 consequences

- The ranked net revenue is not the settlement amount ([stage-07-realized-buyer.md](stage-07-realized-buyer.md)).
- The ranking's capacity filter can name an unbookable buyer ([stage-01-orientation.md](stage-01-orientation.md)).

## What a fixed-seed probe would have to show (not run here)

1. `get_elevator_matrix` ranks at least two buyers with different net revenue, and a caller basis passed to `settle_elevator` is echoed as ignored while the price uses the engine basis.
2. Booking the top-ranked buyer succeeds (or the ranking and the gate agree), the haul delivers to that buyer, and the settled cash equals the matrix's `settlementCents` for the same lot/day (it currently will not).
3. Changing competitor occupancy changes either the queue wait or the booked capacity in the ranking and the gate consistently.
4. A second sale after a standing change still ranks and settles with one standing adjustment.

## How to fix

- Share one pricing pipeline between ranking and settlement (N33-01).
- Unify the capacity readout (N33-03) and the standing/basis authority (N33-04).
- Model competitor occupancy as live state or document it as static (N33-02).
- Add the ranking scenario above to the reference year.

## Evidence

- Source symbols: `rankHaulDestinations`, `elevatorBuyerAlternatives`, `computeNav`, `settle_elevator`.
- Checked-in artifact: `docs/reference/scripted-year-baseline.json` (`scenarioSeed: 1`, 365 days). Not re-generated.
- No dispatcher probe, test suite or live model provider was run (batch rules).
