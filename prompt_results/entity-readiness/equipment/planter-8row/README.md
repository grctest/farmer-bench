# The 8-row planter — FarmBench entity readiness audit

Audit of `planter_8row` ("Planter (8-row)") against
`prompts/plan-prompt/equipment-14-planter-8row.md`.

- Date: 2026-12-29 (UTC)
- Source revision audited: working tree as read on 2026-12-29
- Persona / run reference: real `realism_v1` default ruleset, default opening
  scenario (`src/farmbench/engine/scenario.ts`), 365-day horizon. No fixed-seed
  dispatcher probe was run (runtime behaviour is **not re-probed**; see
  [verification.md](verification.md)).

## Overall verdict

**Functional** (source-verified + targeted tests); **economic result not
verifiable** without a fixed-seed 365-day run.

- **Technical support: Functional.** All ten findings (F-01..F-10) are now
  implemented and covered by targeted regressions in
  `tests/unit/entity-readiness/equipment-planter-8row.test.ts`. The zoned plant
  commit now shares the whole-field planter effects (`resolvePlanterStandEffects`
  — calibration seed error, uneven emergence, precision meter, no-till coulter),
  compaction settles via `applyZonedPlantCompaction`, the Night tank draw and
  lease path carry the implement consequences, and the opening fleet ships
  calibrated. The acquisition gate publishes the exact `sell_machine` enabling
  args; planter condition scales the planting rate; calibration is debounced;
  and planting refusals carry an actionable `enablingTool`.
- **Economic result: Not verifiable.** No fixed-seed 365-day run was executed;
  source arithmetic plus targeted unit regressions cannot establish
  profitability for this plant.

## Findings (summary)

| Id | Severity | Short |
|---|---|---|
| [F-01](findings-and-fixes.md#f-01) | Critical | Zoned plant commit bypasses calibration seed error, uneven emergence, precision meter and compaction |
| [F-02](findings-and-fixes.md#f-02) | Medium | Uncalibrated-planter fuel uplift is missing from the live Night tank draw |
| [F-03](findings-and-fixes.md#f-03) | Medium | `lease_machine` never stamps calibration (even with `calibration_kit`) |
| [F-04](findings-and-fixes.md#f-04) | Medium | Opening fleet planter is calibration-overdue on day 0 (NEW-CAL-DEBT) |
| [F-05](findings-and-fixes.md#f-05) | Medium | `DUPLICATE_EQUIPMENT` blocks acquiring a second 8-row planter until the fleet unit is sold |
| [F-06](findings-and-fixes.md#f-06) | Low | Planter condition (40–69) does not scale planting rate; only the tractor does |
| [F-07](findings-and-fixes.md#f-07) | Low | `no_till_coulter` is weight/price only; no residue/no-till or fuel consumer |
| [F-08](findings-and-fixes.md#f-08) | Low | `zoneStandPlanterParity` is exported but has zero callers |
| [F-09](findings-and-fixes.md#f-09) | Low | `calibrate_equipment` has no interval debounce; repeat calls re-charge 1 h |
| [F-10](findings-and-fixes.md#f-10) | Low | Some planting rejection payloads omit `enablingTool` |

## Report contents

- [verification.md](verification.md) — evidence classes, anchors, commands, what was and was not verified.
- [findings-and-fixes.md](findings-and-fixes.md) — severity, exact symbol fix, positive and negative regression scenarios.
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method

- Source-first: every claim below was re-derived from current `src/` and `lat.md/`
  in this pass. Prior reports and the previous stub files were not used to
  establish current status.
- Evidence classes used: **source-verified** (only). No claim is labelled
  `runtime-probed`. `committed-artifact` and `historical` labels appear only
  where prior evidence is referenced for context.
- Source fixes and the targeted regression tests were applied in the
  implementation pass (2027-01-02); see
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-02).
  The full check chain and a live model provider were not run.
- `priors/`, `probes/` were absent; nothing was written there.
