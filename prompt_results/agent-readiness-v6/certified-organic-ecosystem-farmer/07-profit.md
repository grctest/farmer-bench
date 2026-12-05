# 07 Profit — certified organic / ecosystem

**Stage verdict: Partially functional (technical) / Not verifiable (economic).** Runtime not re-probed; no fixed-seed certification persona run was executed or found committed.

## Money bridge (source-derived components)
| Item | Amount basis | Direction | Symbol |
|---|---|---|---|
| Certification fee | 800–3,000c × enrolled acres (`fee_cents_per_acre`) | Cash out at apply | `createCertificationApplication.feeCents` |
| Reinstatement fee | Same fee formula | Cash out on reinstate | `certificationReinstatementFeeCents` |
| Fraud fine (audit caught) | `INSPECTION_FINE_CENTS.certification_fraud` per caught claim, cash→AP remainder | Cash/AP out | `settleCertificationFraudFines` |
| Premium | Published % (transitional 9%) × settled price × **proration `min(1, acres/saleUnits)`** | Cash in at sale | `certificationPremiumPct` (F09-02) |
| Record labour | Certification records: no direct charge found; operations-log rework priced ≤5,000c in verification findings | Indirect | `missingRecordCostCents` |
| Ecosystem registry fee | `registry_fee_cents_per_acre × acres` at enrol | Cash out | `ecosystemRegistryFeeCents` |
| Ecosystem credits | rate/acre-yr (0.35/12/1/8) × acres × (1−uncertainty) × price_cents; 1yr issued per verification | Cash in at settle/auto-settle; NAV before settle (net of fee) | `verifyEcosystemCreditsForYear`, `ecosystemCreditPaymentCents`, `ecosystemNavCents` |
| Clawback | Permanence breach 2× paid; reversal % caller-clamped | Cash out at cancel (handler posts full amount) | `ecosystemPermanenceClawback` |
| FSA ARC/PLC | Calibrated references; haircut receivable read | Cash day 215 if gates pass | `postFsaArcPlc` |
| CRP rental | Calibrated band/acre under annual cap, October sweep | Cash in yearly | `crpRentalNight` |
| Grants | Cost-share % of eligible cost, capped (EQIP 50%, CSP 40% per handler description) | Receivable→cash | `apply_grant` |

## Economic conclusion
- **Reachable ≠ profitable:** transitional certification pays 9% *before proration*. With F09-02 proration, a realistic bulk sale (thousands of units vs tens of acres) receives ~0.01–0.1% — almost certainly below fee+record labour+fraud-risk expected value (35% audit draw applies only while records incomplete; complete records avoid it). Ecosystem season credits may carry the persona economically depending on catalog prices (not re-derived here — `credit_price_cents` lives in catalog data not read line-by-line; **Not verifiable**).
- Full `organic` 18% cannot pay in-horizon (F09-01 arithmetic). FSA income is gate-heavy (election+report+spot-check+documents) and crop-dependent; no persona margin is established.
- **Verdict:** economic viability **Not verifiable**; technical plumbing source-live. The single highest-leverage economic fix is F09-02 proration, after which a fixed-seed lane could actually test the question.

## Repeatability / durability
- Second cycle: ecosystem verify once/year per record (re-verify next year issues next year's credits on multi-year records; season records expire and auto-settle); certification records-complete rechecked per year (records required *every* year from start); FSA paid-keys are per year:crop; CRP paid marker per year. Invariants: `assertOperationsLogState`, `assertAdvancedSystemsState` (invariants-advanced-systems.ts:212) called from the invariant hub. Scoring: `scoreFarmRun` includes cash/receivables/inventory + ecosystem NAV bucket; clawback pending is projected in reads, realised only at cancel (NAV does not reserve it — noted in F09-04 fix scope as disclosure, low).
- Terminal state: no source-level impossibility found for a 365-day certification+ecosystem+CRP/FSA cycle (all terms shortened to 1yr where needed: transitional 0yr, ecosystem season 1yr, CRP annual). Runtime completion **not** claimed.
