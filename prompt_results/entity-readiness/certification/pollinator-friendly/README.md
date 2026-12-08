# Pollinator-friendly (`pollinator_friendly`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-06-pollinator-friendly.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

Original verdict: **Fully functional technically; economic result not established.**

-> Enhanced verdict: **Partially functional** - the certification is reachable, enrolable, record-gated and sale-affecting, but the premium is prorated by `acres / saleUnits`, a dimensional mismatch that reduces the advertised 6% to a fraction of a percent at normal sale volumes (NEW-01; shared canonical issue with `certification/organic-transitional#NEW-01`). Economic result is therefore not merely unestablished: the source arithmetic makes the published rate unreachable at normal volumes.

Catalog: 0 transition years, 6% premium, 1,000c/acre, 1 record, 15% audit, 7 crop ids (`src/farmbench/catalog/data/certifications/certifications.json:111-131`). Pollinator-specific evidence helpers exist in the engine: `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15` and `certificationLowDriftTicketRecorded` / `certificationHabitatWorkRecorded` (`src/farmbench/engine/certifications.ts:303-365`), so habitat and low-drift spray records are corroborated rather than self-declared **at enrolment** (`certificationPracticeReady`, `:419-445`).

**Enhancement pass:** confirmed/corrected/invalidated/new = 0/0/0/1. Source-only re-verification; runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row above |
| 2 | Enrolment | Fully functional | `createCertificationApplication`; pollinator practice gate requires habitat on a covered crop plus a low-drift ticket or habitat work (`src/farmbench/engine/certifications.ts:419-445`) |
| 3 | Record duties | Fully functional | `certificationRecordsComplete` gates the premium; habitat/low-drift evidence predicates gate enrolment (not the annual-records check - see verification) |
| 4 | Sale resolution | Partially functional (NEW-01) | premium only with complete records (shared `resolveCertificationSale`), but prorated by `acres / saleUnits` (`src/farmbench/engine/certifications.ts:258-262`) |
| 5 | Live vs advisory | Fully functional | audit draw, Night audit, suspend/reinstate |
| 6 | Observation/alerts | Fully functional | status, days remaining, records readiness |
| 7 | Failure modes | Fully functional | specific paths (`FIELD_PRACTICE_INELIGIBLE` names the missing habitat/low-drift evidence) |
| 8 | Profit/invariants | Not established | 1,000c/acre vs a 6% premium that NEW-01 shows is a fraction of a percent at normal volumes; needs a run |

## Findings

No material finding. The 15 m low-drift buffer is a published authority consumed by the ticket check rather than an arbitrary number.

Re-verified: the 15 m constant is consumed only at `src/farmbench/engine/certifications.ts:317`; it is certification-specific, not shared with the label engine's buffers (`src/farmbench/engine/application-constraints.ts:679-814`). The "no material finding" verdict is corrected by NEW-01 below (premium proration), which is a sale-economics defect rather than a pollinator-specific one.

### NEW-01 (High, source-verified) - Premium prorated by acres / sale units, a dimensional mismatch

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:258-262`) computes `premium_pct * min(1, application.acres / saleUnits)`; `resolveCertificationSale` passes it through (`:1041-1056`). Outlet callers pass sale quantity as `saleUnits`: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:394`, `src/farmbench/tools/registry/logistics.ts:1818`, `src/farmbench/tools/registry/market-channels.ts:1088`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:806`, `src/farmbench/tools/registry/markets.ts:793`, `src/farmbench/tools/registry/markets-specialty.ts:1763`.
- Why: acres are divided by bushels/pounds/head. With 160 enrolled acres and a 5,000-bu sunflower sale the 6% premium becomes `6% * 160/5000 = 0.192%`; only sales of at most 160 units pay the full 6%, so splitting lots restores the rate while normal sales lose over 96% of it. The fee is not prorated (1,000c/acre x 160 = 160,000c), so at an assumed 1,200c/bu a 5,000-bu sale pays 11,520c of premium instead of 360,000c (arithmetic example; price assumed, not probed).
- Fix: make the proration basis dimensionally coherent in `certificationPremiumPct` (one owner): the enrolled share of cropped acres (unitless), or expected production (`acres * yield`) versus `saleUnits`, or drop proration and cap at the enrolled-acre share. Do not fix per outlet.
- Positive regression: 160 certified acres selling 5,000 bu pays the published 6% (or documented acreage share) identically at every outlet.
- Negative regression: uncertified, suspended or record-incomplete claims pay 0; a 1-acre enrolment selling 5,000 bu does not receive the full 6%.
- Collision: shared with every certification entity; see `prompt_results/_synthesis/02-cross-report-conflicts.md` item 5.

Method: [verification.md](verification.md).
