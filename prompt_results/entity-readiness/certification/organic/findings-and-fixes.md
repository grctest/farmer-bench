# Organic certification - findings and fixes (fresh audit)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Prior ids are preserved where the independently re-derived finding matches.

---

## CF-01 - Two authorities for the transitional organic profile (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:29-41` (`ORGANIC_TRANSITIONAL_DEFINITION`, `crop_ids: ['*']`) and `:175-184` (`certificationsWithTransitional`); catalog row in `src/farmbench/catalog/data/certifications/certifications.json`.
- **Why it matters:** the engine-owned and catalog-owned definitions disagree on crop coverage. The catalog provides the row, so the constant is a dead fallback in production, but a future catalog edit could silently revive a `'*'` definition.
- **Exact fix:** delete the constant and require the catalog row, or derive it from the catalog.
- **Positive regression:** `certificationCoversCrop` is identical whichever authority is used.
- **Negative regression:** an unsupported crop is rejected either way.

---

## ORG-1 - Published expected-record count disagrees with the sale gate (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:280-295` (`certificationExpectedRecords`) vs the gate loop `:533-564`; readouts `src/farmbench/tools/registry/certification.ts:456-465` and `src/farmbench/engine/observe-views.ts:1195-1216`.
- **Why it matters:** the gate requires `annual_record_requirement` evidenced records for every year from `startedAt.yearIndex` through the current year (transition years included). At certification (year 3) it needs 4, while `certificationExpectedRecords` returns `max(1, certifiedYears+1)*annual = 1`. `get_certifications` reports `expectedRecords: 1` beside `recordsComplete: false`, and the sales view reports another number again (`annual_record_requirement`). For an uncertifiable application the sales view's enabling tool stays `log_certification_record` forever because completion requires certified status.
- **Exact fix:** one authority - have `certificationExpectedRecords` return the gate's count, use it in `salesView`, and state whether transition-year records are required (or start the gate at the certification year).
- **Positive regression:** at year 3 the published count equals the gate and `recordsComplete` flips exactly when it is met.
- **Negative regression:** zero-transition programs keep their counts and an uncertified application still reports 0 from `get_certifications`.

---

## ORG-2 - Premium proration treats sale units as acres, collapsing the 18% (Medium)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:269-274` (`premium_pct * min(1, acres / saleUnits)`); callers pass product quantity as `saleUnits` (`markets-tool-sell-spot.ts:398`, `markets.ts:850`, `logistics.ts:1855`, `market-channels.ts:1182`, `markets-specialty.ts:1774`, `registry-livestock-sales.ts:925`).
- **Why it matters:** units are mixed (acres vs bu/lb/kg/head). 100 enrolled acres over an 18,000 bu sale pays 0.1% instead of 18%; the premium is effectively never paid in full at realistic volumes.
- **Exact fix:** pass acre-equivalents from settlement, or cap the premium quantity inside the engine with a state-derived yield.
- **Positive regression:** a full-acre sale at realistic volume pays the published 18%.
- **Negative regression:** no-volume callers keep the full premium, and multiple active certifications still take the maximum.

---

## ORG-3 - Outlet eligibility is enforced only for `local_csa` (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:254-262` and `:1005-1013` (`certificationOutletMatches` only for `local_csa`); `certificationOutletMatches` itself `:523-530`.
- **Why it matters:** the prompt's contract expects the premium only at eligible outlets; organic pays at every buyer regardless of the channel's declared certification requirement, so the outlet gate is asymmetric across programs.
- **Exact fix:** apply the channel's `requires_certification` match for every definition that declares an outlet scope, or document that organic is channel-neutral.
- **Positive regression:** an organic sale at a channel requiring a different certification pays no organic premium.
- **Negative regression:** an unrestricted elevator sale still pays it.

---

## ORG-4 - `certificationUnreachableThisRun` is year-blind (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:187-192` (`transition_years * 365 > 365 - clock.day`).
- **Why it matters:** it compares a multi-year transition to the days left in the current year and ignores `yearIndex` and the configured run horizon. A 3-year organic transition is therefore flagged unreachable even in a 5-year run, and `CONFIRM_REQUIRED` is demanded every time.
- **Exact fix:** pass the run horizon (or remaining run days) and compare against it.
- **Positive regression:** in a 5-year run organic reports `reachableThisRun: true`.
- **Negative regression:** in a 1-year run it still reports unreachable.

---

## ORG-5 - Certified applications never expire or renew (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:791-827` (no `expiresAt` is ever written at enrolment); `certificationStatus` supports expiry (`:94-99`) but nothing sets it.
- **Why it matters:** the prompt's "missed deadline" failure mode does not exist: once certified, an application stays certified forever without renewal, so the annual record duty has no real deadline and the expiry branch is dead state.
- **Exact fix:** set `expiresAt` at enrolment (e.g. one year after certification) and renew on complete records, or document that certifications are perpetual.
- **Positive regression:** a certified application expires after its term and shows `expired` until renewed.
- **Negative regression:** an application within its term stays certified.

---

## ORG-6 - Header comment describes an older design (Low)

- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/certifications.ts:1-9`.
- **Why it matters:** the header says "Nothing here blocks a sale... the premium is paid" while the current sale path withholds the premium without records and runs a seeded audit; it also omits the suspension/fine path.
- **Exact fix:** update the header to describe the current allow-sale/withhold-premium/audit-price design.
- **Positive regression:** the doc matches `resolveCertificationSale`.
- **Negative regression:** no behaviour change.

---

## Summary

| Finding | Severity |
|---|---|
| CF-01 | Low |
| ORG-1 | Medium |
| ORG-2 | Medium |
| ORG-3 | Low |
| ORG-4 | Low |
| ORG-5 | Low |
| ORG-6 | Low |

Counts: 0 Critical, 0 High, 2 Medium, 5 Low. Runtime was not re-probed.
