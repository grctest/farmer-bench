# The subsoiler — FarmBench individual-entity audit

Audit report for `prompts/plan-prompt/equipment-19-subsoiler.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog,
configuration or `lat.md/` file was modified.

## Overall verdict

**Fully functional** (updated 2027-01-02 after implementation pass)

- **Technical support: fully functional.** The catalog identity, 150 hp
  tractor binding, `till` work order, depth/passes soil effect, high-draft
  fuel, wear/service/breakdown, repair, lay-up, cold exposure, resale, auction
  and NAV are all present in current source with live consumers. The defining
  deep-rip capability is now reachable through the public `start_work_order`
  schema (`deepDepthCm`/`shankSpacingCm` and aliases), scales with implement
  condition, discloses a deep-compaction layer readout with a shank reach band
  (`get_soil_report`, `get_field_status`, observation), derates capacity with
  working depth, and the calibration fuel uplift reaches the tractor tank.
- **Economic result: not established.** No fixed-seed 365-day public-dispatcher
  probe was executed (no operator authorization), so no terminal state or
  profitability is claimed. Generic reference margins are not evidence for
  this entity.

Evidence classes: all behavioural claims are **source-verified** and each
finding now has a targeted regression in
`tests/unit/entity-readiness/equipment-subsoiler.test.ts` (**27 pass / 0 fail**
on 2027-01-02); the deep-till schema admission was **runtime-probed** through
`validateToolArgs` + `invokeTool`. Recorded audit scenario for a future probe:
seed `subsoiler-audit-2026`, ruleset `realism_v1`, difficulty `standard`,
observability `full`, canonical opening scenario, 365-day horizon.

## Stage results

| # | Stage | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Fully functional (SUB-01, SUB-02, SUB-03 implemented) |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional (SUB-03, SUB-06 implemented) |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Fully functional (SUB-01, SUB-02, SUB-05 implemented) |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional (SUB-07 implemented) |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Fully functional (economic not probed) |

## Findings at a glance

| ID | Severity | Finding | Status |
|---|---|---|---|
| SUB-01 | Critical | Deep-till depth/spacing arguments are absent from the closed `start_work_order` schema, so the deep-rip effect is unreachable through the public tool | Implemented |
| SUB-02 | Medium | Deep-compaction relief ignores implement condition (a worn subsoiler rips the subsoil as deeply as a fresh one) | Implemented |
| SUB-03 | Medium | `cultivator_depth`/tyres calibration fuel uplift is not folded into the tractor's on-board tank draw | Implemented |
| SUB-04 | Low | `recommendationId` is still rejected by the closed `buy_machine` schema (contradicts the implementation note) | Implemented |
| SUB-05 | Low | Deep compaction is a scalar with no depth profile and no independent generator; it is seeded from surface compaction on the first pass | Implemented |
| SUB-06 | Low | Deep-rip capacity is derived from width/speed only; depth raises fuel but never lowers acres/hour | Implemented |
| SUB-07 | Low | Auction age depreciation uses 5 %/yr in the shared appraisal, the 4 %/yr constants are unused, and the subsoiler never stamps an acquisition date so auction age is always 0 | Implemented |

## Report contents

- [verification.md](verification.md) — method, scenario record, symbol sweep,
  evidence probes, stale-caveat checks and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — open findings with exact
  fixes and positive/negative regression scenarios, plus resolved items
- Stage documents 01–12 linked above
