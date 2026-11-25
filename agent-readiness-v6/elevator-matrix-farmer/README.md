# Elevator-matrix (harvest-delivery) farmer — agent readiness v6 (source-only)

A current-source audit of the grain-logistics matrix through the public tool surface. Findings were re-derived from source; no runtime success is claimed.

**Overall verdict: Partially functional**

- **Technical support:** Partially functional — elevator ranking, receiving-capacity booking, haul work orders, ticket settlement, standing-adjusted elevator terms and Night window misses are wired, but the Night limit-order path can sell a lot without lien or identity gates and sell_spot does not blend missed-window standing.
- **Economic viability:** Not verifiable — no fixed-seed 365-day delivery season was run; net-of-haul advantage is not measured.

## Scope

The seven stages of prompts/30-elevator-matrix-farmer.md §3: orientation, destination ranking, slot booking, settlement, reputation, missed windows and profit. Forward contracts, hedging, processing and direct channels are excluded except where a delivery decision changes them.

## Method and evidence

- Read the assigned prompt in full, the non-test `lat.md/` implementation map, root `README.md` and `CHANGELOG.md`, then traced current `src/` source only. Prior `agent-readiness*/` reports were consulted, where available, only after current-source analysis and only as leads; no v1–v5 verdict was copied as authority.
- No `bun test`, full check chain, CLI command, script, runtime probe, or live provider was run. Dispatcher/schema success is **not** claimed; a source-only audit can establish a defect or impossibility but cannot prove runtime success.
- Evidence labels: source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.
- Audit frame recorded in every document: seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.
- Concurrent-remediation caveat: a parallel session was editing source under consolidated plan A1–A16. Planned fixes were treated as pending unless already visible in this snapshot; a finding mapped to an action ID may be closed later. Re-check live source before claiming any item remains open.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Destination ranking | Partially functional | [stage-2-destination-ranking.md](stage-2-destination-ranking.md) |
| 3 | Slot booking | Partially functional | [stage-3-slot-booking.md](stage-3-slot-booking.md) |
| 4 | Settlement | Partially functional | [stage-4-settlement.md](stage-4-settlement.md) |
| 5 | Reputation | Partially functional | [stage-5-reputation.md](stage-5-reputation.md) |
| 6 | Missed windows | Partially functional | [stage-6-missed-windows.md](stage-6-missed-windows.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

- **V30-01 (High)** — src/farmbench/engine/market-system.ts#settleLimitOrdersNight; src/farmbench/tools/registry/markets.ts#place_limit_order; src/farmbench/engine/lender.ts#lienSaleGuard; src/farmbench/engine/market-sale-paths.ts#sellSpotLot
- **V30-02 (Medium)** — src/farmbench/tools/registry/logistics.ts#settle_elevator; src/farmbench/tools/registry/markets-tool-sell-spot.ts#sellSpotToolEntries; src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses; src/farmbench/engine/reputation.ts#getReputationScore
- **V30-03 (Low)** — src/farmbench/tools/registry/logistics.ts#get_elevator_matrix; src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS; src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor

## Detail

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact fixes and proposed regressions.
- [verification.md](verification.md) — documents/source read, evidence classes, limits and unresolved checks.
