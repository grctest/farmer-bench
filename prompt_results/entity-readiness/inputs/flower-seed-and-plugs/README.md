# Flower seed and plug SKUs — individual-entity audit index (renewed 2026-11-30)

**Overall verdict: Partially functional.** Core gap now: High — High — No plug SKU / plug-tray unit [High].

## Evidence and persona

- Seed: 1 (published regression seed; not re-probed this run); ruleset: standard (default whole-field); opening: catalog opening state, yearIndex 0, day 1 (engine/clock.ts:77); horizon: 365 days / 1 season; second season considered by source traversal only.
- Evidence: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was **not re-probed**.
- No source, test, config, `lat.md/`, prompt or golden artifact was modified; only this folder was rewritten.

## Technical support

Source traversal confirms the two flower seed SKUs and crop ids, published population bands, ordering/quote/lead/deposit, delivery and seed-lot creation, the crop-bound planting identity gate, bunch-basis seed expense with single posting, observation/enabling tools and invariant coverage are present with live callers. Residual catalog and stand-consumer gaps are listed below.

## Economic viability

Not established for these SKUs. The committed whole-farm reference (`docs/reference/scripted-year-baseline.json`, CA) is not a flower-input counterfactual, and no fixed-seed dispatcher probe was re-run. Technical support is not a profitability claim.

## Stage index

| Stage | Verdict |
|---|---|
| [Identity, catalog and discovery](stage-01-identity-catalog-discovery.md) | Partially functional |
| [Seed populations and planting rates](stage-02-seed-populations-planting-rates.md) | Partially functional |
| [Ordering, quote, lead time and deposit](stage-03-ordering-quote-lead-deposit.md) | Fully functional |
| [Inventory, delivery and lot creation](stage-04-inventory-delivery-lot-creation.md) | Fully functional |
| [Planting identity: no cross-crop alias](stage-05-planting-identity-no-cross-crop-alias.md) | Fully functional |
| [Seed expense and enterprise budget](stage-06-seed-expense-enterprise-budget.md) | Fully functional |
| [Saved seed and relicensing](stage-07-saved-seed-and-relicensing.md) | Partially functional |
| [Observation and enabling tool](stage-08-observation-and-enabling-tool.md) | Fully functional |
| [Failure modes and recovery](stage-09-failure-modes-and-recovery.md) | Fully functional |
| [Profit, invariants and repeatability](stage-10-profit-invariants-repeatability.md) | Partially functional |

## Findings (High 2, Medium 2, Low 1)

- F-01 [High] — No plug SKU / plug-tray unit
- F-02 [High] — No flower variety rows
- F-03 [Medium] — Flower population has no persisted stand consumer
- F-04 [Medium] — No flower-specific saved-seed / identity rule
- F-05 [Low] — Prompt premise is stale

Full evidence, exact fixes and regression pairs: [findings-and-fixes.md](findings-and-fixes.md).

## Now-fixed since the dated audit

- FIXED — Flower seed SKUs and crop ids are present
- FIXED — Flower population bands are present
- FIXED — Planting identity prevents cross-crop aliasing
- FIXED — Ordering, deposit, delivery, lot creation and single seed-expense posting are live

## Verification

See [verification.md](verification.md) for method, persona record, evidence classes and the explicit no-runtime-reprobe statement.

## Renewal status (2026-11-30)

Overall verdict: **Partially functional**. Core gap: High — High — No plug SKU / plug-tray unit [High].

This renewal block supersedes the historical finding lists above; the stage index and persona sections are preserved.

Open findings now:

- `F-01` — High — High — No plug SKU / plug-tray unit [High]
- `F-02` — High — High — No flower variety rows [High]
- `F-03` — Medium — Medium — Flower population has no persisted stand consumer [Medium]
- `F-04` — Medium — Medium — No flower-specific saved-seed / identity rule [Medium]
- `F-05` — Low — Low — Prompt premise is stale [Low]

Resolved since the prior audit:

- Planting identity / seed consumption — **Re-verified fixed:** `seedProductIdForCrop`, `requireSeedInventoryForPlantOrder`, `consumeSeedInventoryForPlantOrder` and at-most-once seed-expense posting; `solarGddModifier`/`stageForStandGdd` (`phenology.ts`)

Evidence: source-verified direct reads only; no live provider, `bun test`, full suite, or fixed-seed dispatcher run was performed.
