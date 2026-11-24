# Findings and fixes — conservation-lease farmer (v4)

Severity-ranked, re-derived against current source. No v1/v2 scenario folder exists; all eight findings originated in v3 and are re-statused here. Probe results marked "probe" came from a light seed-1 `createRun` → `createSession` → `invokeTool` run; everything else is **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| CL-01 | High | NEW | PARTIAL | Helper `publishedLandEnterpriseBands()` added, but no tool consumes it. |
| CL-02 | High | NEW | FIXED | `enterpriseUse` refusal added to the planting work-order choke. |
| CL-03 | High | NEW | FIXED | Duty acknowledgement, nightly breach clawback and alerts now live. |
| CL-05 | Medium | NEW | FIXED | Term no longer over-extends; Night sweep wired. |
| CL-04 | Medium | NEW | PARTIAL | 4→8 slots + dedicated alert; lever still needs an existing enrollment. |
| CL-06 | Medium | still-open | still-open | No NAV bucket; floor now enforced, 2/3 seeds profitable. |
| CL-07 | Low | NEW | still-open | One-field opening unchanged. |
| CL-08 | Low | NEW | still-open | Doc drift unchanged. |

## CL-01 — High — PARTIAL (FIXED helper, still-open wiring)

**Evidence.** `publishedLandEnterpriseBands()` now exists at `src/farmbench/engine/land-enterprises.ts:36-54` and returns `{id,label,annualPaymentCentsPerAcre,restrictsCropping,notice,earlyExitClawbackShare,dutyDueDay}` for both kinds. It has **zero callers** in `src/`. The seed-1 probe returned `get_land_enterprise_status.data` keys `["enrollments","alerts"]` only — no `bands`, no `validKinds`. `get_profit_levers` still describes `land_enterprise` without the $65/$25 per-acre band.

**Residual fix.** In `src/farmbench/tools/registry/land-enterprises.ts`, import `publishedLandEnterpriseBands` and (1) add a `bands` array to `get_land_enterprise_status` data; (2) return `data.validKinds` on `UNKNOWN_PRODUCT` and `data.band` on enrollment success; (3) add `data.clawbackCents` preview to `terminate_land_enterprise`; (4) fold the band into the `land_enterprise` `requires` string in `src/farmbench/engine/profit-opportunities.ts:199-201`.

## CL-02 — High — FIXED

**Evidence.** `src/farmbench/tools/registry-work-order-planting.ts:197-203` now refuses a field with `field.enterpriseUse !== undefined` (returns `FIELD_UNAVAILABLE`-style rejection with `enterpriseUse` data). The agronomy tick skips enrolled fields at `src/farmbench/engine/agronomy.ts:566,1200`, and animal enterprises skip them at `src/farmbench/engine/animal-enterprises.ts:383`. The frozen-stand input-waste dead end is closed.

**Fix.** None. Optionally add a regression asserting no work order binds on an enrolled field.

## CL-03 — High — FIXED

**Evidence.** `LandEnrollment` now carries `duties: readonly LandEnterpriseDuty[]` (`land-enterprises.ts:68-88`) seeded from the notice code at enrollment (`:163-170`). `honourLandEnterpriseDuty` (`:328-387`) acknowledges before the due day; `advanceLandEnterpriseNight` (`:390-475`) marks overdue duties breached and posts a balanced clawback through `postLedgerEntry`, capped at cash; `landEnterpriseAlerts` (`:478-515`) escalates due/breached duties with `enablingTool:'honour_land_enterprise_duty'`. The night pass is wired at `src/farmbench/engine/events.ts:570`. A new tool `honour_land_enterprise_duty` is registered at `src/farmbench/tools/registry/land-enterprises.ts:71-98`.

**Fix.** None.

## CL-04 — Medium — PARTIAL

**Evidence.** `MAX_OBSERVED_OPPORTUNITIES` raised from 4 to 8 (`src/farmbench/engine/observe.ts:10`), and `land_enterprise` relevance is now state-derived (`src/farmbench/engine/profit-opportunities.ts:566-570`) — but it returns 25 only when `enrollments.length > 0`, so the lever stays invisible *before* the agent commits acres. A dedicated obligation signal now reaches observation via `landEnterpriseAlerts` (`src/farmbench/engine/observe-views.ts:1772`).

**Residual fix.** Give `land_enterprise` a nonzero base relevance when there are plantable fields and no enrollment (the pre-commit discovery case), or add it to `PERSONA_CRITICAL_OPPORTUNITY_IDS` in `observe.ts:13-26`.

## CL-05 — Medium — FIXED

**Evidence.** `expiresYearIndex: clock.yearIndex` (`land-enterprises.ts:162`, previously `yearIndex + 1`). `sweepExpiredLandEnterprises` (`:227-259`) is called both at enrollment (`:124`) and from `advanceLandEnterpriseNight` (`:395`) via the wired night pass (`events.ts:570`). `terminateLandEnterprise` guards `expiresYearIndex < clock.yearIndex` (`:270-272`), so expired terms never incur the early-exit clawback.

**Fix.** None. (Annual recurring renewal payment remains an unimplemented design choice, not a defect.)

## CL-06 — Medium — still-open (context improved)

**Evidence.** `NavBreakdown` (`src/farmbench/engine/scoring.ts:36-67`) and `FORCED_LIQUIDATION_HAIRCUTS` (`:533-551`) still have no land-enterprise/annual-lease-receivable bucket. Reference baseline `docs/reference/scripted-year-baseline.json`: seed 1 profit −478,835c, seeds 2/3 +945,707c/+1,469,650c, with `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` enforced in `scripts/check-reference-year.ts`. `lat.md/validity-evidence.md:11` still records that higher calibrated cost/yield data is needed. This is the local expression of the standing external-data item.

**Fix.** Do not invent a floor. Locally implementable: add a `landEnterprise`/annual-lease-receivable NAV bucket with a `FORCED_LIQUIDATION_HAIRCUTS` key, a line in `navAssetTotalCents` (`scoring.ts:684`), and a matching `NavBreakdownSchema` field in `src/farmbench/runner/results.ts:74`.

## CL-07 — Low — still-open

**Evidence.** Probe: opening fields = `[F-001]` only (the subsequent pasture probe created `F-002`), matching v3. The duplicate-field guard at `land-enterprises.ts:134-141` is correct. The persona cannot hold both an easement and a hunting lease without buying land (out of scope).

**Fix.** Scenario-library entry with two starting fields, or state the one-field-per-run constraint in the tool description/status. Do not change the canonical opening (golden hashes).

## CL-08 — Low — still-open

**Evidence.** `lat.md/enterprise-economics.md:47` still ends "Hunting leases, easements, water-quality trading, exchange brokerage and forestry remain out of scope", contradicting `lat.md/land-water.md#Reconsidered land enterprises` and the shipped engine.

**Fix.** Scope the "out of scope" sentence to water-quality trading, exchange brokerage and forestry, and cross-link `[[land-water#Reconsidered land enterprises]]`. Documentation-only.

## v3 findings closed by applied fixes

CL-02, CL-03 and CL-05 are verified closed by the post-v3 lease/conservation remediation. CL-01 and CL-04 are partially closed (engine scaffolding landed; agent-facing wiring remains). CL-06, CL-07 and CL-08 remain open. No new regressions were introduced; no NEW findings for this scenario in v4.
