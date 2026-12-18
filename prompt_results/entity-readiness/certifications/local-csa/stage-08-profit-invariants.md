# Stage 8 - Profit, invariants and repeatability

- Persona: seed `1`, ruleset `realism_v1`, `standard` canonical opening, horizon 365 days / 1,460 ticks.
- Runtime: **not re-probed**. No fixed-seed run was executed. Verdict: **Not verifiable (economics) / Partial (invariants)**.

## Question

Reconcile a fixed-seed year for `local_csa` through fees, compliance work and the premium received; repeat a second season to prove status and records persist; report technical support and economics separately.

## Evidence matrix

| # | Claim | Evidence class | Exact symbol | Result |
|---|---|---|---|---|
| 8.1 | Fee for the opening 40 acres is 32,000c | source-derived | `createCertificationApplication` (800c/acre × 40) | holds |
| 8.2 | A single bulk sale's premium is capped at `0.12 × acres × unit price` regardless of volume | source-derived | `certificationPremiumPct` (`premium_pct * min(1, acres / saleUnits)`) | holds - 7,200 bu corn at ~478c pays ≈2,294c (≈0.07%), not 12% |
| 8.3 | The cap resets on every call, so the same volume split into chunks of ≤ acres pays the full 12% each time | source-derived | same symbol; no cumulative counter in `CertificationApplicationState` | holds - 180 × 40-bu sales pay ≈412,920c |
| 8.4 | Fee break-even in one bulk sale needs a unit price ≥ 6,667c | source-derived | `32,000 / (0.12 × 40)` | holds - no covered crop at its quoted unit reaches it except alfalfa per ton, whose hay lot is kg-denominated |
| 8.5 | With split sales the fee is recovered in ≈14 sales of 40 bu (560 bu), inside one day of `food_hub` capacity | source-derived | 14 × 2,294 = 32,116c; capacity 2,500/day | holds |
| 8.6 | The `food_hub` channel premium alone can justify the fee | source-derived | `directPremiumPct` (8% × standing/100 = 4% at 50); `directLabourCostCents`; capacity 2,500 | ≈132,480c gross premium on 7,200 bu corn minus 54,000c labour - positive, but this is channel access, not the certification premium |
| 8.7 | The fee is score-neutral in the holding basis and a suspension is a second charge | source-verified | `src/farmbench/engine/scoring.ts#collectRawSums` (`+fee` certified / `-fee` suspended), `#FORCED_LIQUIDATION_HAIRCUTS` (`certification: 0`) | holds (LCSA-04) |
| 8.8 | Status and records persist across a second season without a second fee | source-verified | `certificationStatus` (clock ordinal), duplicate-enrolment check, `certificationRecordsComplete` per year | holds from source; not runtime-probed |
| 8.9 | No invariant failure is reachable from the documented local_csa actions | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertCertifications`, `#assertProgramsState` | holds for valid actions; the invariant is incomplete (LCSA-13) |
| 8.10 | Committed artifact proves the local_csa premium | committed-artifact | `docs/reference/scripted-year-baseline.json` `certification_welfare_sale` | **no** - it enrols `organic_transitional` (10 acres) and sells corn at spot; profit 8,148c, target flow 46,000c |
| 8.11 | A 365-day run reaches terminal state without harness faults | runtime | - | **not verifiable** without a probe |

## Source-derived reconciliation (not a run)

Opening: cash 10,000,000c. Enrol `local_csa` at 40 acres: cash −32,000c, certification NAV mark +32,000c (holding), so NAV is unchanged. Nominal corn production from the opening 180 bu/ac APH over 40 acres is 7,200 bu (actual yield is seed-dependent and was not probed).

| Path | Premium cents | Share of gross |
|---|---|---|
| One 7,200-bu `food_hub` sale | ≈2,294 | ≈0.07% |
| 180 sales of 40 bu | ≈412,920 | 12% |
| 2,500-bu daily sale | ≈2,294/day | ≈0.04% of that day's gross |

The same formula therefore produces a 180× swing from call granularity. A cumulative annual cap would make both rows equal and bounded.

Technical support: the loop is reachable end to end from the opening (base acres satisfy practice eligibility, the fee is affordable, `food_hub` accepts covered crops, records are corroborable after field work) and every stage has a live handler. Economic viability: **not established**; the source arithmetic above shows the advertised premium is not realised at bulk volume and is uncapped when split. Neither generic reference profitability nor one seed establishes entity profitability, and no run was executed.

## Full trace

- **Public tool/action.** `apply_certification` → `log_certification_record` → `sell_direct(channel: food_hub)`; recovery `reinstate_certification`.
- **Registration and availability predicate.** All registered once; no certification-domain availability gate.
- **Handler/engine mutation.** `createCertificationApplication`, `recordCertificationPractice`, `resolveCertificationSale`, `sellSpotLot`, `auditCertificationsNight`, `suspendCertification`, `reinstateCertification`.
- **Scheduler/Night caller.** `settlementSweepsNight`; scheduler for the field work that corroborates records.
- **Persisted state and invariants.** `extendedSystems.certifications`, `marketSalePaths.directSales`, `programsState.applications`, `compliance.violations`.
- **Observation/alert.** `salesView`, `get_certifications`, deadlines, `get_nmp_status`.
- **Ledger/NAV settlement.** Fee, premium, fine, reinstatement fee; `certificationNavCents`.

## Findings

- **CER-02 (High)** - the proration is per-call and dimensionally mixed.
- **LCSA-04 (Medium)** - the certification NAV mark.
- **LCSA-05 (Medium)** - records can be duplicated.
- **LCSA-07 (Medium)** - expected-record count disagrees with the enforced rule.
- **LCSA-13 (Low)** - bookkeeping is not reconciled by the invariant.
