# Verification

Source re-verification on 2026-12-29 against the current `src/` and `lat.md/`
tree. No runtime probe was run, no `bun test` was run, and no live model
provider was invoked.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries` | yes | yes | yes | one `manage_herd_work` entry, order 116.1 |
| `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` | yes | yes | yes | books session + proposed `herd_work` order |
| `src/farmbench/engine/herd-work.ts#runWeighSession` | yes | yes | yes | seeded reading, one-time |
| `src/farmbench/engine/herd-work.ts#runHoofTrimSession` | yes | yes | yes | `foot_trim` care task |
| `src/farmbench/engine/herd-work.ts#runDrenchDecision` | yes | yes | yes | derived FEC, resistance, withdrawal |
| `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` | yes | yes | yes | called from `labor-system.ts` |
| `src/farmbench/engine/livestock-breeding.ts#DEFAULT_CULL_WEIGHT_KG` | yes | yes | yes | 7 species; no `guardian_dog` |
| `src/farmbench/engine/livestock-husbandry.ts#drenchEfficacy` | yes | yes | yes | efficacy owner (not `application-constraints.ts`) |
| `src/farmbench/engine/livestock-health.ts#recordTreatment` | yes | yes | yes | treatment id `TRT-...` |
| `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | `max(0, start+withdrawal-currentTick)` |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 7 outlet call sites |
| `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy` | yes | yes | yes | `max(0, 1 - excursions*0.1)` |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | runs `advanceHerdWorkNight` on both labour paths |
| `src/farmbench/engine/livestock-depth.ts#bodyConditionScore` | yes | yes | yes | live callers present |
| `src/farmbench/engine/livestock-depth.ts#bcsTrend` | yes | yes | yes | live callers present |
| `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger` | yes | yes | yes | live via `feedHazardLotNotice` |
| `src/farmbench/engine/livestock-reserves.ts#conditionDrift` | yes | yes | yes | live via `updateLivestock` |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | calls `feedHazardLotNotice`, `nextBcsHistory`, `parasiteLoadForHerd` |
| `src/farmbench/engine/herd-work.ts#herdWorkAlerts` | yes | yes | yes | spread into `observe-views.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | publishes `herdWork` + `vaccineEfficacy` |
| `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | consumed by `buildObservation` (line 6214) |
| `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | maps codes to enabling tools |
| `src/farmbench/engine/observe-alerts.ts#namedDeadlines` | yes | yes | yes | pushes `herd_work` sessions |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | once-key guard |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | livestock bucket includes weights/condition |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | invokes `assertHerdWorkState` |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | present |
| `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability` | yes | yes | yes | present |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | used by cull quote paths |

## Source files cited

All prompt-cited files present: `engine/herd-work.ts`,
`engine/labor-system.ts`, `engine/ledger.ts`,
`engine/livestock-breeding.ts`, `engine/livestock-depth.ts`,
`engine/livestock-health.ts`, `engine/livestock-husbandry.ts`,
`engine/livestock-reserves.ts`, `engine/livestock-sale-gate.ts`,
`engine/livestock-tick.ts`, `engine/observe-alerts.ts`, `engine/observe.ts`,
`engine/scoring.ts`, `engine/state/invariants.ts`, `engine/vaccine-efficacy.ts`,
`tools/registry/herd-work.ts`.

Additional files read for the trace: `engine/observe-views.ts`,
`engine/care.ts`, `engine/herd-health-programme.ts`,
`engine/livestock-disease.ts`, `engine/livestock-welfare.ts`,
`engine/power-system.ts`, `engine/scenario.ts`, `engine/scheduler/index.ts`,
`engine/scheduler/work-orders.ts`, `tools/registry-work-order-activation.ts`,
`tools/registry/foundation.ts`, `tools/registry/animal-care.ts`,
`tools/registry.ts`, `tools/tool-codes.ts`, `runner/tool-validation.ts`,
`runner/dispatcher.ts`, `engine/state/invariants-extra.ts`,
`engine/state/invariants.ts`, `tools/livestock/registry-livestock-parasites.ts`,
`engine/livestock-tick-helpers.ts`.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Targeted code checks behind the findings

| Check | Result | Evidence |
|---|---|---|
| `NOT_YET_DUE` present in `tool-codes.ts` inventories | **No** — `rg NOT_YET_DUE src/farmbench/tools/tool-codes.ts` → 0 hits | `source-verified` |
| `herdWorkCompletionGate` returns that literal | yes — `engine/herd-work.ts:251` | `source-verified` |
| Dispatcher converts an unknown code to `HARNESS_ERROR` | yes — `runner/dispatcher.ts` post-invoke branch | `source-verified` |
| `harnessErrors` ends the attempt as `agent_failure` / `harness_error` | yes — `providers/session.ts`, `season/attempt.ts` | `source-verified` |
| Completion payload `costCents` = overtime | yes — `engine/herd-work.ts:613,657,796` | `source-verified` |
| `fridgeExcursions` write sites | only increments in `checkVaccineFridge`; no reset | `source-verified` |
| Opening herd species | `layer` (`engine/scenario.ts:208`) | `source-verified` |
| `wormer` species licence | `sheep, beef_cow_calf, dairy_cow, swine` | `source-verified` |
| Opening `paddocks` | absent (`rg paddocks engine/scenario.ts` → 0) | `source-verified` |
| `parasiteLoadForHerd` returns `none` without paddocks | yes — early return | `source-verified` |
| `task` alias accepted by handler | yes | `source-verified` |
| `task` accepted by conditional required for `schedule` | no — only `['kind']` | `source-verified` |
| `DEFAULT_CULL_WEIGHT_KG` includes `guardian_dog` | no | `source-verified` |
| `runWeighSession` calls `nextBcsHistory` with `night: true` | yes — line 579 | `source-verified` |
| `herdWelfare` reads `conditionScore`/`avgWeightKg` | no | `source-verified` |
| `herdWorkAlerts` includes a stale-FEC alert | no | `source-verified` |
| `postHerdWorkSessionCost` re-checks cash | no | `source-verified` |
| Observation `herdWork` slice includes `workOrderId` | no | `source-verified` |
| `manage_fridge` registered | no | `source-verified` |
| Duplicate `manage_herd_work` registrations | 0 | `source-verified` |

