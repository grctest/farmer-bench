# Stage 08 — Profit, invariants and repeatability

**Verdict: Partially functional; economics not runtime-probed (source-verified arithmetic only).** The fee/premium ledger, invariants and the second-season state model reconcile from source; the unit-blind cap defeats the 12% on lb-priced sunflower, and no fixed-seed 365-day run was executed.

## Scope

Reconcile a fixed-seed year for `local_csa` through fees, compliance work and the premium received; repeat a second season; keep technical support and economics separate.

## Fixed scenario (recorded, not executed)

Seed `scenario-crops-only`, ruleset `realism_v1`, opening `crops-only-year` (40 acres: corn 20 / soybean 16 / winter_wheat 4; cash 10,000,000c; standard difficulty), horizon 365 days (1,460 ticks; year 0).

## Economics (source arithmetic only — no seed run)

| Item | Value | Basis |
|---|---|---|
| Fee | 800c × 40 ac = 32,000c ($320) | `certifications.json`; `createCertificationApplication` |
| Annual record duty | 1 corroborated record per crop year (free filing; needs one completed field work order) | `annual_record_requirement: 1`; `certificationRecordsComplete` |
| Outlet | `food_hub` only (`requires_certification: "local_csa"`), 8% headline channel premium scaled by standing, 2,500 units/day capacity, 0.25 min/unit labour, 1,800c/h | `markets.json:151–177`; `direct-channels.ts` |
| 12% premium (corn example) | 40 ac × 180 bu/ac = 7,200 bu; base 460c/bu; standing 70 ⇒ channel price ≈ 486c/bu; certification +12% ⇒ ≈ 544c/bu; incremental ≈ 58c/bu ≈ 417,600c before the cap | `corn.json` base 460c; `directSalePriceCents`; `resolveCertificationSale` |
| Annual cap | 40 × 200 = 8,000 units/yr. 7,200 bu corn fits; at the 220 bu/ac ceiling (8,800 bu) it binds and prorates 12% to ≈10.9%. For sunflower (`lb`, 2,200 lb/ac ceiling = 88,000 lb) the 8,000-unit cap yields ≈1.1% effective (**CER-02**) | `CERTIFICATION_PREMIUM_ELIGIBLE_UNITS_PER_ACRE`; `sunflower.json`; `markets.json unit_by_crop` |
| Audit risk | 10%/year; a catch = 50,000c fine + suspension for the season | `audit_probability_pct: 10`; `INSPECTION_FINE_CENTS.certification_fraud` |
| Net (corn, records filed) | ≈ +417,600c premium − 32,000c fee; the channel premium (≈187,000c) is additionally unlocked only by the certification because `food_hub` requires it | source arithmetic |

**Conclusion:** source arithmetic supports a positive local-CSA premium for bushel crops where the cap does not bind (corn, soybean), exactly offset by a modest fee. For sunflower the cap makes the economic promise false. No seed is claimed to establish entity profitability.

## Invariants and settlement

| Concern | Result | Symbol — evidence |
|---|---|---|
| Fee posts once | Pass — `marketing` debit / `cash` credit, cash re-derived from the ledger | `tools/registry/certification.ts` lines 205–223 — source-verified |
| Premium posts once | Pass — premium is folded into the engine sale price and posted by `sellSpotLot`/`sellDirect`; no second credit | `market-channels.ts` lines 1335–1405 — source-verified |
| NAV | Pass (neutral) — certification status is not an asset; fee reduces cash/NAV by the fee; premium increases revenue/cash | `scoring.ts#computeNav`; no certification branch — source-verified |
| State invariants | Pass — `assertCertifications` validates unique ids, status, dates, fee, records; `assertStateInvariants` runs each tick (tick.ts:122), dispatcher (1660) and snapshot (378) | `state/invariants-extra.ts:971` — source-verified |
| Cap ledger survives ticks | Pass — `programsState.funds['cert_premium_units:<app>:<year>']` is persisted state | `certifications.ts:337–353` — source-verified |
| Audit markers survive ticks | Pass — `certification_audited:<id>:<year>:fired|skipped` in `programsState.applications` | `certifications.ts:670–726` — source-verified |
| Second season | Pass with a caveat — `local_csa` has no `expiresAt`, so the application stays `certified`; year 1 requires one more evidence record and the cap ledger resets by year key. However, if the claim was suspended and reinstated, the records array is lost (**LC-01**) | `certificationStatus`; `certificationRecordsComplete`; `reinstateCertification` — source-verified |
| Repeatability / idempotency | Partial — the audit decision, cap ledger and violation are once-keyed; the reinstatement record loss breaks the second-season state | source-verified |
| Harness faults | Not probed | — |

## Separate results

- **Technical support:** partial — the whole loop exists and is live, but the recovery path loses evidence and observation lacks due dates/acres.
- **Economic result:** not runtime-probed; source arithmetic shows positive expected value for corn/soy with records filed, negative/defeated for lb-priced sunflower under the cap. Neither is a seeded result.

## Issues

- **CER-02 (High)** unit-blind cap defeats the 12% on sunflower and is undisclosed at `sell_direct`.
- **LC-01 (High)** reinstatement discards evidence, breaking the repeat-season record chain.
- **LC-03 (Medium)** audit timing can pre-empt the annual record.
- No fixed-seed run was executed, so no claim of terminal state or harness stability is made.
