# Contract & derivatives marketer — FarmBench audit (prompts/35)

| Field | Value |
|---|---|
| Overall verdict | **Partially functional** |
| Technical support | Partially functional overall; **options stage Not functional** (Critical premium mint, L35-C1) |
| Economic viability | **Not verifiable** — no re-probed 365-day persona run; options economics invalidated by L35-C1 exploit path |
| Seed / rulesetId / opening scenario | Not re-probed (no runtime executed under hard constraints) |
| Horizon | 365 days |
| Method | Manual trace: TOOL_REGISTRY → schemas/fallbacks → availableToolsForState → validate/normalize → invokeTool → handler → engine → market/Night systems → observation → ledger/NAV → invariants. No shell/tests/provider. Writes only under this folder. |

## Summary

Elevator contracting (sign → HTA/basis/min-price variants → delivery settlement → deferred-pay collection → roll/cancel/force-majeure) is wired end-to-end in current source with engine-clamped pricing, bounded fee overrides and once-only status transitions. It is not Fully functional: buyer-default handling is inverted (the only writer of `buyer_default:<id>` is the farm's own shortfall path, so the receivable haircut/blacklist punishes the buyer for a farm default, while genuine buyer non-payment has no initiation path — L35-H1); Night contract delivery bypasses the lien guard enforced at every tool sale outlet (L35-H2); and `settle_option` on a young out-of-the-money **short** position keeps the premium with no buyback, repeatably (L35-C1, Critical). Historical V35-01 (repeated settlement of the same position) is re-derived as closed; V35-02 (hedge constraints unenforced) remains open as L35-M1.

## Stages

| # | Stage | Verdict |
|---|---|---|
| 1 | [1-orientation.md](1-orientation.md) | Partially functional |
| 2 | [2-locking-price.md](2-locking-price.md) | Partially functional |
| 3 | [3-living-with-contracts.md](3-living-with-contracts.md) | Partially functional |
| 4 | [4-collection.md](4-collection.md) | Partially functional (buyer-default leg Not functional) |
| 5 | [5-options-hedge.md](5-options-hedge.md) | **Not functional** |
| 6 | [6-plans-and-forecasts.md](6-plans-and-forecasts.md) | Partially functional |
| 7 | [7-profit.md](7-profit.md) | Not verifiable (economic) |

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md). Evidence classes: source-verified / historical / committed-artifact / runtime-probed (none).
