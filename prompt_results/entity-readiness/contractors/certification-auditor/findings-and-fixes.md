# Certification auditor - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## CERT-01 (High) - Duplicate certification records satisfy completeness and evade the audit

Evidence:
- `src/farmbench/engine/certifications.ts#recordCertificationPractice:830-865` appends every evidence record; nothing rejects a record identical to an existing one.
- `certificationRecordsComplete:533-564` counts `records.filter(record => record.yearIndex === year).length >= annual`, so the same completed work logged twice counts as two records.
- `auditCertificationsNight:687-788` and `resolveCertificationSale:1073-1099` audit only applications whose records are **incomplete**; a duplicate-filled application is complete and never drawn.

Impact: an agent can satisfy `annual_record_requirement` by repeating one corroborated field/herd operation, collect the certified premium, and never face the seeded audit. The false-claim suspension path is defeated by construction. This is the main compliance gap in the relationship.

Fix: deduplicate records by identity (`fieldId|herdId`, `day`, `yearIndex`, `kind`) both in `recordCertificationPractice` and when counting in `certificationRecordsComplete`; alternatively require distinct days per year. Keep the audit trigger on the deduplicated completeness result.

Regression scenarios:
- Positive: log the same completed operation twice -> `recordsComplete` stays false until a distinct record exists, and the audit can fire.
- Negative: two genuinely distinct operations on different days -> completeness passes.

## CERT-02 (Medium) - Audit-schedule readout lists per-day draws, overstating the once-per-year Night audit

Evidence:
- `src/farmbench/tools/registry/certification.ts#seededAuditSchedule:41-73` loops days 1..365 and lists every day where `certificationAuditFires` returns true (p per day; e.g. ~91 days at 25%).
- `auditCertificationsNight` runs at most once per application-year because `certificationNightAuditKey` is persisted (`certifications.ts:590-596`, `:715-722`).
- `resolveCertificationSale` re-draws on every sale day without that marker (`:1078-1087`).

Impact: `get_certifications` tells the agent that audits are imminent on dozens of days when the Night path audits once per year, and the sale path may audit repeatedly. The effective probability is not the published annual-looking `auditProbabilityPct`. That is materially misleading for planning.

Fix: publish the probability basis explicitly (`per_application_year` for the Night audit, `per_sale_day` for the sale audit) and compute `nextDay` from the actual audit path (first Night with incomplete records), not from a per-day draw. If the sale re-draw is unintended, consult the same yearly marker there.

Regression scenarios:
- Positive: at 25%, the status shows one annual audit opportunity, not ~91 day entries.
- Negative: an application with incomplete records on day 10 reports day 10 as the next Night audit.

## CERT-03 (Medium) - `local_csa` outlet flag is forwarded by only one sale path

Evidence:
- `certifications.ts#certificationPremiumPct:254-262` skips `local_csa` unless the outlet matches.
- Only `src/farmbench/tools/registry/market-channels.ts:1185` passes `outletCertification`; the other `resolveCertificationSale` call sites (`markets.ts:842`, `markets-tool-sell-spot.ts:392`, `markets-specialty.ts:1774`, `logistics.ts:1849`, `livestock/registry-livestock-sales.ts:925`) pass no outlet flag.

Impact: a farmer holding local_csa can only receive its 12% premium on one channel; on every other outlet the premium is silently zero even when the channel is a direct/CSA channel that should qualify. The agent pays the fee and gets no premium.

Fix: forward the channel's `requires_certification` value from every sale outlet that resolves a catalog channel (one shared helper), or document that local_csa is only valid at that channel and say so in the tool result.

Regression scenarios:
- Positive: sell local_csa produce at a channel declaring `requires_certification: local_csa` -> 12% premium.
- Negative: sell the same produce at a channel declaring a different program -> 0%.

## CERT-04 (Low) - Expected and required record counts disagree

Evidence: `certificationExpectedRecords:280-295` counts certified years (`(elapsed/365) - transition_years`) while `certificationRecordsComplete:554-562` requires `annual` records for **every** year from `startedAt.yearIndex` through the current year, including transition years.

Impact: the status can show `expectedRecords` lower than what completeness actually demands, so an agent following the readout stays incomplete.

Fix: derive both from one helper that returns the required per-year list.

Regression scenarios:
- Positive: for a 3-year organic enrolled in year 0, `expectedRecords` equals the sum the completeness check requires.
- Negative: a zero-transition program keeps the current values.

## CERT-05 (Low) - No `hire_inspector` tool; audits are seeded only

Evidence: grep of `src/` and `lat.md/` finds no `hire_inspector`; `apply_certification` states audits are seeded and cannot be booked (`registry/certification.ts:86`); `certificationAuditFires` is seed-driven (`certifications.ts:569-588`).

Impact: none mechanically - this is the design. It is recorded as a discovery gap because the auditor is a process, not a bookable provider with capacity or standing.

Fix: none required. If an inspector identity is wanted, it should be a documented descriptor like `INSURANCE_ADJUSTER_SERVICE`, not a fake booking tool.

Regression scenarios:
- Positive: no tool can schedule an audit.
- Negative: the seeded draw remains deterministic for a fixed seed.

## CERT-06 (Low) - Prompt terms differ from the catalog

Evidence: the prompt states welfare_certified 1 year, grass_fed 1, pollinator_friendly 2; `catalog/data/certifications/certifications.json` has 0 for all three (organic 3, organic_transitional 0, local_csa 0). The catalog is the authority `get_certifications` publishes.

Impact: documentation/prompt drift only; the engine reads the catalog.

Fix: update the prompt/design copy, not the catalog (the audit must not modify catalogs).

Regression scenarios:
- Positive: `get_certifications` reports the catalog's `transitionYears` verbatim.
- Negative: a program's premium is not paid before its catalog transition completes.

## CERT-07 (Low) - Certification NAV adds/subtracts the already-expensed fee

Evidence: `src/farmbench/engine/scoring.ts:893-901` adds `application.feeCents` to NAV for a certified application and subtracts it for a suspended one; the enrollment fee was already posted as a `marketing` expense (`registry/certification.ts:196-212`).

Impact: the fee is counted as a positive asset proxy when certified and a second negative when suspended. The intent (value of certification / penalty) is not documented as a valuation authority, so a reader can mistake it for double counting.

Fix: document the proxy explicitly as a valuation adjustment, or use a defined valuation (e.g. expected premium) instead of the fee.

Regression scenarios:
- Positive: a suspended application's NAV is lower than an otherwise identical certified one by exactly the published penalty.
- Negative: an expired application contributes zero.

## CERT-08 (Low) - Reinstatement marks the audit passed while records may still be incomplete

Evidence: `certifications.ts#reinstateCertification:913-954` sets `lastAuditPassed: true` regardless of record completeness; the tool description says records still have to be filed.

Impact: `get_certifications` shows a passed audit to an agent whose records are still incomplete, which contradicts the next audit's likely outcome.

Fix: keep `lastAuditPassed` unchanged (or set `false`) on reinstatement and report the reinstatement separately.

Regression scenarios:
- Positive: reinstate with incomplete records -> `lastAuditPassed` is not reported true.
- Negative: reinstate after filing records -> next audit can pass.
