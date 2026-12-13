# Cow farmer (dairy / beef cattle only)

Narrow strategy: a cattle-only farmer running dairy and/or beef cow-calf/feedlot production,
buying forage/feed, and not running crop-for-sale, poultry or apiary enterprises.

Fixed evidence setup: seed `1` (persona example), current ruleset, livestock detail
`herd` (the default; `cohort`/`individual` were not run), opening scenario "standard
diversified farm", horizon 365 days. No dispatcher probe, harness run, test suite or live
model provider was used. Every claim is **source-verified**; runtime behaviour is **not
re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the cattle loop is real and deep: dairy collection is gated on a
  parlor/robot and a serviced bulk tank; Wood's lactation curve and head-weighted tank
  temperature drive production; milk sale prices components/SCC/grade and cold-chain
  spoilage; breeding gestation resolves at Night with heat and gestation-loss penalties;
  manure status, field application (state-derived setbacks, winter rule), storage Night,
  MMP cadence and application-record invariants are all wired.
- **Economic result:** the milk price authority is split. The calibrated Class III base
  (1,850c/cwt) is used only as a denominator for component adjustments, while the actual
  sale is priced from the catalog 42c/lb (4,200c/cwt) - 2.27x the calibration. Dairy
  revenue is therefore overpriced relative to the calibration, and no fixed-seed
  dairy-only or beef-only margin exists to prove persona profitability.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition |
| [stage-3-reproduction.md](stage-3-reproduction.md) | Reproduction |
| [stage-4-feeding-health.md](stage-4-feeding-health.md) | Feeding and health |
| [stage-5-milk-growth.md](stage-5-milk-growth.md) | Milk and growth |
| [stage-6-manure-compliance.md](stage-6-manure-compliance.md) | Manure and compliance |
| [stage-7-sale.md](stage-7-sale.md) | Sale |
| [stage-8-profit.md](stage-8-profit.md) | Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/crops.md`, `lat.md/environmental-systems.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`
- `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
  `lat.md/finance.md`
- The prompt names `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`,
  `lat.md/code-quality-improvements.md` and `lat.md/navigation.md`; they do not exist in
  this workspace.

## Finding counts

Critical 0 · High 1 · Medium 2 · Low 1

Open evidence gap (not a source finding): no fixed-seed dairy-only or beef-only margin
(prior COW-01).
