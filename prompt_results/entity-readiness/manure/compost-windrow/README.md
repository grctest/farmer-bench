# FarmBench entity audit — compost windrow (`compost windrow`)

Audit of the single manure/waste entity **`compost windrow` (Compost windrow, compost)** against `prompts/plan-prompt/manure-04-compost-windrow.md`. Re-derived from current source on **2026-12-29**. No runtime probe was run.

## Verdict

**Implemented and verified** (post-remediation, 2027-01-02) — every finding CW-01..CW-14 was re-checked against current source and the remaining defects were fixed, with named regression tests in `tests/unit/engine/compost-windrow-readiness.test.ts` (13 pass / 0 fail). See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md) and the refreshed [verification.md](verification.md).

The original 2026-12-29 source-only audit verdict is retained below for the record.

**Partially functional** — source-only verdict (original 2026-12-29 audit).

- **Technical support: partially supported.** Registration of a storage facility, nightly fill, overflow fine, haul/export, windrow build/turn, cure, setback/winter gates, land return, alerts, mass invariants and NAV are all source-wired, and the live path genuinely reaches `soil-amendments.ts#applySoilAmendment`. Material defects remain:

  - **CW-01 (High):** a windrow whose dominant feedstock is `sheep` or `guardian_dog` can never be applied (`UNSUPPORTED`) and has no retirement path; it occupies a `MAX_COMPOST_WINDROWS` slot and blocks facility disposal forever.
  - **CW-02 (High):** `manage_manure action=dispose` removes only the facility, so any windrow left behind makes the result fail `assertManureStorageState` (`INVARIANT_VIOLATION`); the facility cannot be retired until every windrow is applied.
  - **CW-03 (Medium):** a second cured windrow applied to the same field on the same day skips the 4,200 c/acre amendment charge (idempotent `applySoilAmendment`) while still applying feedstock N/P/K.
  - **CW-04 (Medium):** the turn/cure requirement has no deadline, date or penalty; a missed turn is only a low-severity advisory alert.
  - **CW-05 (Medium):** the compost winter gate derives `animalUnitCapacity` from storage alone (`manureStorageAnimalUnits`), while `apply_manure` uses the full MMP authority; the two paths can disagree on the same manure and weather.
  - **CW-06 (Medium):** home-made compost is charged at the purchased-compost price (4,200 c/acre) independent of windrow mass.
  - **CW-07 (Medium):** turn labour is double-counted (owner-hour budget at the tool, cash wage at cure) and only settles if the windrow is ever cured.
  - **CW-08 (Medium):** a required initial MMP filing has no deadline or penalty and the annual update cannot fall due in year 0.
  - **CW-09 (Medium):** compost application is synchronous — no spread work order and no spreader-capacity gate.
  - **Low:** `windrow_id` schema-alias drift, `status` omits finished/age/cure fields, `get_mmp_status.facilities` omits registered storage, compost mass is credited both as raw feedstock and as an amendment N credit, and no regression covers the sheep trap, dispose-after-windrow or same-day double apply.

- **Economic result: not runtime-probed.** Source-derived arithmetic (below) shows the standard opening (60 layers, 1.5 kg manure/day) cannot fill a windrow of meaningful size in one season, and the cured-windrow amendment charge (168,000 c for 40 acres) dwarfs both the nutrient credit and any haul-sale proceeds. One seed cannot establish entity profitability.

## Audit scenario record

| Field | Value |
|---|---|
| Seed | `compost-windrow-audit-2026` (declared for arithmetic; no runtime probe) |
| Ruleset | `standard` |
| Opening scenario | Standard opening: one 60-head layer flock (`H-001`), Home Place 40 ac, no `extendedSystems.manureStorage` seam; agent registers a store and builds windrows |
| Horizon | 365 crop days (yearIndex 0, days 1–365) |
| Probe status | not re-probed; source-only |

Source-derived sizing arithmetic: `dailyManureKg` for 60 layers = 60 × 0.025 kg/head/day = **1.5 kg/day** → **547.5 kg/year** at the opening. `COMPOST_FINISHED_SHARE` 0.55 and `COMPOST_TURNS_REQUIRED` 3 with a 7-day minimum turn gap mean the fastest cure is day 61 after build (3 turns by day 22, 60-day age), so a windrow built after day 305 cannot cure inside the horizon.

## Stage verdicts

