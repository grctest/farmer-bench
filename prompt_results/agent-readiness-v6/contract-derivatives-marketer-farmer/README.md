# Contract and derivatives marketer — agent readiness v6 (source-only re-run)

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` by direct reads. Prior v6 text (`b22a8a34`) is **historical** only; all claims re-derived from current source.

**Frame (every artifact):** seed 1 (persona parameter; dispatcher run NOT executed) · rulesetId `standard` · opening default/base (not probed) · horizon 365 days (1460 ticks). Evidence: **source-verified** unless labelled **committed-artifact**/**historical**. No **runtime-probed** claim.

## Overall verdict: Partially functional

- **Technical support:** Partially functional — upgraded from the prior **Not functional**. The prior Critical money-mint path is **FIXED**: `settle_option` now returns `ALREADY_SETTLED` for non-open positions (`advanced-systems.ts:879-885`), `optionSettlementCashFlowCents` returns all-zero flows for non-open/zero-cash settlements (`options.ts:477-483`), and settled records clear `marginCents` (`options.ts:424,438`). Contract sign/roll/cancel/collection and plans/forecasts remain source-supported. Two residual seams: the physical-grain hedge constraint is persona intent with no enforced gate (V35-02, Medium) and market read-tool owner citations are stale (V35-03, Low).
- **Economic viability:** Not verifiable from source alone. No fixed-seed 365-day marketing run; the committed reference year is unprofitable on seeds 1–3 (root README, **committed-artifact**) and does not prove this persona.

## Scope

Seven stages of prompt 35 §3. Co-op membership/patronage, crop production depth and processing excluded except where a marketing decision changes them.

## Severity counts (current)

| Severity | Count |
|---|---|
| Critical | 0 |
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
| 5 | Options hedge | Partially functional | [stage-5-options-hedge.md](stage-5-options-hedge.md) |
| 6 | Plans and forecasts | Fully functional by source | [stage-6-plans-forecasts.md](stage-6-plans-forecasts.md) |
| 7 | Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. **V35-02 (Medium)** — `open_option` (`advanced-systems.ts:688-757`) validates catalog contract/side/quantity/strike but performs no inventory, forward-contract or physical-exposure check; the hedge-only persona constraint is intent, not a gate.
2. **V35-03 (Low)** — market read tools cited under stale owners: `get_market_prices` is in `observe.ts:856`, `get_market_standing` in `market-channels.ts:311`, `get_options` in `advanced-systems.ts:170`.

## Now-fixed / re-verified items

- **V35-01 — FIXED (Critical resolved, re-verified).** The prior "second `settle_option` re-releases margin and mints cash" path no longer reproduces: the handler returns `ALREADY_SETTLED` before any ledger work (`advanced-systems.ts:879-885`), `optionSettlementCashFlowCents` returns all-zero flows when the position is non-open or cash is zero (`options.ts:477-483`), and `settleOptionPosition` clears `marginCents` on the settled record (`:424,438`). Caller `underlyingPriceCents`/`exercise` are reported in `ignoredArgs` (`:898-901`). **source-verified.**

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Medium 1, Low 1 open finding(s). Resolved: V35-01 — repeated-settlement money-mint (Critical). No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
