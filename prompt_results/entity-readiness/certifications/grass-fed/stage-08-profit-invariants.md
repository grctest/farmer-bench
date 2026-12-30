# Stage 8 — Profit, invariants and repeatability

## Verdict

**Partially functional** (source-verified; runtime not re-probed). The certification persists, invariants validate it each tick, and a second season works mechanically, but the claim never expires or renews (CER-17), the expected-record count drifts at a year boundary (CER-14), and the volume ledger makes a milk-only claim structurally unprofitable (CER-02).

## Scope

Reconcile a fixed-seed year for `grass_fed` through fees, compliance work and premium received; repeat a second season to prove status and records persist; report technical support and economics separately.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| Fee is `1200 × acres` and posts once (debit `marketing`, credit `cash`) | `apply_certification`; `#createCertificationApplication` | source-verified |
| Premium is `10%` of the settled price on covered products | `#resolveCertificationSale`; sale handlers | source-verified |
| Premium is bounded by a cumulative `200 units/acre/year` ledger keyed by application + year | `#CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`; `#certificationPremiumUnitsKey`; `#certificationPremiumUnitsUsed` | source-verified |
| Certification fee is capitalised in holding NAV (+fee when certified, −fee when suspended) and written to 0 in forced liquidation | `src/farmbench/engine/scoring.ts#computeDetailedNav`; `FORCED_LIQUIDATION_HAIRCUTS.certification = 0` | source-verified |
| State invariants validate the certification seam each tick | `#assertCertifications`; `src/farmbench/engine/tick.ts` calls `#assertStateInvariants` | source-verified |
| `certified` status survives the year boundary (no `expiresAt` written) | `#certificationStatus`; `#createCertificationApplication` | source-verified |
| A second-season premium uses a new year key in the unit ledger | `#certificationPremiumUnitsKey(appId, yearIndex)` | source-verified |
| Records are year-scoped, so a second season requires a year-1 record | `#certificationRecordsComplete` | source-verified |
| No expiry/renewal path: `expiresAt` is never written; re-application is `ALREADY_ENROLLED` | `#createCertificationApplication`; `apply_certification` | source-verified |
| Opening field is 40 acres; max enrolment fee 48,000 c | `src/farmbench/engine/scenario.ts` (`baseField.acres: 40`) | source-verified |
| Product prices: milk 19 c/lb, wool 113 c/lb, lamb 180 c/lb, cull-cow 140,000 c/head | `catalog/data/products/livestock.json` | source-verified |
| Fraud fine 50,000 c per caught application | `INSPECTION_FINE_CENTS.certification_fraud` (`compliance.ts`) | source-verified |

## Invariant and persistence trace

| Check | Detail | Class |
|---|---|---|
| Per-tick invariant | `#assertCertifications` checks id uniqueness, status enum, finite acres, safe-integer fee/recordCount, startedAt day 1..365, record day 1..365/yearIndex≥0/kind/non-empty field-or-herd ref, and ≤2000 records | source-verified |
| Night persistence | `#auditCertificationsNight` runs inside `#settlementSweepsNight` and writes `programsState.applications` outcome markers (`certification_audited:<id>:<year>:fired|skipped`) | source-verified |
| Sale persistence | `#resolveCertificationSale` writes the same outcome markers plus `funds['cert_premium_units:<appId>:<year>']` | source-verified |
| Phase boundary | everything is keyed on `clock.yearIndex`/`day` via `#certificationOrdinal` (yearIndex×365 + day); day 365 → day 1 increments the year index | source-verified |
| Snapshot/chain | `extendedSystems.certifications` is part of `FarmState`, validated by `#assertStateInvariants` at tick, facade and persistence boundaries | source-verified |
| Scoring | `#computeDetailedNav` → `certificationNavCents` bucket; both holding and forced bases reconcile | source-verified |

## Second-season behaviour (source-derived)

Starting from year 0 with a 40-acre enrolment, one year-0 record, and a certified claim:

- The application persists unchanged into year 1 (`startedAt` year 0, `certifiedAt` year 0); `#certificationStatus` still returns `certified`.
- `#certificationRecordsComplete` now requires a year-1 record as well as the year-0 record; `#certificationExpectedRecords` still reports `1` (CER-14), so the readout understates the real requirement.
- The premium unit ledger uses a fresh `cert_premium_units:<appId>:1` key, so year 2 gets a fresh 200 units/acre allowance.
- The seeded audit draws a fresh per-year outcome; a skipped year remains `lastAuditPassed: false`.
- Re-application is refused (`ALREADY_ENROLLED`); there is no expiry, renewal or re-certification event (CER-17).

## Economic reconciliation (source-derivable arithmetic; fixed seed `grass-fed-audit-2026` not run)

Assumptions for the bound: 40 acres enrolled (fee 48,000 c), a clean certified application with complete records, and the full 200-unit/acre/year cap (8,000 units).

| Product | Base price | 10% per unit | Units paid | Max premium | Net vs fee |
|---|---|---|---|---|---|
| Milk (processor) | 19 c/lb | 1.9 c/lb | 8,000 lb (cap) | 15,200 c | **−32,800 c** |
| Wool | 113 c/lb | 11.3 c/lb | 8,000 lb (cap) | 90,400 c | +42,400 c |
| Lamb | 180 c/lb | 18 c/lb | 8,000 lb (`sell_product`) | 144,000 c | +96,000 c |
| Cull-cow | 140,000 c/head | 14,000 c/head | cap 8,000 head (non-binding) | 14,000 c/head | +8,000 c at 4 head |

Additional costs not in the table: record-producing work (a routine herd procedure or completed field work order), the 20%/year seeded-audit exposure (a caught gap costs 50,000 c plus loss of the premium and status), and the reinstatement fee (`1200 × acres`) if suspended. There is no annual certification payment.

- **Technical support:** implemented, reachable from the opening scenario (buy a `range` dairy/sheep herd or plant `alfalfa`/`cover_mix`, enrol, file one corroborated record, sell at a processor outlet), and observable.
- **Economic viability:** not established by a run. Per-unit arithmetic says the claim pays for wool/lamb/cull-cow but is capped into a loss for milk-only farms. Generic reference profitability does not establish grass-fed entity profitability; one fixed seed would not either.

## Defects in this stage

- **CER-17 (Medium):** certified applications never get an `expiresAt`; there is no renewal/re-certification cycle, and `certification_expiry` deadlines are unreachable. `apply_certification` returns `ALREADY_ENROLLED` forever.
- **CER-14 (Medium, carried):** the expected-record readout lags the completeness rule across the year boundary.
- **CER-02 (Medium, carried):** the 200-unit/acre cap leaves milk structurally unprofitable and contradicts the published basis string.
