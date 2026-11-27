# Transplant nursery farmer — agent readiness v6

## Overall verdict: Partially functional

Technical support is partial: batch raising, bounded caps, cash posting, the planting-work-order hand-off and readiness/expiry alerts are live in current source with a single consumer that removes the batch and books a bounded establishment bonus. Two mechanics fail the stated bar: weather only scales that small bonus (no batch health, no stand population or quality effect), and alerts/rejections omit the enabling tool for the nursery prerequisite and the next action. Economic viability is not verifiable from source alone; no fixed-seed season was run.

## Scope

One narrow strategy over a 365-day horizon: raise plug batches in a nursery/greenhouse, plant them into fields through a bound planting work order, survive weather, and sell the established crop — repeated over two cycles. Greenhouse climate depth, imagery, land auctions and processing are out of scope except where they supply a transplant prerequisite.

## Method and evidence

- Source-only audit of current `src/farmbench`, non-test `lat.md/` docs, root `README.md` and `CHANGELOG.md`; traced registry → schemas → dispatcher → handlers → engine → Night → observation → ledger/NAV → invariants.
- No seed/ruleset/opening/horizon committed; no `bun test`, check chain, CLI, dispatcher probe or live model. Runtime behaviour is **not re-probed**.
- Evidence labels: **source-verified** for current-source traces, **committed-artifact** for design docs. No runtime-probed claim. Prior audits were not used as authority.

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
| 1 | Batch identity | Fully supported by source | [stage-1-batch-identity.md](stage-1-batch-identity.md) |
| 2 | Planting hand-off | Fully supported by source | [stage-2-planting-handoff.md](stage-2-planting-handoff.md) |
| 3 | Weather survival | Partially functional | [stage-3-weather-survival.md](stage-3-weather-survival.md) |
| 4 | Alerts and windows | Partially functional | [stage-4-alerts-and-windows.md](stage-4-alerts-and-windows.md) |
| 5 | Economics | Not verifiable | [stage-5-economics.md](stage-5-economics.md) |

## Top open issues

1. **F102-01 (High)** — `src/farmbench/engine/transplants.ts#transplantWeatherFactor` scales only the ≤2.5% `establishmentBonusPct` and no stand population or quality; a frost-killed plug still establishes a full-value crop (stage 3).
2. **F102-02 (Medium)** — `src/farmbench/engine/transplants.ts#transplantAlerts` publishes no `requires`/`enablingTool`, and greenhouse status projects only id/message/severity, so readiness/expiry has no next enabling tool.
3. **F102-03 (Low)** — `TRANSPLANT_REQUIRES_NURSERY` carries no `enablingTool`, so the hidden nursery prerequisite is undiscoverable; batch ids are count-derived (`TRANS-<year>-<n>`) and can be reused after a batch is consumed.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
