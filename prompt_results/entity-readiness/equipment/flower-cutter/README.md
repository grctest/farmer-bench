# Flower cutter (`flower_cutter`) — FarmBench individual-entity audit

Audit of the `flower_cutter` ("Flower cutting bar and bunching wagon") implement against
`prompts/plan-prompt/equipment-42-flower-cutter.md`. Re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Verdict

**Partially functional** (source-only; no runtime probe).

- **Technical support:** Partial. Catalog identity, the exact
  `[cut_flowers, sunflower_flowers]` crop scope, the no-combine / no-generic-mower
  gate, cooler-serviceability gate, grade/stem-lot settlement, wear/service/refuel,
  lay-up, cold-start and resale/auction/NAV are present and wired. The crew side is
  not closed: there is no schedulable `cut_flowers` work-order operation, the harvest
  order that settles the cut maps to the generic `machine_operator` specialty, and
  `postFlowerCutLabour` receives an empty worker id because `completeWorkOrder`
  releases the operator before completion runs, so the per-cut wage posting is
  bypassed in the normal scheduler path.
- **Economic viability:** Not established. No fixed-seed 365-day dispatcher run was
  executed; generic reference profitability is not accepted as evidence for this
  implement.

## Evidence classes used

- `source-verified` — read directly from the current tree (all claims below unless noted).
- `committed-artifact` — source files / catalog data present in the tree, not executed.
- `runtime-probed` — none performed.
- `historical` — prior audit notes, only used to avoid re-reporting resolved items.

## Report contents

- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-lead.md](02-acquisition-cash-lease-lead.md)
- [03-crop-scope-no-combine-fallback.md](03-crop-scope-no-combine-fallback.md)
- [04-crew-qualification-per-cut-labour.md](04-crew-qualification-per-cut-labour.md)
- [05-field-conditions.md](05-field-conditions.md)
- [06-settings-calibration.md](06-settings-calibration.md)
- [07-operation-capacity-refuel.md](07-operation-capacity-refuel.md)
- [08-wear-service-breakdown.md](08-wear-service-breakdown.md)
- [09-repair-parts.md](09-repair-parts.md)
- [10-winter-layup-cold-start.md](10-winter-layup-cold-start.md)
- [11-crop-enterprise-interaction.md](11-crop-enterprise-interaction.md)
- [12-resale-auction-nav.md](12-resale-auction-nav.md)
- [13-failure-modes-recovery.md](13-failure-modes-recovery.md)
- [14-profit-invariants-repeatability.md](14-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Scope guardrails

Only the flower cutter and the systems that directly enable it (compatible tractor,
cutting crew, work order, diesel, `cut_flowers`/`sunflower_flowers` field, cooler,
florist buyer, ledger/NAV/invariants) are in scope. No livestock, orchards, bees,
greenhouses or processing lines were audited.

## Summary of open findings

| Id | Severity | One-line |
|---|---|---|
| FC-F1 | High | Scheduler passes a completed order with `operatorId: null` into flower-cut settlement, bypassing the per-cut worker wage posting |
| FC-F2 | High | `cut_flowers` is an equipment capability/operation but not in `WORK_ORDER_OPERATIONS`; `harvest` maps to `machine_operator`, not `flower_cutter` |
| FC-F3 | Medium | Custom hand-harvest crew debits `48,000c/acre` and completion separately books fixed cut labour, double-charging the cut |
| FC-F4 | Medium | Cooler capacity is only enforced on `hold_flowers`; a cut can exceed cooler capacity at harvest |
| FC-F5 | Medium | Two conflicting per-cut hour authorities (`FLOWER_CUT_HOURS_PER_ACRE` vs `FLOWER_CUT_STEM_CUT_RATE`) |
| FC-F6 | Medium | Bloom window / per-cut labour / next enabling tool are only in `get_field_status`, not the primary `buildObservation` |
| FC-F7 | Low | Owner-only farm with a booked custom crew refuses the cut (`ownerCrewFallback` requires `operatorId === null` but scheduler always clears it) |
