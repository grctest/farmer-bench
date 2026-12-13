# Findings and fixes - 23 certification premium

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## High

### H1 - Certification premium is prorated by acres / sale-units (unit mismatch)
- Evidence: `src/farmbench/engine/certifications.ts#certificationPremiumPct` computes `definition.premium_pct * Math.min(1, application.acres / saleUnits)` (`certifications.ts:269-274`). Callers pass `saleUnits: quantity` in the lot's sale unit - bushels, pounds, kilograms, bunches (`src/farmbench/tools/registry/markets.ts:849`, `src/farmbench/tools/registry/markets-tool-sell-spot.ts:396`, `src/farmbench/tools/registry/market-channels.ts`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:925-935`).
- Impact: 40 enrolled acres against a 1,000-bu sale yields a 0.04 factor, so the published 9% transitional premium pays 0.36%. The largest premiums go to the smallest sales (or to calls that omit `saleUnits`), which inverts the intended acreage cap. The observation publishes the headline 9% (`observe-views.ts:1211`), so the agent cannot predict the paid rate.
- Fix: prorate against comparable units - convert sale quantity to acres from the crop's planted/harvested acres, or cap by `enrolledAcres x expected yield per acre`. Keep the rate monotone in enrolled acres, not inversely proportional to sale size. Add a test: 40 certified acres, 1,000-bu sale, full 9% when the crop is covered.

## Medium

### M1 - `sell_spot` discards the audit consequence on a later refusal
- Evidence: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:390` saves `preAuditState`; `:392-401` runs `resolveCertificationSale` and adopts its state (suspension, violation, fine); the refusal branch at `:664-684` returns `state: preAuditState`.
- Impact: a fraud finding can be silently erased if the same call then fails on a lot hold, missing lot or price refusal. The Night audit would have persisted the same finding.
- Fix: return the certification-audited state on refusal, or run the audit after the sale's own gates pass.

### M2 - Skipped Night audit is stamped as a failed audit
- Evidence: `src/farmbench/engine/certifications.ts:730-748` writes `lastAuditYearIndex` and `lastAuditPassed: false` before the seeded draw; `:749-752` returns on a miss without clearing the stamp.
- Impact: `get_certifications` audit history reports a failure that never happened, and an agent may pay a reinstatement fee for a non-event.
- Fix: stamp the audit result only when `drawFires`; on a miss record `lastAuditSkippedYearIndex` (or leave the fields untouched).

## Low

### L1 - Transitional definition has two divergent authorities
- Evidence: `certifications.ts:29-41` (`crop_ids: ['*']`) vs `src/farmbench/catalog/data/certifications/certifications.json:33-60` (15-crop list); `certificationsWithTransitional` (`certifications.ts:174-184`) prefers the catalog, making the constant dead in normal runs.
- Impact: removing the catalog entry would silently widen eligibility to every crop; docs describe the constant as the reachable profile.
- Fix: delete the constant or assert catalog equality at load.

### L2 - Observation `expectedRecords` is one year's requirement
- Evidence: `observe-views.ts:1196` uses `annual_record_requirement`, while `certificationRecordsComplete` (`certifications.ts:533-564`) requires it for every certified year; `certificationExpectedRecords` (`certifications.ts:280-295`) is the correct helper and is not used here.
- Impact: multi-year applications see an understated target.
- Fix: call `certificationExpectedRecords(application, definition, clock)`.

### L3 - Reinstatement rewrites audit history
- Evidence: `certifications.ts#reinstateCertification` sets `lastAuditPassed: true` (`certifications.ts:946`) after a fee, with no audit.
- Impact: `get_certifications` shows a passed audit that did not occur; the premium stays record-gated, so this is an evidence-integrity issue, not a cash leak.
- Fix: record `reinstatedAt`/`reinstatedByFeeCents` and leave `lastAuditPassed` as the audit result.

### L4 - Engine audit trusts record shape, not corroboration
- Evidence: `certificationRecordsComplete` filters with `certificationRecordHasEvidence` (`certifications.ts:545-547`), while `certificationEvidenceCorroborated` is enforced only at filing (`tools/registry/certification.ts:337-346`).
- Impact: a persisted record whose dated reference does not match real work passes the Night and sale audits.
- Fix: use `certificationEvidenceCorroborated(state, record)` in the audit path (it needs state; the sale path has it).
