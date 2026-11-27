# Certification / programs

**Classification: PARTIAL.** Ordinal/lifecycle math is guarded across years; reachability, FSA re-testing, and deadline visibility have gaps.

Intent: `lat.md/compliance-trade.md#Compliance and trade integrity#Certifications`, `lat.md/information-programs.md#Information, programs, and insurance#Programs`, `lat.md/compliance-trade.md#...#Compliance filings`.

## What persists vs resets

| Item | Persisted / reset | Evidence |
|---|---|---|
| Certification ordinal | **Monotonic across years** | `src/farmbench/engine/certifications.ts:56#certificationOrdinal` = `yearIndex*365 + day` |
| Transition countdown | Correct across years | `certifications.ts:91#certificationDaysRemaining`, `:82-87`. Probe organic (3-yr): y0 `1095`, y1 `730`, y2 `365`, y3 `0`/`certified` |
| Suspension / expiry | Year-aware | `certifications.ts:62#certificationStatus`, `:67-81` compares ordinals with `suspendedUntilYearIndex`/`expiresAt` |
| Expected annual records | Year-aware | `certifications.ts:183#certificationExpectedRecords`, `:191-197` divides ordinals by 365 and subtracts `transition_years` |
| Audit at sale | Unchanged across years | `certifications.ts:213#certificationAuditFires` — v2 CE-12: only caller is `resolveCertificationSale`, no nightly audit |
| FSA payment recurrence | Re-fires once per year per crop | `src/farmbench/engine/programs.ts:913#postFsaArcPlc`, `:914` day-215 gate, `:931` paid key `FSA_PAID_PREFIX + yearIndex + ':' + crop` — guarded |
| FSA acreage evidence | Must be re-filed per year | `programs.ts:935#filedAcreageFor(apps, clock.yearIndex, crop)`, `:937#fsaPlantedAcresForCrop(..., clock.yearIndex)`; planted-history spot check at `:939-959` |
| Program application state | Persists (prefix-keyed) | `programsState.applications` entries `arc_plc:<kind>:<crop>` selected at `:915-918` |
| Named deadlines to agent | Partially visible | `src/farmbench/engine/observe.ts:1297#namedDeadlines`, `:35-36` 60-day horizon; certification expiry/reinstatement at `:1369-1391`, compliance filings `:1409-1430` |

## Gaps found

1. **Dead one-season remediation.** `certifications.ts:106#certificationsWithTransitional` and `:116#certificationUnreachableThisRun` exist but have **no callers** in `src/` (grep: only their definitions). The `organic_transitional` profile (`transition_years:0`, `premium_pct:9`, `certifications.ts:23`) is never added to the loaded catalog or tool surface. So the v2 CE-1 finding (organic's 3-year transition exceeds a 365-day run; 18% premium never pays) still holds in practice.
2. **`certificationUnreachableThisRun` is not multi-year aware.** Its predicate at `certifications.ts:120` is `transition_years*365 > 365 - clock.day`, which ignores `yearIndex`. Probe: `organic` at year 2, day 1 still reports `true` even though the ordinal probe shows it becomes certified at year 3. If surfaced to an agent in a multi-year run it would wrongly flag a reachable certification.
3. **FSA spot-check on standing crop.** `postFsaArcPlc:937-959` uses `fsaPlantedAcresForCrop` and `acreageSpotCheck` (`:1035`); a normal harvest before day 215 leaves no standing crop and emits `FSA_SPOT_CHECK_FAILED` with no payment — v2 CE-2. This recurs every year, so a 2–3 year run can miss multiple payments.
4. **Election/enrolment mismatches and unwired eligibility.** `FSA_ENROLMENT_DEADLINE_DAY=30` (`programs.ts:101`) vs tool-side `ARC_PLC_DEADLINE_DAY=306`; `fsaEligibility` (`:149`) and `programStackingConflict` are not called from the grant tool — v2 CE-3/CE-10.
5. **Retention windows.** `certificationRecordsComplete`/audit is probabilistic at sale (`:201`, `:213`); no nightly audit. `expireEcosystemRecords` has no callers — v2 CE-12. No year-boundary reset, but no multi-year enforcement either.

## Proposed fixes (prose, not applied)

- Wire `certificationsWithTransitional` into `src/farmbench/catalog/certifications.ts#loadCertificationCatalog` (or the certification tool registry) and call `certificationUnreachableThisRun` from `get_certifications`; make the latter use `certificationOrdinal` remaining time against the run's remaining horizon rather than `365 - clock.day`.
- Replace the FSA standing-crop-only evidence at `programs.ts#postFsaArcPlc` with planted-history/acreage-report evidence keyed by year (v2 CE-2 fix); import the engine enrolment deadline into the tool path (CE-10); call `fsaEligibility`/stacking checks before appending elections (CE-3).
- Add a nightly certification audit hook and wire or remove `expireEcosystemRecords` (CE-12).

## Runtime evidence

Certification ordinal/daysRemaining probe above; `certificationUnreachableThisRun` probe (y0 and y2 both `true`); caller grep. No live multi-year certification/FSA dispatcher probe was run, so FSA recurrence behavior is code-traced (paid key is year-indexed) rather than claimed as observed.

## Cross-relevance

`agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-1, CE-2, CE-3, CE-9, CE-10, CE-12, CE-V. `lat.md/agent-readiness.md#Certified and ecosystem-services farmer` (3-year transition; FSA spot check). The current tree's dead transitional helper is an unrecorded partial remediation.
