# Flower cutter (`flower_cutter`) — FarmBench individual-entity audit

Audit of the `flower_cutter` ("Flower cutting bar and bunching wagon") implement against
`prompts/plan-prompt/equipment-42-flower-cutter.md`. Re-derived from current `src/` and `lat.md/` on 2026-12-29.

## Verdict

**Fully functional** (technical support), **economic viability not established**
(source-only; no fixed-seed 365-day runtime probe was run).

- **Technical support:** All findings from the audit (FC-F1..FC-F7) are now
  implemented and verified by targeted regression tests. Catalog identity, the exact
  `[cut_flowers, sunflower_flowers]` crop scope, the no-combine / no-generic-mower
  gate, cooler-serviceability and cooler-capacity gates, grade/stem-lot settlement,
  per-cut crew qualification and wage posting, wear/service/refuel, lay-up,
  cold-start and resale/auction/NAV are present and wired. The crew side is closed:
  the crop-aware harvest specialty binds a `flower_cutter` hand, settlement reads the
  pre-release operator from the completed order, a booked custom crew is the single
  labour authority, a full cooler refuses the cut with `COOLER_FULL`, the acre rate
  is the single per-cut hour authority, and the primary observation publishes the
  bloom window, per-cut labour estimate and next enabling tool.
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

## Summary of findings (all closed)

| Id | Severity | One-line | Status |
|---|---|---|---|
| FC-F1 | High | Scheduler passes a completed order with `operatorId: null` into flower-cut settlement, bypassing the per-cut worker wage posting | Implemented and verified |
| FC-F2 | High | `cut_flowers` is an equipment capability/operation but not in `WORK_ORDER_OPERATIONS`; `harvest` maps to `machine_operator`, not `flower_cutter` | Implemented and verified |
| FC-F3 | Medium | Custom hand-harvest crew debits `48,000c/acre` and completion separately books fixed cut labour, double-charging the cut | Implemented and verified |
| FC-F4 | Medium | Cooler capacity is only enforced on `hold_flowers`; a cut can exceed cooler capacity at harvest | Implemented and verified |
| FC-F5 | Medium | Two conflicting per-cut hour authorities (`FLOWER_CUT_HOURS_PER_ACRE` vs `FLOWER_CUT_STEM_CUT_RATE`) | Implemented and verified |
| FC-F6 | Medium | Bloom window / per-cut labour / next enabling tool are only in `get_field_status`, not the primary `buildObservation` | Implemented and verified |
| FC-F7 | Low | Owner-only farm with a booked custom crew refuses the cut (`ownerCrewFallback` requires `operatorId === null` but scheduler always clears it) | Implemented and verified |

See [findings-and-fixes.md](findings-and-fixes.md) "Implementation status" for the
files, symbols and regression tests behind each closure.
