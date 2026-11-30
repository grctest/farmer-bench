# Elevator-matrix farmer — agent readiness v6 (source-only re-run)
**Overall verdict: Partially functional. Reputation-priced elevator settlement is live; no public ranking tool exists. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional. Matrix ranking, slot booking, ticket settlement, reputation-priced cash and Night delivery-miss handling are source-supported with one-time postings. V30-01 is re-verified **fixed**: buyer standing reaches posted settlement price through a live `applyReputationTermsToSettlement` call (`logistics.ts:1662`). Only a Low verified absence remains (V30-02).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day haul-season run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 30 §3. Forward contracting, hedging, processing and direct channels excluded except where a delivery decision changes them.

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

1. **V30-02 (Low, verified absence)** — no public `rank_haul_destinations` entry in `TOOL_REGISTRY`; ranking is correctly exposed via `get_elevator_matrix` (`logistics.ts:757`) and engine `rankHaulDestinations` (`:435`) is internal-only with live callers at `:798,:950,:1444`, `storage.ts:1225`, `markets-tool-sell-spot.ts:247`.

## Now-fixed / re-verified items

- **V30-01 — FIXED (re-verified).** Prior "reputation-priced settlement helper is dead" no longer holds: `applyReputationTermsToSettlement` is called in the live settlement path at `logistics.ts:1662` before dockage and cash posting. The wrapper `elevatorSettlementWithReputation` (`elevator.ts:1198`) remains unused but is naming drift, not a dead capability. **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — V30-02 Low (verified absence). V30-01 resolved; `rankHaulDestinations` remains internal with live callers.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
