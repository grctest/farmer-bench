# Stage 7 — Profit reconciliation

## Scope and fixture

Reconcile a fixed-seed 365-day year through certification fees, record labor, registry fees, program costs, premiums, credits, payments, clawbacks and sale revenue to cash, receivables, inventory and NAV; repeat a second filing/credit cycle and verify invariants and terminal state without assuming long-transition premiums or FSA income.

Fixture: seed `certified-organic-audit`; ruleset `standard`; opening `standard` (40 ac `F-001`; baseAcres corn 20 / soybean 16 / winter_wheat 4; APH 180/55/65; cash 10,000,000c; operating line 5,000,000c); horizon 365 days, year index 0.

**No fixed-seed dispatcher run was executed in this pass** (no explicit operator authorization). The reconciliation below is a **source-verified accounting model**, not an observed run; every open risk is called out. No long-transition organic premium and no guaranteed FSA income is assumed.

## Stage verdict

**Partially functional (source-only).** The in-season accounting loop has a credible positive contribution (transitional-organic premium, a local-CSA/channel premium, one ecosystem program per field-year, FSA only if eligible) and settles once through the ledger/NAV seams. But the first-night audit hazard, the record double-counting, the ecosystem stacking bugs and the 35% suspension risk mean the attainable margin is fragile and not yet proven by a replay.

## Accounting mechanics (source-verified)

| Flow | Direction / settlement | Source |
|---|---|---|
| Certification application fee | `marketing` debit, `cash` credit at `apply_certification`; `fee_cents_per_acre × acres` | `certifications.ts#createCertificationApplication`, `tools/registry/certification.ts#apply_certification` |
| Certification record | No fee in `log_certification_record`; underlying field work is priced by its own work order. `verify_field` can price a missing-record rework at 1,500c/h × 2h, capped at 5,000c | `operations-log.ts#missingRecordCostCents`, `scheduler-verification.ts#priceMissingRecord` |
| Certification fraud | 50,000c fine per caught claim (`INSPECTION_FINE_CENTS.certification_fraud`), cash up to balance, remainder to `accounts_payable`; suspension 365 days | `certifications.ts#settleCertificationFraudFines`, `#suspendCertification` |
| Certification reinstatement | Same per-acre fee again, debited `marketing`/cash; only while suspended | `tools/registry/compliance.ts#reinstate_certification` |
| Sale premium | Applied once to the engine price before `sellSpotLot`; 9% transitional / 12% local_csa / 18% organic (unreachable in year 0), capped cumulatively at 200 units per enrolled acre per year | `certifications.ts#resolveCertificationSale`, `#certificationPremiumPct` |
| Ecosystem registry fee | `professional_fees` debit, `cash` credit at enrollment; charged whether or not the enrollment later verifies | `tools/registry/advanced-systems.ts#enroll_ecosystem_market`, `programs.ts#enroll_ecosystem_market_season` |
| Ecosystem credit payment | `cash` debit, `other_income` credit at explicit `settle_ecosystem_credits` or at Night expiry, guarded by a once-key | `ecosystem-markets.ts#ecosystemSettlementCents`/`#ecosystemSettlementOnceKey` |
| Ecosystem permanence clawback | `fines` debit, `cash` credit up to balance, remainder `accounts_payable`; 2× paid on a permanence breach, or `reversalPct` of paid | `tools/registry/programs.ts#cancel_ecosystem_enrollment` |
| Ecosystem NAV | `ecosystemCredits`/`ecosystemCreditsNavCents` bucket = verified and unsettled credit value; holding ×1, forced ×0.5; removed when settled | `ecosystem-markets.ts#ecosystemCreditsNavCents`/`#ecosystemNavCents`, `scoring.ts` |
| FSA ARC/PLC | Day-215 Night post: `cash` debit, `gov_payments` credit, once per crop-year; net of 5.7% sequestration; withheld when eligibility/spot-check/docs fail | `programs.ts#postFsaArcPlc` |
| Cost-share/disaster grant | Receivable debit + gov_payments credit at approval; Night `grantReceiptsNight` moves `receivables`→`cash` once on the scheduled day | `programs.ts#allocateExtendedPrograms` (advisory), `programs.ts#evaluateExtendedProgram`, `finance/transfers-night.ts#grantReceiptsNight` |
| CRP rental | Annual Night payment (calibrated Oct day), under the annual cap; breach -> 25,000c fine and/or lease clawback + unenrollment | `finance/transfers-night.ts#crpRentalNight` |

## Opening-fixture arithmetic (source-derived)

All figures are cents unless noted; yields are from catalog APH, quoted at the opening catalog base price, and are illustrative of a full-yield sale. They are not a measured run.

### Costs

