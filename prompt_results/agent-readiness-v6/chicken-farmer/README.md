# Chicken farmer (layers / broilers)

Narrow strategy: a chicken farmer running a layer and/or broiler enterprise and nothing
else, audited end-to-end through the public tool surface over a full 365-day season.

Fixed evidence setup: seed `1` (persona example), current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe, harness run, test
suite or live model provider was used. Every claim is **source-verified**; runtime
behaviour is **not re-probed**.

## Overall verdict

**Partially functional.**

- **Technical result:** the poultry loop is largely real. `manage_poultry` is one
  provider-visible tool with a complete action enum; incubation, hatching, placement,
  lighting, molt and the nightly layer program are wired into the shared Night pass
  (`labor-system.ts:550-551`); the layer production factor feeds the livestock tick; eggs
  are drawn through the persisted `productUnits` bucket into a graded lot and sold through
  `sell_product` with shell-quality and housing premiums. Poultry sale paths share
  `livestockSaleGate`.
- **Economic result:** the enterprise has a positive gross margin at catalog prices (not
  proven by a run), but two advertised mechanics are net-negative or cosmetic: forced molt
  costs 2,500c, suppresses lay for 45 days and never resets the age curve, and
  `perform_species_chore` consumes no crew/owner hours while `husbandry_task` does. The
  status action also reports a lay multiplier computed without the clock.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Acquisition |
| [stage-3-setup.md](stage-3-setup.md) | Setup |
| [stage-4-daily-care.md](stage-4-daily-care.md) | Daily care |
| [stage-5-health-breeding.md](stage-5-health-breeding.md) | Health and breeding |
| [stage-6-production.md](stage-6-production.md) | Production |
| [stage-7-harvest-sale.md](stage-7-harvest-sale.md) | Harvest and sale |
| [stage-8-profit.md](stage-8-profit.md) | Profit |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and fixes |
| [verification.md](verification.md) | Evidence, limits and queries |

## Design references

- `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`
- `lat.md/environmental-systems.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`,
  `lat.md/tool-domains.md`
- `lat.md/machinery-labor.md`, `lat.md/compliance-trade.md`, `lat.md/marketing-channels.md`,
  `lat.md/events-markets.md`, `lat.md/finance.md`
- Several docs named by the prompt (`lat.md/agent-readiness.md`,
  `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`,
  `lat.md/navigation.md`) do not exist in this workspace; the current implementation map
  was `lat.md/lat.md` plus the domain docs.

## Finding counts

Critical 0 · High 2 · Medium 3 · Low 3

Central symbols: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`,
`src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#advanceHatcheryNight`,
`#advanceLayerProgramNight`, `#layerProductionFactor`,
`src/farmbench/engine/labor-system.ts#createLaborSystem`.
