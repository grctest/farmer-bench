# Audit index — The seed-production farmer (seed SKUs as the product)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** all prompt symbols resolve; SP-01/02/03 still reproduce. **Still open:** SP-01 Medium; SP-02 Low; SP-03 Low. **Resolved since prior audit:** none.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



**Overall verdict: Partially functional.** Every prompt-cited seed symbol resolves and the SKU/purity/fine/relicensing mechanics are live, but three source defects remain (caller-flag fail-open plus fine idempotency, no seed NAV line, no-programme SKU-gate bypass). Economic viability is **not verifiable** from source alone.

Control (every matrix): seed **1** recorded, **not executed** (no dispatcher-probe or live-model authorization); ruleset **`standard`**; scenario **`standard`**; canonical `buildStartingState`; horizon **365 days / 1460 ticks**. Runtime **not runtime-probed**. Evidence: source-verified / committed-artifact / historical.

## Stage index

| Stage | Focus | Stage verdict |
|---|---|---|
| [1 — Identity and isolation](stage-1-identity-and-isolation.md) | SKU approval, gate to planting | Supported (SP-03 caveat) |
| [2 — Purity gates](stage-2-purity-gates.md) | isolation/refuge gates, downgrade/block | Supported |
| [3 — Saved seed](stage-3-saved-seed.md) | fine once, replant blocked | Partial (SP-01) |
| [4 — Relicensing](stage-4-relicensing.md) | state-derived quote, caller price ignored | Supported |
| [5 — Profit and recurrence](stage-5-profit-and-recurrence.md) | specialty settlement, second seed year, NAV | Partial (SP-02) |

## Findings summary

- **SP-01 — Medium** (still reproduces): caller flags at activation and no per-seed-lot fine idempotency.
- **SP-02 — Low** (still reproduces): no certified-seed NAV bucket.
- **SP-03 — Low** (still reproduces): `seedSkuGateMet` fails open with no programme/sku id.

## Now-fixed since the prior audit (do not re-report)

- **None.** All prompt-cited symbols (`isApprovedSeedSku`, `seedSkuGateMet`, `IP_ISOLATION_REQUIRED_M`, `REFUGE_REQUIRED_PCT`, `SAVED_TRAIT_SEED_FINE_CENTS`, `plantingBlocked`, `relicense_seed`) resolve in current source; `relicense_seed` is reachable in `inputsToolEntries` (`tools/registry/inputs.ts:496`). Prior findings remain open.
- No source, test, config, catalog, `lat.md/`, or prompt was modified by this audit.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).