# Processing-and-auction-market farmer — agent readiness v6

## Overall verdict

**Partially functional.** Processor receivables, auctions, cull settlement and the authoritative sale gate reach real cash and inventory in current source. The outlet-routing strategy is weakened by caller-controlled processor capacity/weight bounds in one handler, a bounded caller bid-spread lever, unwired herd-scale capacity helpers and a settlement branch that can defer same-year pickups. Economic viability is **not verifiable** from source alone.

- Technical support: Partial — outlet loop is wired but capacity/economics are not single-sourced across handlers.
- Economic result: Not verifiable — no fixed-seed 365-day run executed; committed artifacts carry no outlet-routing band.

## Scope

One narrow strategy: routing spent layers, culls and meat animals between processor slots and auctions respecting capacity, commissions and gates over 365 days. Out of scope: breeding, feeding, health programmes and finished-goods processing (prompt section 5).

## Method and evidence

Read `prompts/73-processing-auction-market-farmer.md` in full, non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, then current source. Traced registry → schemas/fallbacks → dispatcher → handlers → engine → Night → observation → ledger/scoring → invariants. Prior reports used only as leads after current-source analysis. No tests, check chain, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 1 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Processor path | Partially functional | [stage-2-processor-path.md](stage-2-processor-path.md) |
| 3 Auction path | Partially functional | [stage-3-auction-path.md](stage-3-auction-path.md) |
| 4 Sale gates | Partially functional | [stage-4-sale-gates.md](stage-4-sale-gates.md) |
| 5 Weight advice | Partially functional | [stage-5-weight-advice.md](stage-5-weight-advice.md) |
| 6 Settlement | Partially functional | [stage-6-settlement.md](stage-6-settlement.md) |
| 7 Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- **PA-01 (High):** `manage_livestock action=processor_delivery` trusts caller `dailyCapacityHead`/`minWeightKg`/`maxWeightKg` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:521-557`).
- **PA-02 (Medium):** `processorDailyCapacity`/`processorCapacityGate` have no live callers.
- **PA-03 (Medium):** auction handler applies a bounded caller `bidSpreadFraction` up to 0.16 to seeded bids (`registry-livestock-depth.ts:347-386`).
- **PA-04 (Medium):** `settleDueProcessing` settles same-year dues only when no cross-year item is due (`src/farmbench/engine/market-system.ts:721-731`).

## Links

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
