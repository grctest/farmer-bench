# Organic certification (`organic`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/certification-01-organic.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional** - the certification machinery is real, but the 3-year transition means the 18% premium cannot be earned inside one 365-day run (the prompt says so and `certificationUnreachableThisRun` exists to disclose it).

Enhancement pass: verdict unchanged (`Partially functional` -> `Partially functional`). CF-01 is re-confirmed; three new findings concern the record-count authority, premium proration and day-ordinal conversion. No runtime re-probe. Counts: confirmed 1, corrected 0, invalidated 0, new 3.

Catalog: `organic` = 3 transition years, 18% premium, 3,000c/acre, 1 annual record, 25% audit, 15 crop ids (`src/farmbench/catalog/data/certifications/certifications.json`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Terms/definition | Fully functional | catalog row above; `CertificationDefinition` structural view (`src/farmbench/engine/certifications.ts`) |
| 2 | Enrolment | Fully functional | `createCertificationApplication` (line 778) validates eligibility, charges the per-acre fee, persists the application |
| 3 | Record duties | Partially functional | `certificationRecordsComplete` (522) must pass before a premium is paid (sales are not blocked); `recordCertificationPractice` (818) logs evidence; missing records produce a specific withheld-premium outcome, not a silent premium - but the published `expectedRecords` understates the gate by the transition years (NEW-01) |
| 4 | Sale resolution | Partially functional | `resolveCertificationSale` (965) applies the premium only for active, crop-covering applications with complete records and the caller cannot forge status, but the amount is scaled by acres/quantity (NEW-02) |
| 5 | Live vs advisory | Fully functional | `certificationAuditFires` (556), `auditCertificationsNight` (674), `suspendCertification` (856), `reinstateCertification` (900) all exported and wired in the Night audit |
| 6 | Observation/alerts | Fully functional | status/days-remaining/days-until-reinstatement reads (`certificationStatus`, `certificationDaysRemaining`, `certificationDaysUntilReinstatement`) feed status tools |
| 7 | Failure modes | Fully functional | ineligibility, missed records, ineligible outlet, duplicate application and suspended status each have a specific path |
| 8 | Profit/invariants | Not established | unreachable premium in 365 days; carryover-only |

## Findings

### CF-01 - Two authorities for the transitional organic profile (Low)

- Where: `ORGANIC_TRANSITIONAL_DEFINITION` (`src/farmbench/engine/certifications.ts:29`) has `crop_ids: ['*']` while the catalog row lists 15 specific crop ids. `certificationsWithTransitional` (line 164) merges the code definition.
- Impact: the same certification has an engine-owned and a catalog-owned definition that disagree on crop coverage.
- Fix: keep one authority (catalog row) or make the code definition derive from it.
- Positive regression: `certificationCoversCrop` returns the same answer for both paths.
- Negative regression: an unsupported crop is rejected either way.
- Re-verified: `ORGANIC_TRANSITIONAL_DEFINITION` still has `crop_ids: ['*']` (`certifications.ts:29-41`) and `certificationsWithTransitional` is still at `:164-173` (source-verified). Scope correction: it appends the code definition only when the catalog lacks `organic_transitional`. The catalog now provides that row (`src/farmbench/catalog/data/certifications/certifications.json:34-61`), so the divergent constant is a dead fallback in production, not a live merge.

## New findings (enhancement pass)

### NEW-01 - Published expected-record count understates the sale gate by the transition years (Medium)

- Evidence class: source-verified.
- Where: `certificationExpectedRecords` (`src/farmbench/engine/certifications.ts:269-284`) versus `certificationRecordsComplete` (`:522-553`, loop `:543-551`); surfaced by `get_certifications` (`src/farmbench/tools/registry/certification.ts:453-462`) and the inspection packet (`src/farmbench/engine/labour-management.ts:417-433`).
- Why: the gate requires `annual_record_requirement` evidenced records for every year from `startedAt.yearIndex` through the current year, including the 3 transition years. At certification (year 3, day 1) it needs 4 records, while `certificationExpectedRecords` computes `max(1, certifiedYears + 1) * annual` = 1. `get_certifications` therefore reports `expectedRecords: 1` next to `recordsComplete: false`, and the shortage is exactly `transition_years * annual`.
- Fix: one authority. Make `certificationExpectedRecords` return the gate's count (for a certified application, `(clock.yearIndex - startedAt.yearIndex + 1) * annual`), or change the gate to start at the certification year. Also state explicitly in `get_certifications` whether transition-year records are required.
- Positive regression: for a year-3 organic application the published count equals the gate's count and `recordsComplete` flips true exactly when the published count is met.
- Negative regression: zero-transition certifications (`organic_transitional`, `grass_fed`, `local_csa`) keep their current counts, and an uncertified application still reports 0.

### NEW-02 - Premium proration treats sale units as acres, collapsing the 18% at real volumes (Medium)

- Evidence class: source-verified.
- Where: `certificationPremiumPct` (`src/farmbench/engine/certifications.ts:258-263`); callers `markets-tool-sell-spot.ts:394`, `markets.ts:793`, `logistics.ts:1818`, `market-channels.ts:1088`, `registry-livestock-sales.ts:806`.
- Why: the rate is `premium_pct * min(1, application.acres / saleUnits)` while every caller passes product quantity as `saleUnits`. A 100-acre organic enrolment selling 18,000 bu gets 0.1% instead of 18%. `lat.md/compliance-trade.md:111` says premiums prorate against enrolled acres, and `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:313-329` treats `saleUnits` as acres - production call sites violate that contract.
- Fix: pass acre-equivalents from the settlement, or cap the premium quantity by enrolled acres with a state-derived yield inside the engine.
- Positive regression: a full-acre sale at realistic volume pays the published 18%; a small sale pays no more than 18%.
- Negative regression: no-volume callers keep the full premium and multiple active certifications still take the max.
- Collision note: same defect as NEW-01 in the grass-fed and local-csa reports; fix once in `certificationPremiumPct`.

### NEW-03 - Day-ordinal conversion is off by one, so the two status readers disagree for one day (Low)

- Evidence class: source-verified.
- Where: `createCertificationApplication` (`src/farmbench/engine/certifications.ts:793-809`) and `suspendCertification` (`:862-873`) convert an ordinal to `yearIndex = floor(o / 365)`, `day = (o % 365) + 1`; `certificationOrdinal` (`:63-65`) is `yearIndex * 365 + day`.
- Why: the inverse of `yearIndex * 365 + day` is `yearIndex = floor((o - 1) / 365)`, `day = ((o - 1) % 365) + 1`. The implemented form reconstructs `o + 1`. At the transition boundary `certificationStatus` (recomputed from `startedAt`) says `certified` one day before `certificationStatusFromState` (reads `certifiedAt`) does, and a suspension lasts one day longer than requested.
- Fix: use the correct inverse in both places (and in `certificationDaysUntilReinstatement`), or store the ordinal instead of the pair.
- Positive regression: at the exact transition day both status readers return `certified`; a 365-day suspension ends at the requested ordinal.
- Negative regression: day 365 still round-trips to the same ordinal (no year rollover error).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| CF-01 | Confirmed (Low) - `certifications.ts:29-41`, `:164-173`; scope corrected (catalog row now shadows the fallback) |
| NEW-01 | New (Medium) - `expectedRecords` vs `certificationRecordsComplete` disagree by transition years |
| NEW-02 | New (Medium) - acres/quantity unit mismatch in premium proration |
| NEW-03 | New (Low) - ordinal/day inverse off by one |

Counts: confirmed 1, corrected 0, invalidated 0, new 3. No runtime probe (seed 42 / current ruleset / "standard diversified farm" / 365 days not re-run).

Method: [verification.md](verification.md).
