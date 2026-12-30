# Verification

Re-derived on 2026-12-29 against the current `src/`, `lat.md/`, dispatcher
runtime and committed reference manifests.

## Scope and limitation

A full 365-day live dispatcher year is impractical in this environment
(advancing one simulated day through the dispatcher takes several seconds and
the full year is far beyond the session budget). The audit therefore combines:

1. **Source verification** of every prompt anchor and its live-caller chain in
   the current tree.
2. **Fixed-seed (`--seed 1`) short dispatcher probes** (days 1–4) that exercise
   sampling, turnaround, availability, condition-driven noise, IDW, credit
   timing, night settlement, and decision readout.
3. **Engine-level probes** (`createSoilTestRecord`, `soilTestTurnaroundDays`,
   `addSoilTestBusinessDays`, `soilTestNitrateCredit`, `interpolateSoilTestIdw`)
   for boundary and condition cases.
4. **Committed reference artifacts** for the public tool schema surface
   (`docs/reference/tools/observe.json`, `observe-5.json`) to confirm what the
   released manifest exposes.

The year-scale claims in this report are therefore source-verified +
short-horizon probe-verified, not full-year simulation runs. A full-year probe
is unnecessary for the delay/noise contract because the relevant date arithmetic
(`soilTestAgeDays`, `soilTestResultAvailable`, `addSoilTestBusinessDays`) is
pure and is directly unit-probed; but note that seed-1 season-scale weather
coverage (e.g. whether `recent_heavy_rain` ever fires later in the year) was
scanned from the weather functions rather than simulated day-by-day.

## Prompt anchors and live-caller chains

| Anchor | Present | Exported | Live caller(s) |
|---|---|---|---|
| `src/farmbench/engine/soil-test.ts#soilTestTurnaroundDays` | yes | yes | `createSoilTestRecord` (`soil-test.ts:355`), used by `soil_test` (`field-work.ts:1194`) |
| `src/farmbench/engine/soil-test.ts#addSoilTestBusinessDays` | yes | yes | `createSoilTestRecord` (`soil-test.ts:355`), `assertSoilTestRecord` (`soil-test.ts:625`) |
| `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` | yes | yes | `get_soil_report` (`observe.ts:1018`), `get_corn_mrtn_n_rate_band` (`observe.ts:831`), `soil_test` (`field-work.ts:1307`), `createFertilizerWorkOrder` (`registry-work-orders.ts:1657`), `getFieldStatus`/`getZoneDetail` (`observability.ts:553,1338`), `filedSoilTestForYear` (`soil-test.ts:457`), `observe-views` (`:5448`) |
| `src/farmbench/engine/soil-test.ts#interpolateSoilTestIdw` | yes | yes | `get_soil_report` (`observe.ts:1039`, only after availability + `precision_grid`) |
| `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit` | yes | yes | `get_soil_report` (`observe.ts:1024`), `get_corn_mrtn_n_rate_band` (`observe.ts:842`), `soil_test` (`field-work.ts:1311`), `createFertilizerWorkOrder` (`registry-work-orders.ts:1669`), `settleSoilTestNitrateCredits` (`soil-test.ts:553`) |
| `src/farmbench/engine/soil-test.ts#assessSoilTestSamplingConditions` | yes | yes | `createSoilTestRecord` (`soil-test.ts:368`) ← `soil_test`; `soilTestWarningsMatchConditions` |
| `src/farmbench/engine/soil-test.ts#soilTestCompositeCount` | yes | yes | `createSoilTestRecord`, `assertSoilTestRecord`, `soil_test` |
| `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits` | yes | yes | `settleStripTrialsNight` (`strip-trials.ts:333`) ← finance night system (`finance-system.ts:187`) |
| `src/farmbench/tools/registry/field-work-advisory.ts#soilTestSamplingConditions` | yes | yes | `soil_test` handler (`field-work.ts:1187`) |
| `src/farmbench/engine/soil-test.ts#SOIL_TEST_ERROR_MODEL` | yes | yes | `soilTestErrorModelForVersion` ← `get_soil_report` |

Zero-caller prompt anchors: **0** (all five named helpers have live callers).

## Source files cited

- `src/farmbench/engine/soil-test.ts` — cost/cores/depth constants, composite
  count, condition assessment, turnaround, business-day addition, record
  creation, availability, ageing, nitrate credit, night settlement, IDW.
- `src/farmbench/tools/registry/field-work.ts` — `soil_test` handler
  (`:1072`), ledger posting, `fact`/`prescriptionsPending` response.
- `src/farmbench/tools/registry/field-work-advisory.ts` —
  `soilTestSamplingConditions` (`:297`), `precisionGridPrescription`.
- `src/farmbench/tools/registry/observe.ts` — `get_soil_report` (`:976`),
  `get_corn_mrtn_n_rate_band` (`:761`), `get_observation` field filtering.
- `src/farmbench/tools/registry/observability.ts` — `get_soil_status` alias
  (`:2448`), pending zone/prescription gates (`:550`, `:1335`).
- `src/farmbench/tools/registry/advanced-systems.ts` — `get_management_zones`
  (`:2878`, leak).
- `src/farmbench/tools/registry-work-orders.ts` — `createFertilizerWorkOrder`
  credit read and warning (`:1406-1720`).
- `src/farmbench/engine/strip-trials.ts` — `settleStripTrialsNight` (`:329`).
- `src/farmbench/engine/finance-system.ts` — night wiring (`:187`).
- `src/farmbench/engine/crop-zones.ts` — `describeManagementZoneSeam`
  (`:1762`).
- `src/farmbench/engine/soil.ts` — water-profile invariant (`:250-261`).

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/precision-agronomy.md#Soil testing` | yes |
| `lat.md/information-programs.md#Information dating` | yes |

## Runtime probes executed (seed 1, all exit 0)

| Probe | Script / output | What it proves |
|---|---|---|
| Sampling, turnaround, availability | `probes/probe-01-sampling-turnaround.seed1.{ts,out}` | composite cost + ledger, conditions, caller-arg ignore/echo, boundary mapping, weekend skip, pending→complete gate, no pre-availability credit, `get_soil_report` fieldId failure |
| Conditions, noise, IDW | `probes/probe-02-condition-noise.seed1.{ts,out}` | condition warnings/double uncertainty, readings differ at same seed/day, waterlogging unreachable, IDW 5×5 matches engine, pending grid withholds from report/field status |
| Credit timing + decision + settlement | `probes/probe-03-credit-decision.seed1.{ts,out}` | MRTN band unchanged before availability and reduced after; credit object; night settlement once; idempotence; ledger POST-000002 |
| Pending leak + scouting + dating | `probes/probe-04-pending-and-scout.seed1.{ts,out}` | `get_management_zones` leaks pending zones/rates; `scout_field_visit` does not alter conditions; age/validity metadata |

## Summary

- Prompt anchors checked: 5
- Missing anchors: 0
- Zero-caller anchors: 0
- `lat.md` references unresolved: 0
- Runtime probes executed: 4 fixed-seed dispatcher probes + engine boundary
  probes, all exit 0
- Findings: 1 High, 3 Medium, 1 Medium/Low, 2 Low, 1 Low/Medium, 1 Low wiring
