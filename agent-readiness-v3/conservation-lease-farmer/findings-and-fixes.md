# Findings and fixes - conservation-lease farmer (v3)

Severity-ranked findings for the land-income landlord strategy, derived from current source and seed-1 dispatcher probes. There is no v1/v2 audit folder for this scenario; the related `land-expansion-leasing-farmer` audits cover land purchase/rental and contain no easement or hunting-lease findings (grep-verified), so there are no inherited findings to re-status. All eight findings below are NEW except CL-06, which is the local instance of a known cross-persona still-open item.

## Severity ranking

| ID | Severity | Status | Finding |
|----|----------|--------|---------|
| CL-01 | HIGH | NEW | Payment bands, restrictions, and clawback share are not published on the public tool surface. |
| CL-02 | HIGH | NEW | `enterpriseUse` is not enforced at the work-order layer; enrolled acres can be planted into a frozen stand. |
| CL-03 | HIGH | NEW | Stewardship/safety notices are notice-only; no duty tracking, no breach clawback. |
| CL-04 | MEDIUM | NEW | Land-enterprise lever never enters the observation's 4-item opportunity slice. |
| CL-05 | MEDIUM | NEW | One-year enrollment over-extends across year boundaries and is never auto-swept; no recurring payment. |
| CL-06 | MEDIUM | still-open (cross-persona) | No NAV bucket for land-enterprise acres/obligations and no profitability floor; seed-1 year loses ~$51.5k. |
| CL-07 | LOW | NEW | Single-field seed-1 opening prevents holding both easement and hunting lease. |
| CL-08 | LOW | NEW | `lat.md/enterprise-economics.md` still calls easements/hunting leases out of scope. |

---

## CL-01 - Published bands and restrictions are not exposed (HIGH, NEW)

**Evidence.** `LAND_ENTERPRISES` (`src/farmbench/engine/land-enterprises.ts:16`) is referenced only inside that file. `get_land_enterprise_status` (`src/farmbench/tools/registry/land-enterprises.ts:72`) returns `enrollments` plus an `alerts` count; `get_profit_levers` gives `requires: 'eligible acres'`; `EARLY_EXIT_CLAWBACK_SHARE` (`:37`) is engine-only. Seed-1 probe confirmed no tool returns the $65/$25 per-acre bands or the 20% clawback. This contradicts `lat.md/land-water.md#Reconsidered land enterprises` ("publishes annual payment bands and restrictions").

**Fix.** Add `publishedLandEnterpriseBands()` to `src/farmbench/engine/land-enterprises.ts` returning `{ id, label, annualPaymentCentsPerAcre, restrictsCropping, notice, earlyExitClawbackShare }` for each published kind. Use it in: (1) `get_land_enterprise_status` data (`bands` array); (2) `enroll_land_enterprise` result `data.band` and failure `data.validKinds`; (3) `terminate_land_enterprise` result `data.clawbackCents` preview; (4) the `land_enterprise` entry in `src/farmbench/engine/profit-opportunities.ts:180` `requires` string. Tag the helper `// @lat: [[land-water#Reconsidered land enterprises]]`.

## CL-02 - Enrolled acres can still be planted (HIGH, NEW)

**Evidence.** No `enterpriseUse` check exists anywhere in `src/farmbench/tools/`. `createPlantingWorkOrder` (`src/farmbench/tools/registry-work-order-planting.ts`) and the shared `createOperationWorkOrder` choke only handle `energyUse` (`src/farmbench/tools/registry/field-work.ts:1038`). Seed-1 probe: after easement enrollment, `plant_field` with `fieldId: F-001, cropId: corn, acres: 40, seed_units: 120` returned `OK` with active `WO-001` bound to `chisel_plow_12ft`/`W-owner`; `createAgronomySystem` then skips the field (`src/farmbench/engine/agronomy.ts:441,1026`), so the stand never develops. Seed and machine time are consumed for a crop that can never be harvested.

**Fix.** Add `enterpriseUse !== undefined` to the refusal branch in `src/farmbench/tools/registry/field-work.ts:1038`, returning a domain-rejection code `FIELD_UNAVAILABLE` with `enablingTool: 'terminate_land_enterprise'` and data `{ fieldId, enterpriseUse }`. This one choke covers all field-work order variants. Add a unit test in `tests/unit/engine/land-enterprises.test.ts` asserting the rejection and that no work order is bound.

## CL-03 - Notices are notice-only; no breach clawback (HIGH, NEW)

**Evidence.** `LAND_ENTERPRISES[kind].notice` is written once at enrollment (`src/farmbench/engine/land-enterprises.ts:167-171`) and has no other consumer. `landEnterpriseAlerts` (`:286`) only emits "enrollment exists" text with `severity: 'low'`; there is no duty record, due date, acknowledgement, or compliance outcome. The only clawback is voluntary `terminateLandEnterprise` (`:220`) using `EARLY_EXIT_CLAWBACK_SHARE` (`:37`). No night pass or invariant detects a broken obligation, so the persona's "honour notices or pay the clawback when obligations break" branch is unreachable.

