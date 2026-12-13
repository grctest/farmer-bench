# Elevator-matrix farmer - agentic readiness audit (re-run)

Source-only audit of the harvest-delivery-optimizer persona (rank haul
destinations, book receiving slots, manage grade/moisture dockage) against
current source. No runtime probe was run.

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (`src/farmbench/engine/run-config.ts:241`)
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`)
- Horizon: 365 days
- Runtime: **not re-probed** (no public-dispatcher probe authorized)

## Verdict

**Partially functional.** Technical support and economics are reported
separately.

- **Technical support:** the elevator loop is largely live. `get_elevator_matrix`
  is now registered (`src/farmbench/tools/registry/logistics.ts:801`), ranking,
  booking, hauling, settlement, misses and reputation all have real handlers,
  and settlement marks to engine values while rejecting caller prices. The
  remaining gaps are capacity truth split across three public readouts, a
  booking-selection ambiguity, a preview ticket that omits settlement stages,
  and a delivery-miss penalty fund that is cleared in the same Night pass.
- **Economic viability:** **not established**. Net-of-haul destination choice
  has real postings, but no fixed-seed 365-day run exists in this re-run and
  source cannot prove the persona profitable.

## Documents

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-destination-ranking.md](stage-2-destination-ranking.md) | Destination ranking |
| [stage-3-slot-booking.md](stage-3-slot-booking.md) | Slot booking and hauling |
| [stage-4-settlement.md](stage-4-settlement.md) | Settlement and outlet parity |
| [stage-5-reputation.md](stage-5-reputation.md) | Reputation and standing |
| [stage-6-missed-windows.md](stage-6-missed-windows.md) | Missed delivery windows |
| [stage-7-profit.md](stage-7-profit.md) | Profit, repeat, durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, fixes, regressions |
| [verification.md](verification.md) | Verified/not verified, queries, limits |

## Evidence labels

`source-verified`, `committed-artifact`, `runtime-probed`, `historical`. Every
claim here is `source-verified` unless stated otherwise.

## Prior-finding status re-derived from source

- V30-01 (reputation-priced settlement) - **resolved**: `getBuyerStanding`
  (`src/farmbench/engine/buyer-standing.ts:113-165`) feeds every priced outlet,
  and `applyReputationTermsToSettlement`
  (`src/farmbench/engine/elevator.ts:1315-1328`) adjusts the elevator price.
- V30-02 (no public ranking/summary tool) - **resolved**: `get_elevator_matrix`
  is registered (`logistics.ts:801`), phase `*`, read-only, ranking plus
  capacity/dockage preview.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |
