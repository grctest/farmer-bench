# Transitional organic certification (`organic_transitional`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-02-organic-transitional.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

Original verdict: **Partially functional** - the one-season organic entry point is implemented and reachable within 365 days, but its crop coverage has two disagreeing authorities.

-> Enhanced verdict: **Partially functional** - the entry point is implemented and reachable, but the sale premium is prorated by `acres / saleUnits`, a dimensional mismatch that makes the advertised 9% effectively unreachable at normal sale volumes (NEW-01). The crop-coverage disagreement is real but shadow-only (CF-01, Low): the catalog row is the live authority.

Catalog: 0 transition years, 9% premium, 1,500c/acre, 2 records, 35% audit, 15 crop ids (`src/farmbench/catalog/data/certifications/certifications.json:33-61`). Engine definition: `ORGANIC_TRANSITIONAL_DEFINITION` with `crop_ids: ['*']` (`src/farmbench/engine/certifications.ts:29-41`, `crop_ids` at :38).

**Enhancement pass:** confirmed/corrected/invalidated/new = 0/1/0/2. Source-only re-verification; runtime not re-probed.

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional (CF-01 is Low shadow drift) | catalog row is the live authority; engine row is appended only when the catalog lacks the id (`certificationsWithTransitional`, `src/farmbench/engine/certifications.ts:164-173`) |
| 2 | Enrolment | Fully functional | `createCertificationApplication` charges the fee and persists the application; `apply_certification` refuses duplicate/expired-replaced enrolment (`src/farmbench/tools/registry/certification.ts:120-135`) |
| 3 | Record duties | Fully functional | 2 records required; `certificationRecordsComplete` gates the premium; `recordCertificationPractice` logs evidence; evidence must be corroborated (`src/farmbench/engine/certifications.ts:462-504`) |
| 4 | Sale resolution | Partially functional (NEW-01) | `resolveCertificationSale` applies the premium only with complete records, but prorates it by `acres / saleUnits` (`src/farmbench/engine/certifications.ts:258-262`) |
| 5 | Live vs advisory | Fully functional | audit draw (`certificationAuditFires`), Night audit (`src/farmbench/engine/finance/lending-night.ts:147-155`), suspend/reinstate; NEW-02 notes the sale-phase draw divergence |
| 6 | Observation/alerts | Fully functional | status, days remaining, unreachable-this-run flag, records readiness (`src/farmbench/engine/observe-views.ts:1119`) |
| 7 | Failure modes | Fully functional | specific non-destructive paths (`CONFIRM_REQUIRED`, `FIELD_PRACTICE_INELIGIBLE`, `INSUFFICIENT_FUNDS`, `ALREADY_ENROLLED`) |
| 8 | Profit/invariants | Not established | 1,500c/acre + 2 records vs a premium that NEW-01 shows is a small fraction of 9% at normal volumes; needs a fixed-seed run |

## Findings

- CF-01 (Low) applies: `ORGANIC_TRANSITIONAL_DEFINITION.crop_ids = ['*']` vs the catalog's 15 crops. Re-verified: `src/farmbench/engine/certifications.ts:38` vs `src/farmbench/catalog/data/certifications/certifications.json:42-58` (source-verified). Corrected scope: `certificationsWithTransitional` returns the catalog list unchanged whenever `organic_transitional` is present (`src/farmbench/engine/certifications.ts:164-173`), and the live sale paths pass the catalog list (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:385-386`, `src/farmbench/tools/registry/logistics.ts:1810-1811`, `src/farmbench/tools/registry/markets.ts:787-789`). The engine row is a fallback/shadow, not a second live authority; severity stays Low. The prompt's "engine-only reachable organic entry point" wording is stale: the catalog owns the row.

### NEW-01 (High, source-verified) - Premium prorated by acres / sale units, a dimensional mismatch

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:258-262`) computes `premium_pct * min(1, application.acres / saleUnits)`; `resolveCertificationSale` passes it through (`:1041-1056`) and publishes `prorationBasis` (`:1007-1011`). Every outlet supplies sale quantity as `saleUnits`: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:394`, `src/farmbench/tools/registry/logistics.ts:1818`, `src/farmbench/tools/registry/market-channels.ts:1088`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:806`, `src/farmbench/tools/registry/markets.ts:793`, `src/farmbench/tools/registry/markets-specialty.ts:1763`.
- Why: `application.acres` is in acres while `saleUnits` is in bushels, pounds, gallons or head. With 160 enrolled acres and a 5,000-bu sale the 9% premium becomes `9% * 160/5000 = 0.288%`; only sales of at most 160 units pay the full rate, so splitting a lot into small sales restores 9% while one normal sale loses about 97% of it. The fee is not prorated (1,500c/acre x 160 = 240,000c), so at an assumed 450c/bu a 5,000-bu sale pays 6,480c of premium instead of 202,500c (arithmetic example; price assumed, not probed).
- Fix: make the proration basis dimensionally coherent in `certificationPremiumPct` (one owner): prorate by the enrolled share of cropped acres (unitless), or by expected production (`acres * yield`) versus `saleUnits`, or drop proration and cap the premium at the enrolled-acre share of the sale. Do not fix per outlet.
- Positive regression: 160 certified acres selling 5,000 bu pays the published 9% (or the documented acreage share), identical across spot, elevator, direct, specialty and livestock outlets.
- Negative regression: an uncertified sale pays 0; a suspended or record-incomplete claim pays 0; a 1-acre enrolment selling 5,000 bu does not receive the full 9%.
- Collision: shared root cause with every certification entity (organic, pollinator, welfare, grass-fed, local CSA). Fixing it per outlet or per report would multiply authorities; see `prompt_results/_synthesis/02-cross-report-conflicts.md` item 5 for the same price-authority pattern.

### NEW-02 (Low, source-verified) - Published audit schedule uses Night, the sale audit uses the sale phase

- Where: `certificationAuditFires` (`src/farmbench/engine/certifications.ts:556-575`) keys the draw on `clock.phase` through `rngPhaseCoordinate` (`src/farmbench/core/rng.ts:107-120`); `seededAuditSchedule` forces phase `night` (`src/farmbench/tools/registry/certification.ts:55-64`), the Night audit runs at night (`src/farmbench/engine/finance/lending-night.ts:147-155`), but `resolveCertificationSale` passes the current sale clock (`src/farmbench/engine/certifications.ts:1065-1074`).
- Why: the audit days published by `get_certifications` do not predict the audit draw at a sale; the same day can audit or not depending on the phase in which the agent sells.
- Fix: use one fixed phase coordinate for every certification audit draw (the schedule, the Night hook and the sale path), or publish the phase alongside the schedule.
- Positive regression: a sale on a published audit day draws the same outcome as the schedule and the Night audit.
- Negative regression: different application ids still draw independently.

Method: [verification.md](verification.md).
