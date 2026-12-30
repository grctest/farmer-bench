# 12. Profit and repeatability

**Stage verdict: NOT VERIFIED economically (source-derived arithmetic only) — technical support is present; no fixed-seed 365-day run was probed.**

## Source-derived reconciliation (not a runtime result)

Configuration: seed `certification-auditor-2026-12-28`, standard ruleset, standard opening, 365-day horizon. Prices below use the engine fallback corn quote (500¢/bu) only as an illustration; real quotes come from the seeded market path.

| Program | Fee/acre | Premium | Break-even units/acre at 500¢ | Max premium/acre at 200-unit cap | In-year reachable |
|---|---|---|---|---|---|
| organic | 3,000¢ | 18% | n/a (transition 3 years) | 200 × 500 × 0.18 = 18,000¢ | **No** — carryover only |
| organic_transitional | 1,500¢ | 9% | 1,500 / 45 = **33.3 bu/ac** | 9,000¢ | Yes (needs 2 records/yr) |
| welfare_certified | 1,500¢ | 8% | 1,500 / 40 = 37.5 units/ac (livestock) | 8,000¢ (contradicted, CA-05) | Yes (welfare evidence) |
| grass_fed | 1,200¢ | 10% | 24 bu/ac | 10,000¢ | Yes (grazing/forage) |
| local_csa | 800¢ | 12% | 13.3 bu/ac | 12,000¢ | Yes, but only `food_hub` outlet |
| pollinator_friendly | 1,000¢ | 6% | 33.3 bu/ac | 6,000¢ | Yes (low-drift ticket / habitat) |

- The fee is per **enrolled acre** (`createCertificationApplication`); the cap is `acres × 200` sale units/year (`CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`). Omitting `acres` enrols the whole field acreage (CA-07), which can dominate the fee.
- Complete records skip the audit entirely (`auditCertificationsNight` and the sale loop `continue` when `certificationRecordsComplete`), so the audit probability is not an expected cost for a compliant farm. An incomplete farm loses the premium and faces a 50,000¢ fine on a fired draw.
- `organic` cannot pay in a 365-day season: `certificationUnreachableThisRun` is true for every day (`1095 > 365 − day`), and `apply_certification` charges the 3,000¢/acre fee unless the caller declines. Its only in-season value is transition memory for a carryover season.
- **Repeatability:** the application's `startedAt`/`certifiedAt` persist, so an `organic` application followed into year 1–3 by a carryover season completes its transition (clock ordinal `startedAt + 1095`) and then resolves premiums. `certificationRecordsComplete` requires records for every year from `startedAt.yearIndex` through the current year, so the carryover season must have retained dated evidence for the prior years (`workOrders`/procedures are still in state).
- **No runtime claims:** neither generic reference profitability nor one seed is used here; the arithmetic is an impossibility/break-even proof only.

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | All programs advertised with terms |
| Reachable | PASS | source-verified | Short-transition programs reachable; `organic` only via carryover |
| Executed | PASS (source-read) | source-verified | Not runtime-probed |
| Effective | PASS | source-verified | Premium applied once per outlet |
| Observable | PARTIAL | source-verified | Break-even is derivable from published fee/premium; practice readiness not pre-shown (CA-07) |
| Settled/durable | PASS | source-verified | Fees/premiums settle; transition persists |
| Repeatable/economical | **NOT VERIFIED** | — | Requires an authorized fixed-seed 365-day probe |

## Findings touched

CA-03 (duplicate records evade the audit, lowering the effective cost of a false claim), CA-05 (livestock cap misreported), CA-07 (enrolment acreage default).
