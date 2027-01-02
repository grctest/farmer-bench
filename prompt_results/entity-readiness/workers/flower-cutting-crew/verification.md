# Verification — flower cutting crew

Static re-verification on 2026-12-30 against the current `src/` and `lat.md/`
tree. No runtime probe was run; every claim below is `source-verified`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/engine/workforce.ts#WORKER_SPECIALTIES` | yes | yes | yes | `flower_cutter` minSkill 0.6 |
| `src/farmbench/engine/workforce.ts#workerSkillFactor` | yes | yes | yes | grain path only |
| `src/farmbench/engine/scheduler/index.ts#SPECIALTY_FOR_OPERATION` | yes | yes | yes | no `cut_flowers` key |
| `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS` | yes | yes | yes | no `cut_flowers` |
| `src/farmbench/engine/labor-system.ts#dailyLaborCycle` | yes | yes | yes | per-tick cut hours |
| `src/farmbench/engine/labor.ts#updateWorkerDay` | yes | yes | yes | pay + fatigue |
| `src/farmbench/engine/labour-management.ts#hireMarketCandidate` | yes | yes | yes | seeded |
| `src/farmbench/engine/labor.ts#WorkerState` | yes | yes | yes | fields present |
| `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR` | yes | yes | yes | cut_flowers 4/12/48000 |
| `src/farmbench/engine/labour-compliance.ts#PPE_PROFILES` | yes | yes | yes | `cut_gloves` |
| `src/farmbench/engine/labour-compliance.ts#flowerCutPPEStocked` | yes | yes | yes | live gate |
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | yes | yes | yes | Night only |
| `src/farmbench/engine/safety-system.ts#safetyIncidentRate` | yes | yes | yes | |
| `src/farmbench/engine/task-assignments.ts#TASK_KIND_SPECS` | yes | yes | yes | no `flower_cut` |
| `src/farmbench/engine/delegation.ts#ORG_OWNER_ID` | yes | yes | yes | `'W-owner'` |
| `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | |
| `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | yes | yes | yes | flower cut settlement |
| `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | yes | yes | yes | |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | yes | |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | crewReadiness |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | |
| `src/farmbench/engine/finance/payroll-night.ts#payrollPenaltyNight` | yes | yes | yes | |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | calls `assertExtendedSubSeams` |
| `src/farmbench/engine/state/invariants-extra.ts#assertExtendedSubSeams` | yes | yes | yes | flowerCutLabour invariant |
| `src/farmbench/engine/work-windows.ts#workWindowGateForOrder` | yes | yes | yes | |
| `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | |
| `src/farmbench/engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS` | yes | yes | yes | |
| `src/farmbench/engine/labor.ts#postFlowerCutLabour` | yes | yes | yes | |
| `src/farmbench/engine/labor.ts#FLOWER_CUT_STEM_CUT_RATE` | yes | yes | yes | 2500 |
| `src/farmbench/engine/labor.ts#flowerCutBookedHours` | yes | yes | yes | only caller labor-system |
| `src/farmbench/engine/labor.ts#OWNER_OPERATOR_BANDS` | yes | yes | yes | catalog-backed |
| `src/farmbench/engine/labor.ts#ownerLaborCostCents` | yes | yes | yes | returns 0 |

## Source files cited (current tree)

All of the following exist under `src/farmbench/`:
`engine/workforce.ts`, `engine/labor.ts`, `engine/labor-system.ts`,
`engine/labour-compliance.ts`, `engine/labour-management.ts`,
`engine/safety-system.ts`, `engine/task-assignments.ts`, `engine/delegation.ts`,
`engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`,
`engine/crop-operations.ts`, `engine/flower-contract.ts`,
`engine/flower-enterprise.ts`, `engine/machinery.ts`, `engine/scheduler/index.ts`,
`engine/scheduler/work-orders.ts`, `engine/scheduler/capacity.ts`,
`engine/scheduler/machine-capability.ts`, `engine/observe.ts`,
`engine/observe-views.ts`, `engine/tick.ts`, `engine/ledger.ts`,
`engine/scoring.ts`, `engine/finance/payroll-night.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-extra.ts`,
`engine/state/foundation-seams.ts`, `engine/work-windows.ts`,
`engine/infrastructure-assets.ts`, `tools/registry/labor.ts`,
`tools/registry/workforce.ts`, `tools/registry/compliance.ts`,
`tools/registry-work-order-harvest.ts`, `tools/registry-work-orders.ts`,
`tools/harvest-gates.ts`, `tools/registry/harvest-logistics.ts`,
`tools/registry/labor-payroll.ts`, `catalog/data/labour/labour.json`,
`catalog/data/equipment.json`.