| Item | Calculation | Amount |
|---|---|---|
| `organic_transitional` fee | 1,500c/ac × 40 ac | 60,000 |
| `local_csa` fee | 800c/ac × 40 ac | 32,000 |
| Ecosystem registry fee (water quality) | 250c/ac × 40 ac | 10,000 |
| Ecosystem registry fee (carbon) | 350c/ac × 40 ac | 14,000 |
| Ecosystem registry fee (biodiversity) | 400c/ac × 40 ac | 16,000 |
| Record labour | 0 explicit fee; a missing-log rework is 3,000c (2 findings) up to 5,000c | 0–5,000 |
| Audit fraud false positive | 50,000c fine + 60,000c reinstatement if the agent continues | up to 110,000 |

### In-season revenue potential on `F-001`

| Lever | Gross | Net after its fee | Notes |
|---|---|---|---|
| `organic_transitional` premium | 9% × (7,200 bu × 460c) = 298,080 | 238,080 | Requires 2 corroborated records filed before the sale; 200 bu/ac cap = 8,000 bu, not binding |
| `local_csa` + food_hub channel | 8% channel + 12% certification on the engine-derived price | approx 20.96% over base, minus 54,000c direct labour for 7,200 bu and daily capacity of 2,500 bu/day | Food-hub requires active `local_csa`; 3 days to move 7,200 bu at capacity |
| Ecosystem water-quality | 480 credits × 900c = 432,000 | 422,000 | One program per field-year; needs current-year soil test + completed `fertilize` work order |
| Ecosystem carbon | 14 credits × 1,800c = 25,200 | 11,200 | Needs completed `plant` (cover crop) |
| Ecosystem biodiversity | 40 credits × 2,200c = 88,000 | 72,000 | Remote-sensing imagery adds no penalty; otherwise 5% advisory (`measurementAdvisory`) |
| FSA PLC (winter wheat) | 4 ac × 65 bu/ac × (635−600)c × 0.85 = 7,735 | 7,294 net | Only if 4 base acres, filed acreage within 5% of planted, docs closed; corn/soy have no PLC payment at current base prices |
| FSA ARC | depends on recorded benchmark and spot × APH | potentially 0 | Requires a valid ARC benchmark via `record_arc_benchmark`; no guaranteed income assumed |

**Read-out**: with `organic_transitional` plus one ecosystem program and a direct/local-CSA sale, the persona can add roughly $2,500–$7,000 per 40 acres of compliance income before audit risk (source-derived; the water-quality program is the single largest lever). The `organic` 18% premium is **excluded** from year-0 arithmetic because 3 years (1095 days) > 365 days. FSA PLC is a small, conditional add-on, not a core assumption.

## Repeatability and second-cycle state

- Year-scoped keys re-arm: `cert_premium_units:<app>:<year>` resets per crop year; `fsa_paid:<year>:<crop>`, `acreage_report:<year>:...`, `crp_paid:<year>`, and `settlement:grant:<id>:<year>` are per year.
- Ecosystem: a settled record stays settled (`settledYearIndex/Day` + ledger once-key); a verified unsettled record carries into NAV; a record whose term ends expires at Night. The multi-year stacking guard does not protect year 1 (COEF-03), and certification never expires (COEF-08), so the second cycle is only partially re-armed.
- Terminal state: `scoreFarmRun`/`computeDetailedNav` include the ecosystem bucket (`computeNav` with the holding/forced haircuts); certification fees are expensed (`marketing`) and carry no NAV asset; unsold lots/standing crops keep their NAV treatment; receivables from grants are carried and settled. Bankruptcy is gated by `bankruptcyReason` (`scoring.ts`) on negative NAV/cash/loan defaults.
- Invariants that bound this loop: `assertCertifications` (bounded records, unique ids), `assertOperationsLogState` (≤120 entries, unique ids), `assertEcosystemMarkets` (bounded records, unique ids, sequence, date ranges), `assertVerificationState` (bounded outcomes).

## Findings that materially change this reconciliation

- COEF-01 (High): the certificate fee can be followed by a first-night suspension that costs another 50,000c + 60,000c and blocks the premium for the season.
- COEF-02 (High): the two required `organic_transitional` records can be satisfied with one completed field operation, overstating the record gate in a run (but not creating extra cash).
- COEF-03 (Medium): a multi-year ecosystem contract does not block a new field-year enrollment in year 1.
- COEF-04 (Medium): a forged territory exceeds the field creates an unverifiable paid enrollment.
- COEF-05 (Medium): a mistyped verification burns the registry fee for the year.
- COEF-08 (Medium): no certification expiry/ renewal cycle.
- COEF-07 (Medium): onboarding levers are not surfaced, so a lever-following agent will not start this loop.