**Fix.** (1) Extend `LandEnrollment` with bounded duty records seeded from the notice code (e.g. `dueDay`, `acknowledgedDay`, `breached`). (2) Add `honourLandEnterpriseDuty(state, enrollmentId, dutyCode, clock)` in `land-enterprises.ts` and expose it as a tool action in `src/farmbench/tools/registry/land-enterprises.ts`. (3) Add a night pass wired via `src/farmbench/engine/tick.ts`/`systems.ts` that marks overdue duties breached and posts the clawback through `postLedgerEntry`, reusing `EARLY_EXIT_CLAWBACK_SHARE` and the account/cash debit-credit pattern from `terminateLandEnterprise`. (4) Extend `landEnterpriseAlerts` to escalate due/breached duties and return the alerts themselves from `get_land_enterprise_status`.

## CL-04 - Land-enterprise lever is invisible in the observation (MEDIUM, NEW)

**Evidence.** `MAX_OBSERVED_OPPORTUNITIES = 4` (`src/farmbench/engine/observe.ts:43`) and the slice at `:1143`. `land_enterprise` is index 26 in `PROFIT_OPPORTUNITIES` with default relevance 0 (`src/farmbench/engine/profit-opportunities.ts:180,481`). Seed-1 observation opportunities were `poultry`, `crop`, `livestock_processing`, `herd`; land was absent although `get_profit_levers` listed it among 35 levers.

**Fix.** Give `land_enterprise` state-derived relevance in `opportunityRelevance` (`src/farmbench/engine/profit-opportunities.ts`) - e.g. 10 when `state.fields.length > 0` and no `landEnterprises` seam exists - or apply the cross-persona rotation fix to the four-item slice. Optionally add a dedicated `landEnterprise` observation section carrying bands and duties alongside the existing alert at `src/farmbench/engine/observe.ts:923`.

## CL-05 - One-year term over-extends and is never auto-swept (MEDIUM, NEW)

**Evidence.** `expiresYearIndex = clock.yearIndex + 1` (`src/farmbench/engine/land-enterprises.ts:128`) combined with the active checks `expiresYearIndex >= clock.yearIndex` (`:103,191`) keeps a year-0 enrollment active through year 1. `sweepExpiredLandEnterprises` (`:185`), the only code that deletes `enterpriseUse`, is called only from `enrollLandEnterprise` (`:90`) - no night caller. Full-year seed-1 probe ended at `day 1, yearIndex 1` with `enrollActive: 1` and `fieldUse: conservation_easement`. No renewal payment is booked.

**Fix.** Use a strict end-of-term comparison (or set `expiresYearIndex = clock.yearIndex`) and call `sweepExpiredLandEnterprises(state, clock)` from a Night pass in `src/farmbench/engine/tick.ts`/`systems.ts`. If yearly income is intended, book a renewal credit on the anniversary rather than requiring a fresh `enroll_land_enterprise` call. Guard `terminateLandEnterprise` with the same predicate so expired terms never incur the early-exit clawback.

## CL-06 - No NAV bucket and no profitability floor (MEDIUM, still-open cross-persona)

**Evidence.** `scoreFarmRun`/`navCore` (`src/farmbench/engine/scoring.ts:419,465`) has no land-enterprise component; `landMarketValueCents` counts only owned parcels (`:567`); `FORCED_LIQUIDATION_HAIRCUTS` (`:325`) has no land-enterprise/receivable key. Full-year seed-1 probe: no-op profit -5,407,987c; easement profit -5,147,987c, a delta of exactly one +260,000c payment. The strategy stays ~$51.5k in the red. This is the local expression of the documented open item in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` and `lat.md/validity-evidence.md#Baselines`.

**Fix.** Do not invent an arbitrary floor. Require external economic data / product decision on fixed household/rent costs and yield calibration. Locally implementable now: add a `landEnterprise`/annual-lease-receivable NAV bucket with a `FORCED_LIQUIDATION_HAIRCUTS` key, a line in `navAssetTotalCents`, and a matching `NavBreakdownSchema` field in `src/farmbench/runner/results.ts` so the income stream and obligation are valued. Add a probe pinning "easement year improves NAV by exactly the published band" and "early exit reverses exactly the published clawback share".

## CL-07 - One field in the standard opening (LOW, NEW)

**Evidence.** Seed-1 `FIELDS0` was `[{"id":"F-001","acres":40}]`. A second enrollment on the same field returned `PRECONDITION_FAILED` (the guard at `src/farmbench/engine/land-enterprises.ts:103` is correct). The persona cannot hold both an easement and a hunting lease without acquiring land, which the prompt puts out of scope.

**Fix.** No canonical-opening change (it would break golden hashes per `lat.md/scoring.md#Rankability and validity gates`). Instead, define a scenario-library entry with two starting fields, or state the one-field-per-run constraint in the tool description and status data so the persona can plan a single-enterprise strategy.

## CL-08 - Documentation drift (LOW, NEW)

**Evidence.** `lat.md/enterprise-economics.md#Diversified enterprises` ends with "Hunting leases, easements, water-quality trading, exchange brokerage and forestry remain out of scope", while `lat.md/land-water.md#Reconsidered land enterprises` and `src/farmbench/engine/land-enterprises.ts` implement easements and hunting leases. The statement was true when diversified enterprises were added but was not updated when the land-enterprise tree landed.

**Fix.** Update that sentence in `lat.md/enterprise-economics.md` to scope the "out of scope" claim to water-quality trading, exchange brokerage and forestry, and cross-link `[[land-water#Reconsidered land enterprises]]` for the now-implemented easement/hunting-lease tree. Documentation-only; no source change.
