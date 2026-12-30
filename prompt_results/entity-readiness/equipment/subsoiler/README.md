# The subsoiler — FarmBench individual-entity audit

Audit report for `prompts/plan-prompt/equipment-19-subsoiler.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog,
configuration or `lat.md/` file was modified.

## Overall verdict

**Partially functional**

- **Technical support: partially functional.** The catalog identity, 150 hp
  tractor binding, `till` work order, depth/passes soil effect, high-draft
  fuel, wear/service/breakdown, repair, lay-up, cold exposure, resale, auction
  and NAV are all present in current source with live consumers. The
  subsoiler's defining capability — a validated deep-rip setting that
  actually relieves deep compaction — is **not reachable through the public
  tool surface**: the closed `start_work_order` schema omits every deep-till
  argument, so `planDeepTillEffect` can only be reached by direct engine/test
  callers (finding **SUB-01**, Critical). Two further live seams are condition-
  and calibration-blind (SUB-02, SUB-03).
- **Economic result: not established.** No fixed-seed 365-day public-dispatcher
  probe was executed (no operator authorization), so no terminal state or
  profitability is claimed. Generic reference margins are not evidence for
  this entity.

Evidence classes: all behavioural claims are **source-verified**; the
closed-schema rejection of the deep-till arguments was **runtime-probed** at the
validation boundary only (no dispatcher run, no state mutation); the 19
committed acceptance tests in
`tests/unit/entity-readiness/equipment-subsoiler.test.ts` are
**committed-artifact**. Recorded audit scenario for a future probe: seed
`subsoiler-audit-2026`, ruleset `realism_v1`, difficulty `standard`,
observability `full`, canonical opening scenario, 365-day horizon.

## Stage results

| # | Stage | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Partially functional (SUB-04) |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Partially functional (SUB-01, SUB-02, SUB-03) |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional (SUB-03) |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Partially functional (SUB-01, SUB-02, SUB-05) |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional (SUB-07) |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Partially functional (SUB-01) |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Partially functional (economic not probed) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| SUB-01 | Critical | Deep-till depth/spacing arguments are absent from the closed `start_work_order` schema, so the deep-rip effect is unreachable through the public tool |
| SUB-02 | Medium | Deep-compaction relief ignores implement condition (a worn subsoiler rips the subsoil as deeply as a fresh one) |
| SUB-03 | Medium | `cultivator_depth`/tyres calibration fuel uplift is not folded into the tractor's on-board tank draw |
| SUB-04 | Low | `recommendationId` is still rejected by the closed `buy_machine` schema (contradicts the implementation note) |
| SUB-05 | Low | Deep compaction is a scalar with no depth profile and no independent generator; it is seeded from surface compaction on the first pass |
| SUB-06 | Low | Deep-rip capacity is derived from width/speed only; depth raises fuel but never lowers acres/hour |
| SUB-07 | Low | Auction age depreciation uses 5 %/yr in the shared appraisal, the 4 %/yr constants are unused, and the subsoiler never stamps an acquisition date so auction age is always 0 |

## Report contents

- [verification.md](verification.md) — method, scenario record, symbol sweep,
  evidence probes, stale-caveat checks and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — open findings with exact
  fixes and positive/negative regression scenarios, plus resolved items
- Stage documents 01–12 linked above
