# Supplier-standing shock-hedger farmer — agent readiness v6 (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** quote advertises uncapped 100% fill while orders apply standing/stock (SUP-01). **Still open:** SUP-01 Medium. **Resolved since prior audit:** none (no prior folder); shock/hold/expiry wiring live.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.

**Re-run metadata:** Re-audited 2026-11-28 against current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e` (2026-11-28 21:23 UTC). No earlier v6 folder existed for this persona; findings are formed from direct current-source reads. Prior audit folders are **historical** leads only. No source, test, config, catalog, `lat.md/`, prompt, or golden artifact was modified.

## Overall verdict: Partially functional

Order-path standing, rationing, substitution, hold/clear and expiry are live and state-derived. One **source-verified Medium** gap: the public `get_input_market_quote` readout computes `available` without the persisted supplier standing factor or stock cap that `placeInputOrder` applies, so the quote overstates what the agent can actually order.

Economic viability: **Not verifiable from source alone.** No fixed-seed 365-day margin was measured and no dispatcher probe was run.

## Persona parameters and evidence policy

- Seed: `audit-045-supplier` (recorded parameter only; no dispatcher run executed). Ruleset: `standard`. Opening scenario: default/base opening state. Horizon: 365 days.
- Evidence classes: **source-verified** for all traces; **committed-artifact** for `lat.md/`, root `README.md`, `CHANGELOG.md`; **historical** for older audits. No **runtime-probed** evidence.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 0 |

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Standing | Fully functional by source | [stage-1-standing.md](stage-1-standing.md) |
| 2 | Shock | Fully functional by source | [stage-2-shock.md](stage-2-shock.md) |
| 3 | Hold | Fully functional by source | [stage-3-hold.md](stage-3-hold.md) |
| 4 | Substitution | Fully functional by source | [stage-4-substitution.md](stage-4-substitution.md) |
| 5 | Expiry | Fully functional by source | [stage-5-expiry.md](stage-5-expiry.md) |

## Top open issue

- **SUP-01 (Medium):** `market-input-quote.ts#inputMarketQuote:83-87` calls `supplierOrderFill({ quantity: capUnits })` with default `availabilityPct = 100` and no `stockUnits`, while `input-market.ts#placeInputOrder:624-632` applies `getInputSupplierReputationScore`/100 via `inputAvailability` and the persisted stock cap. Quote and order disagree at neutral standing (0.9 factor) and whenever stock is constrained.

## Now-fixed / resolved items

- None. No prior v6 folder existed; `rationedSupplyQuantity`, `supplyShockPriceMultiplier`, `withSupplierSettlementStanding` and `getInputSupplierReputationScore` were re-opened and are live.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).