## Summary

- Prompt anchors checked: 29; missing: 0; zero-caller: 0; unexported: 0.
- `lat.md` references unresolved: 0.
- Findings: 1 High, 3 Medium, 7 Low (HWD-01, 02, 03, 04, 06–12).
- Resolved and re-verified: HW-01, HW-02, HW-04, HW-05, HWD-05.
- Runtime evidence: none (no dispatcher probe authorised).

---

## Post-remediation verification (2026-12-31)

All commands below were run from `/workspace/farmer-bench` with `timeout 180`
(or `timeout 120` as noted). No full suite or directory-wide sweep was run.

| Command | Result | Notes |
|---|---|---|
| `timeout 180 bun test tests/unit/engine/herd-work-v6.test.ts` | **pass** — 17 passed, 0 failed | New regressions covering HWD-01, 02, 03, 04, 06, 07, 08, 09, 10, 11, 12 |
| `timeout 180 bun test tests/unit/engine/herd-work.test.ts` | **pass** — 6 passed | Existing herd-work engine suite |
| `timeout 180 bun test tests/unit/engine/herd-work-session-cap.test.ts` | **pass** — 2 passed | Existing session-cap suite |
| `timeout 180 bun test tests/unit/environmental-graze-rest-regressions.test.ts` | **pass** — 8 passed | Paddock parasite-burden regression after HWD-04 change |
| `timeout 180 bun test tests/observation-alerts.test.ts` | **pass** — 11 passed | Observation alert slice |
| `timeout 180 bun test tests/unit/engine/agent-sales-readiness-v2-welfare-premium.test.ts` | **pass** — 15 passed | Welfare index and premium regressions after HWD-09 change |
| `timeout 180 bun test tests/unit/w2-processing.test.ts` | **pass** — 11 passed | Welfare floor / processor acceptance regression |
| `timeout 120 bunx biome check <touched files>` | **pass with pre-existing warnings** — 0 errors; 2 pre-existing `noShadow` warnings in `herd-work.ts` | Touched files: `engine/herd-work.ts`, `tools/registry/herd-work.ts`, `tools/tool-codes.ts`, `engine/livestock-breeding.ts`, `engine/livestock-husbandry.ts`, `engine/livestock-welfare.ts`, `engine/observe.ts`, `tests/unit/engine/herd-work-v6.test.ts` |
| `timeout 120 bunx biome check src/farmbench/tools/registry.ts` | **pre-existing error** — `lint/complexity/noUselessTernary` at line 1180 (present in HEAD, not introduced here) | Our edit in that file is only the `schedule` conditional-required group |
| `timeout 120 lat check` | **pre-existing errors only** — 273 errors repo-wide; no new errors from the edited `lat.md/livestock-systems.md` links | Verified no diagnostics reference the new `restockVaccine`, `VACCINE_RESTOCK_COST_CENTS` or `herdWorkGuidance` links |
| `timeout 180 bun test tests/unit/w4-care.test.ts` | **blocked by pre-existing import cycle** — `registry.ts:211 Cannot access 'foundationToolEntries' before initialization` via `foundation.ts -> settings.ts -> runner/perturbation.ts -> tools/registry.ts` | Introduced by a concurrent working-tree edit to `runner/perturbation.ts`, not by this remediation. The equivalent herd-work gate assertions are exercised directly in `herd-work-v6.test.ts`. |

### New source anchors

| Anchor | File present | Symbol present | Exported |
|---|---|---|---|
| `src/farmbench/engine/herd-work.ts#herdFecRecord` | yes | yes | yes |
| `src/farmbench/engine/herd-work.ts#restockVaccine` | yes | yes | yes |
| `src/farmbench/engine/herd-work.ts#VACCINE_RESTOCK_COST_CENTS` | yes | yes | yes |
| `src/farmbench/engine/herd-work.ts#herdWorkGuidance` | yes | yes | yes |
| `src/farmbench/engine/livestock-welfare.ts#WelfareReport.bodyConditionScore` | yes | yes | n/a (type field) |

### Outcome

- Findings implemented and verified: HWD-01, HWD-02, HWD-03, HWD-04, HWD-06,
  HWD-07, HWD-08, HWD-09, HWD-10, HWD-11, HWD-12.
- Resolved items re-verified: HW-01, HW-02, HW-04, HW-05, HWD-05.
- No blocking findings remain.
