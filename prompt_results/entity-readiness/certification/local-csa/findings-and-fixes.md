# Findings and fixes - local CSA

Source-only audit of the current tree. No source, test, catalog, config or `lat.md` file was modified. Every finding names the exact symbol and a proposed positive and negative regression scenario.

## LC-01 (Medium) - Premium proration mixes enrolled acres with sale units

- Where: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`:269-274`).
- Evidence: `rate = premium_pct * min(1, application.acres / saleUnits)`; `sell_direct` passes `saleUnits: quantity` (`src/farmbench/tools/registry/market-channels.ts:1182`); the other four production callers pass product quantities too. `lat.md/compliance-trade.md:113` says premiums prorate against enrolled acres.
- Impact: 100 enrolled acres selling 2,500 units pay 12% x 0.04 = 0.48%, not 12%.
- Fix: one authority - acre-equivalents from settlement, or an engine-side cap by enrolled acres using a state-derived yield.
- Positive regression: 100 acres / 18,000 units pays the full 12%; 1 acre pays ~0.12%.
- Negative regression: no-volume path still pays 12%; two certifications take the max, not the sum.

## LC-02 (Medium) - Field-history corroboration branch is structurally dead

- Where: `src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated` (`:503-506`).
- Evidence: `FieldHistoryEntry` has no `day` (`src/farmbench/engine/state/field-state.ts:438-442`); `day === evidence.day` is never true. Only the work-order branch (`:507-513`) and herd procedures (`:485-497`) can corroborate.
- Fix: persist the completion day on the history row or delete the branch and correct `certifications.ts:466-472`.
- Positive regression: a record dated to a harvest day is accepted.
- Negative regression: a future-dated or non-work day is rejected.

## LC-03 (Low) - Boolean outlet fallback over-matches

- Where: `src/farmbench/engine/certifications.ts#certificationOutletMatches` (`:523-530`), options at `:242-245`, `:987-989`.
- Evidence: `typeof outlet === 'boolean'` returns true for any definition. Production never passes it (`market-channels.ts:1183-1185` passes the string); only tests do (`tests/unit/engine/labour-verification-apiary.test.ts:861`, `tests/unit/entity-readiness/contractors-certification-auditor.test.ts:594`).
- Impact: latent; any future caller that passes `true` unlocks every certification at every outlet.
- Fix: remove the boolean option or require the catalog string.
- Positive regression: `outletRequiresCertification: true` no longer unlocks `local_csa`.
- Negative regression: `outletCertification: 'local_csa'` still matches.

## LC-04 (Low) - `salesView.expectedRecords` ignores the derived expectation

- Where: `src/farmbench/engine/observe-views.ts:1196-1197`.
- Fix: call `certificationExpectedRecords` (`certifications.ts:280-295`).
- Positive regression: year 2 shows 2 expected.
- Negative regression: year 1 shows 1.

## LC-05 (Low) - `expiresAt` has no writer

- Where: `src/farmbench/engine/certifications.ts:85-99`, `:128-133`; alert `src/farmbench/engine/observe-alerts.ts:683-694`.
- Fix: set a published expiry at enrolment or remove the field and the alert.
- Positive regression: past-term application reports `expired` and can re-enrol.
- Negative regression: an in-term application stays `certified` and cannot duplicate-enrol.

## LC-06 (Low) - NAV double-counts the certification fee

- Where: `src/farmbench/engine/scoring.ts:893-904`, `:1105`.
- Fix: value at zero or document the intangible treatment in `lat.md/scoring.md`.
- Positive regression: enrolment changes NAV only by the cash outflow.
- Negative regression: suspension still shows a negative standing penalty.

## Collisions

LC-01 and LC-02 are the same shared root causes as the grass-fed, pollinator and welfare audits - fix once in `certificationPremiumPct` and `certificationEvidenceCorroborated`.