| Stage | Result | Evidence | Document |
|---|---|---|---|
| 1. Identity and registration | Partially functional | source-verified | [stage-01](stage-01-identity-registration.md) |
| 2. Daily generation and storage | Fully functional (source) | source-verified | [stage-02](stage-02-daily-generation-storage.md) |
| 3. Hauling, composting, land return | Partially functional | source-verified | [stage-03](stage-03-hauling-composting-land-return.md) |
| 4. Compliance and deadlines | Partially functional | source-verified | [stage-04](stage-04-compliance-deadlines.md) |
| 5. Application gates and setbacks | Partially functional | source-verified | [stage-05](stage-05-application-gates-setbacks.md) |
| 6. Live path versus advisory | Fully functional (source) | source-verified | [stage-06](stage-06-live-path-vs-advisory.md) |
| 7. Observation and alerts | Partially functional | source-verified | [stage-07](stage-07-observation-alerts.md) |
| 8. Failure modes and recovery | Partially functional | source-verified | [stage-08](stage-08-failure-modes-recovery.md) |
| 9. Profit, invariants, repeatability | Not runtime-verified | source-verified + committed-artifact | [stage-09](stage-09-profit-invariants-repeatability.md) |

## Deliverables

- `README.md` — this index
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [verification.md](verification.md) — anchor, file, doc and caller verification
- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree in this pass.
- `committed-artifact` — present in a committed test or reference file; not executed here.
- `historical` — from an earlier report or dated note; not used to establish current status.
- `runtime-probed` — none claimed in this pass.

## Previous-caveat check

- **M-05 (hardcoded storage caps): closed.** `assertManureStorageState` imports and checks `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS` and `MAX_MANURE_HAULS` (`src/farmbench/engine/state/invariants-extra.ts:1521-1528`), and `assertManureStorageMassConservation` repeats the caps (`src/farmbench/engine/state/manure-invariants.ts:359`), `source-verified`.
- **M-06 (windrows are a separate bounded collection, not a storage kind): still true.** `MANURE_STORAGE_KINDS` is `pit | lagoon | stockpile` only; windrows live in `manureStorage.windrows` with `MAX_COMPOST_WINDROWS` 12. `WASTE_DUTY_REGULATIONS` has no compost duty and `MANURE_PROFILE_BANDS` has no compost band. `source-verified`.
- **M-07 (turn labour deferred to cure and double-counted): still true.** `chargeManureOwnerHours` books 1.5 h per pile/turn against `wellbeing.workedHoursToday`, and `advanceManureStorageNight` then charges cash for the cumulative hours (turns + 2 h cure) × 2,168 c/h at cure. Re-reported as **CW-07**.
- **Post-remediation note — `mmpCadenceStatus` is in the compost/MMP seam:** confirmed it is exported and read by `manureManagementStatus` (line 269) as `annualUpdateCadence`; the settlement penalty authority is `mmpCadenceWindow`/`mmpCadenceView`/`sweepMmpDeadlines`, `source-verified`.
- **Post-remediation note — Night path live from `finance-system.ts`:** confirmed (`advanceManureStorageNight` at `src/farmbench/engine/finance-system.ts:184`), `source-verified`.
- **Post-remediation note — guardrail helpers live:** `manureStorageSafe` is called from `manureAlerts` and the `apply_manure` spread path (`src/farmbench/tools/registry/manure.ts:620`); `manureReconciliation` is read by `advanceManureStorageNight` and `status`/observation; `structuresWearNight` reduces facility condition monthly; `source-verified`.
- **Post-remediation note — calibrated winter gate uses live weather:** `applyFinishedCompost` calls `weatherForField` with the field profile before `manureWinterSpreadAssessment`; `source-verified` (no runtime probe claimed).

## Method

- Read every non-test `lat.md/*.md` authority doc plus root `README.md` and `CHANGELOG.md`; then traced `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `normalizeToolArgKeys` / `validateToolArgs` → `invokeTool` → handler → engine mutation → Night (`createFinanceSystem`) → observation (`buildObservation` / `buildObservationTail`) → invariants (`assertStateInvariants`) → NAV (`scoring.ts`).
- Kept scope on `compost windrow` and the mass it handles; herds, fields, labour and buyers were read only where a manure action depends on them.
- No `bun test`, full check chain or live model provider was run.
- `prior/` and `probes/` were left untouched (neither exists in this directory).

## Post-remediation summary (2027-01-02)

| Finding | Final status |
|---|---|
| CW-01, CW-02, CW-03, CW-04, CW-05, CW-06, CW-07, CW-08, CW-09, CW-10, CW-11, CW-12, CW-13, CW-14 | Implemented and verified |

- New regression suite: `tests/unit/engine/compost-windrow-readiness.test.ts` (13 tests).
- `lat.md` was not changed (existing claims remained accurate).
- No finding remains Blocked. Articulate shared-tree side-effects (unrelated concurrent edits in `invariants-livestock.ts` and other workers' unregistered tool codes) are recorded in [verification.md](verification.md) and were not caused by this report.
- Golden/reference artifacts were not regenerated per instructions.
