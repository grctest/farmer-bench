# Row hoe — FarmBench individual-entity audit

Source-first audit of the single catalog entity `row_hoe` ("Row hoe") for
`prompts/plan-prompt/equipment-26-row-hoe.md`. Re-derived from current source
on 2026-12-29; runtime behaviour was **not** re-probed.

## Recorded probe configuration (not executed)

| Field | Value |
|---|---|
| Fixed seed | `row-hoe-audit-1` (planned, not run) |
| Ruleset / config | `standard` (`configId: 'standard'`) |
| Difficulty / observability | `standard` / `full` (opening defaults) |
| Opening scenario | `src/farmbench/engine/scenario.ts` standard opening: one 40-acre field `F-001`, opening fleet (75 hp utility tractor, no row hoe), 10,000,000¢ cash |
| Horizon | 365 crop days (yearIndex 0, 1,460 phase ticks) |

No fixed-seed public-dispatcher probe was run (no operator authorization). Every
claim below is `source-verified` (static code reading) unless marked
`historical` or `committed-artifact`.

## Overall verdict

**Functional — implementation verified by targeted tests.**

- Technical support: the end-to-end loop exists in current source from catalog
  entry → cash/lease acquisition → 75 hp tractor + 6.1 m hoe binding → `weed`
  work order → weather/trafficability gates → fuel reserve → wear/service/
  breakdown → repair → lay-up/cold exposure → seedbank/injury settlement →
  resale/auction/NAV/invariants. All five source-only findings from the
  2026-12-29 pass are now implemented and verified by
  `tests/unit/entity-readiness/equipment-row-hoe-fixes.test.ts` (11 pass / 0 fail):
  F-01 (`weed` → `machine_operator` specialty + PPE gate), F-02 (0.5 h attach
  switch charged from the order's `configuredAttachmentId`), F-03
  (`rowSpacingM`/`workingDepthM` settings + width/field/depth gates), F-04
  (acquisition date stamped on every purchase/lease, age drives auction), F-05
  (weed decision band always disclosed). See
  [findings-and-fixes.md](findings-and-fixes.md) "Implementation status".
- Economic result: **not re-probed**. No fixed-seed 365-day run was executed, so
  row-hoe profitability is not claimed. Generic reference profitability does not
  establish this entity.

## Evidence summary

| Check | Result |
|---|---|
| Catalog literal inventory | `row_hoe`, `Row hoe`, kind `weeder` T1, 75 hp required, 6.1 m, `weed` only, 400000 / 210000 / 9000¢, lead 0 |
| Duplicate ID check | `parseEquipmentCatalog` throws `Duplicate machine ID`; exactly one `row_hoe` row; distinct from `mechanical_weeder` |
| Source symbols resolved | 42 anchors checked, 0 missing |
| `lat.md` references | 12 referenced files present; 0 unresolved |
| Runtime probe | not performed (no operator authorization) |
| Targeted tests (implementation pass) | `bun test tests/unit/entity-readiness/equipment-row-hoe-fixes.test.ts` → 11 pass / 0 fail |
| Related regressions (implementation pass) | `workers-machine-operator-specialty.test.ts` 40 pass / 0 fail; `weeds-weed-seedbank.test.ts` 12 pass / 0 fail |

## Post-remediation notes re-verified as resolved

- COMMON-06: `recommendationId` is admitted by
  `src/farmbench/tools/input-schema-fallbacks.ts#DEALER_HANDLER_ARG_KEYS` and the
  snake_case alias is normalised via `TOOL_ARG_ALIASES`.
- COMMON-08: `lay_up_machine` is provider-visible with explicit
  `NO_COVERED_STORAGE` / `SHED_FAILED` codes and a single 8,500¢ ledger line.
- Invariants run on post-invoke state via
  `src/farmbench/runner/dispatcher.ts` → `assertStateInvariants`.
- `applyMachineOdometer` runs unconditionally every phase in every ruleset.
- Activation gates for non-row crop, clean field, large weeds, tight rows
  (`<0.3 m`) and closed canopy exist in current source
  (`registry-work-order-activation.ts`, lines 898-990) — the prior caveat
  HOE-01 is source-resolved at activation time; the completion path remains
  permissive (consequence rather than refusal), which is expected.
- WEED-01 (no separate persisted *herbicide* resistance field) remains open but
  is outside the row hoe's own settlement: mechanical pass resistance is
  persisted via `weedResistance`.

## Report contents

- [README.md](README.md)
- [01-identity-catalog-discovery.md](01-identity-catalog-discovery.md)
- [02-acquisition-cash-lease-used.md](02-acquisition-cash-lease-used.md)
- [03-work-enabled-compatibility.md](03-work-enabled-compatibility.md)
- [04-field-conditions.md](04-field-conditions.md)
- [05-settings-calibration.md](05-settings-calibration.md)
- [06-operation-capacity-refuel.md](06-operation-capacity-refuel.md)
- [07-wear-service-breakdown.md](07-wear-service-breakdown.md)
- [08-repair-parts.md](08-repair-parts.md)
- [09-winter-layup-cold-start.md](09-winter-layup-cold-start.md)
- [10-crop-enterprise-interaction.md](10-crop-enterprise-interaction.md)
- [11-resale-auction-nav.md](11-resale-auction-nav.md)
- [12-failure-modes-recovery.md](12-failure-modes-recovery.md)
- [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Evidence classes: `source-verified` for every check in this pass; no
  `runtime-probed` claims were made.
- Every cited `src/...ts#symbol` was checked for file presence, symbol presence
  and export status; every `lat.md/...` reference was checked against the tree.
- Prior reports and `agent-readiness*`, `code-quality*`, sales and environmental
  audits were not used to establish current status.

