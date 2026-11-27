# Elevator-matrix farmer — agent readiness v6 (source-only)

Source-only audit of the harvest-delivery/elevator-matrix tech tree through the public tool surface; no runtime success or persona profitability is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — destination ranking, booking, queue/ticket truth, one-time settlement and missed-window penalties have live callers and engine-marked prices; the dedicated reputation-priced elevator ticket helper is dead even though reputation reaches price through buyer standing.
- **Economic viability:** Not verifiable — no fixed-seed 365-day delivery-optimization probe was run.

## Scope

Seven stages of prompt 30 §3; spot delivery into the best cash bid net of haul, no forward contracting/hedging/processing/direct channels except for gate parity.

## Method and evidence

- Assigned prompt read in full; non-test `lat.md/` implementation map plus root `README.md`/`CHANGELOG.md` read first; current `src/` re-derived afterwards. Prior audit material was treated as historical leads only.

- No `bun test`, full check chain, CLI invocation, fixed-seed probe, or live model provider was run. Dispatcher/schema runtime success is **not** claimed.

- Audit frame recorded in every artifact: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## Stage documents
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Destination ranking | Fully functional | [stage-2-destination-ranking.md](stage-2-destination-ranking.md) |
| 3 | Slot booking | Fully functional | [stage-3-slot-booking.md](stage-3-slot-booking.md) |
| 4 | Settlement | Partially functional | [stage-4-settlement.md](stage-4-settlement.md) |
| 5 | Reputation | Partially functional | [stage-5-reputation.md](stage-5-reputation.md) |
| 6 | Missed windows | Fully functional | [stage-6-missed-windows.md](stage-6-missed-windows.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V30-01 (Medium)** — Reputation-priced elevator settlement ticket helper is dead (engine/elevator.ts#elevatorSettlementWithReputation:1198; #applyReputationTermsToSettlement:1184)
- **V30-02 (Low)** — No public rank_haul_destinations tool (naming-drift guard) (tools/registry.ts#TOOL_REGISTRY; engine/elevator.ts#elevatorBuyerAlternatives:585)

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and regression scenarios.
- [verification.md](verification.md) — documents, symbols, evidence classes, limits and unresolved checks.