The misspelled `src/farmbench/engine/labor-management.ts` does not exist and is
not referenced in `lat.md/`; the live authority is `labour-management.ts`.

## lat.md references

All resolved: `lat.md/flowers.md`, `lat.md/machinery-labor.md`,
`lat.md/scheduler.md`, `lat.md/crops.md`, `lat.md/crop-operations.md`,
`lat.md/community-welfare.md`, `lat.md/compliance-trade.md`,
`lat.md/finance.md`, `lat.md/enterprise-economics.md`, `lat.md/weather.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/lat.md`.

## Key current-source facts (evidence class: source-verified)

1. `WORK_ORDER_OPERATIONS` has no `cut_flowers`.
2. `SPECIALTY_FOR_OPERATION` has no `cut_flowers` key; `harvest: 'machine_operator'`.
3. `applyFlowerHarvestCompletion` does not call `workerSkillFactor`.
4. `postFlowerCutLabour` does not check specialty/skill/availability.
5. `TASK_KINDS` has no `flower_cut` even though `SPECIALTY_TASK_REQUIREMENTS`
   and `TASK_KIND_SPECS`'s type allow it.
6. `ownerLaborCostCents` returns 0.
7. `flowerCutBookedHours` caps at 24 h on one worker and ignores crew size;
   `dailyLaborCycle` reads it per active order per tick.
8. `flowerCutLabour` has an invariant (`assertExtendedSubSeams`) and a
   field-scoped posting key.

## Summary

- Anchors checked: 34; missing: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime probes executed: 0 (not performed; would require an explicit
  fixed-seed dispatcher run).

## Implementation verification (2027-01-02)

Commands run after implementing FCC-01..FCC-13:

| Command | Result |
|---|---|
| `bun test tests/cut-hours.test.ts tests/unit/engine/flower-cut-labour-gate.test.ts tests/unit/engine/enh-flower-cut-settlement.test.ts tests/unit/engine/cut-flowers-entity-readiness.test.ts` | PASS (24 tests) |
| `bun test tests/unit/entity-readiness/flower-cutting-crew-readiness.test.ts` | PASS (10 tests) |
| `bun test tests/flower-cooler.test.ts tests/unit/engine/enh-flower-cost-stack.test.ts tests/unit/engine/flower-enterprise-budget-entity.test.ts` | PASS (34 tests) |
| `bun test tests/unit/entity-readiness/equipment-flower-cutter.test.ts` | PASS (9 tests) |
| `bunx biome check <touched source files>` | No errors in the edited regions (remaining warnings are pre-existing) |

New regression test file: `tests/unit/entity-readiness/flower-cutting-crew-readiness.test.ts`.
It covers: FCC-01 (crop-aware specialty requirement and refusal), FCC-02
(posting specialty/skill/availability gates and skill-scaled bunch value),
FCC-04 (hot-day `heatExposure` + `HEAT_EXPOSURE` notice), FCC-05 (`flower_cut`
task assignment), FCC-08 (no per-tick cut-hour accrual), FCC-10 (single
overtime/fatigue charge with Night recovery), FCC-12 (owner cut posting),
FCC-13 (refused posting blocks the cut), and the observation
`flowerCutQualified` / `flowerCutLabour` summary.

Note: a later re-run of the command list was temporarily blocked by a
concurrent circular-import error in unrelated finance modules
(`src/farmbench/engine/lender.ts` `COLLATERAL_ADVANCE_PCT` / `scoring.ts`
`structureCarriedNavCents`) caused by other workers editing shared files
simultaneously. The flower-cutting-crew tests above passed before that
concurrent edit landed.

