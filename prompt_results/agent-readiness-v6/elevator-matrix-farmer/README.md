# Elevator-matrix farmer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Elevator matrix, destination ranking, slot booking, ticket settlement, reputation and Night delivery-miss handling are source-supported with one-time ledger/NAV postings. Reputation now reaches cash through a live settlement call (V30-01 fixed). Residual gap: no public `rank_haul_destinations` tool exists (V30-02, verified absence, low).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day delivery-season probe was run; the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact) and does not prove this persona.

## Scope

Seven stages of prompt 30 §3: orientation, destination ranking, slot booking, settlement, reputation, missed windows, profit. Forward contracting, hedging, processing and direct channels are excluded except where a delivery decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Destination ranking | Fully functional by source | [stage-2-destination-ranking.md](stage-2-destination-ranking.md) |
| 3 | Slot booking | Fully functional by source | [stage-3-slot-booking.md](stage-3-slot-booking.md) |
| 4 | Settlement | Fully functional by source | [stage-4-settlement.md](stage-4-settlement.md) |
| 5 | Reputation | Fully functional by source | [stage-5-reputation.md](stage-5-reputation.md) |
| 6 | Missed windows | Fully functional by source | [stage-6-missed-windows.md](stage-6-missed-windows.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V30-02 (Low)** — verified absence: no public `rank_haul_destinations` tool; ranking is correctly exposed through `get_elevator_matrix` (`logistics.ts:757`) and engine `rankHaulDestinations` is internal-only.

## Now-fixed / re-verified fixed items

- **V30-01 — FIXED (re-verified).** Prior "reputation-priced settlement ticket helper is dead" claim no longer holds as a material gap: the live settlement path now calls `applyReputationTermsToSettlement(flooredPriceCentsPerUnit, buyerScore, ...)` at `logistics.ts:1662-1665`, so buyer reputation changes posted price/cash. The wrapper `elevatorSettlementWithReputation` (`elevator.ts:1198`) remains an unused convenience helper, but reputation terms are live through the wired call. No regression in current source.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
