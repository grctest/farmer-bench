# The chisel plow (12 ft) — FarmBench individual-entity audit

Audit report for `prompts/plan-prompt/equipment-17-chisel-plow-12ft.md`.
Re-derived from current source on 2026-12-29. No source, test, catalog,
configuration or `lat.md/` file was modified.

## Overall verdict

**Partially functional**

- **Technical support: partially functional.** The end-to-end loop — catalog
  identity, 150 hp tractor binding, till work order, depth/passes soil effect,
  wear/service/repair, lay-up/cold exposure, failed-stand clearing, resale,
  auction and NAV — is present in current source and has live consumers. Seven
  local gaps remain (one Medium, six Low; see
  [findings-and-fixes.md](findings-and-fixes.md)), the most material being that
  the implement calibration fuel uplift is not folded into the tractor's
  on-board tank draw.
- **Economic result: not established.** No fixed-seed 365-day public-dispatcher
  probe was executed (no operator authorization), so no runtime terminal state
  or profitability is claimed. Generic reference margins are not evidence for
  this entity.

Evidence classes: all behavioral claims are **source-verified** or
**committed-artifact** (31 tests in
`tests/unit/entity-readiness/equipment-chisel-plow-12ft.test.ts`); no
**runtime-probed** claims were made. Recorded audit scenario: seed
`chisel-12ft-audit-2026`, ruleset `realism_v1`, difficulty `standard`,
observability `full`, canonical opening scenario, 365-day horizon.

## Stage results

| # | Stage | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Fully functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings, depth and calibration](04-settings-calibration.md) | Partially functional (CH12-001) |
| 5 | [Operation, capacity, buffers and refuel](05-operation-capacity-refuel.md) | Fully functional (CH12-002/007) |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Partially functional (CH12-001) |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with the crop enterprise](09-enterprise-interaction.md) | Fully functional (CH12-006) |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Partially functional (economic not probed) |

## Findings at a glance

| ID | Severity | Finding |
|---|---|---|
| CH12-001 | Medium | Implement calibration fuel uplift missing from the tractor tank draw |
| CH12-002 | Low | Status projection publishes `acresPerHour: null` for the chisel |
| CH12-003 | Low | Chisel catalog lacks `implement_weight_kg`; configure weight is caller-controlled |
| CH12-004 | Low | Engine `buyMachine` lacks the duplicate guard the tool layer has |
| CH12-005 | Low | Till completion has no per-order idempotency key |
| CH12-006 | Low | Tillage does not append a `fieldHistory` record |
| CH12-007 | Low | Working speed falls back to the generic 6 kph constant |

## Report contents

- [verification.md](verification.md) — method, scenario record, symbol sweep,
  stale-caveat checks and limitations
- [findings-and-fixes.md](findings-and-fixes.md) — open findings with exact
  fixes and positive/negative regression scenarios, plus resolved items
- Stage documents 01–12 linked above
