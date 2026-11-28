# Contract and derivatives marketer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b22a8a34` (2026-11-28 01:32 UTC), by direct reads after commits `d65e9624` and `b22a8a34`. Prior v6 deliverables (2026-11-27 20:11) are **historical** leads only; every gap below was re-opened in current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` (default) · opening scenario: default/base opening state (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified**, **committed-artifact**; **historical** for prior text. No **runtime-probed** claim.

## Overall verdict: Not functional

- **Technical support:** Not functional. A caller-reachable money-mint/state-corruption path remains live at `settle_option`: a second settlement of an expired/exercised short re-posts margin release (V35-01, Critical, source-derived arithmetic). The physical-grain hedge constraint is persona intent with no enforced gate (V35-02, Medium), and market read-tool ownership citations are stale (V35-03, Low). Contract signing/roll/cancel/collection mechanics are otherwise source-supported.
- **Economic viability:** Not verifiable from source alone. The Critical defect means any persona profit figure from such a run would be unreliable; no fixed-seed 365-day probe was run, and the committed reference year is unprofitable on seeds 1–3 (root README, committed-artifact).

## Scope

Seven stages of prompt 35 §3: orientation, locking price, living with contracts, collection, options hedge, plans/forecasts, profit. Co-op membership/patronage, crop production depth and processing are excluded except where a marketing decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 0 |
| Medium | 1 |
| Low | 1 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Fully functional by source | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Locking price | Fully functional by source | [stage-2-locking-price.md](stage-2-locking-price.md) |
| 3 | Living with contracts | Fully functional by source | [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md) |
| 4 | Collection | Fully functional by source | [stage-4-collection.md](stage-4-collection.md) |
| 5 | Options hedge | Not functional | [stage-5-options-hedge.md](stage-5-options-hedge.md) |
| 6 | Plans and forecasts | Fully functional by source | [stage-6-plans-forecasts.md](stage-6-plans-forecasts.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V35-01 (Critical)** — `settle_option` (`advanced-systems.ts:860-988`) guards only that `positionId` resolves; `settleOptionPosition` returns zero-cash for non-open positions (`options.ts:398-405`) but `optionSettlementCashFlowCents` still returns `marginReleaseCents = position.marginCents` for a short (`:480-481`), and the handler posts it again (`:946-964`) while replacing the position with a non-open record that retains `marginCents`. A second call mints cash / corrupts the margin ledger. Source-derived arithmetic; no runtime probe.
2. **V35-02 (Medium)** — `open_option` validates catalog contract/side/quantity/strike but no inventory/forward/physical-exposure check (`advanced-systems.ts:685-745`; `options.ts#openOptionPosition:201`). The hedge constraint is persona intent, not an enforced gate.
3. **V35-03 (Low)** — Market read tools cited under stale owners: `get_market_prices` is in `observe.ts:832`, `get_market_standing` in `market-channels.ts:311`, `get_options` in `advanced-systems.ts:167`.

## Now-fixed / re-verified fixed items

- None of the prior V35 findings were resolved in current source. All three were re-opened; V35-01 remains Critical.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
