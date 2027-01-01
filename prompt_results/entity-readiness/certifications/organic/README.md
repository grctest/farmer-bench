# Organic certification — FarmBench individual-entity audit

Entity audited: `organic` (Organic, three-year transition, 18% premium, 3,000¢/acre,
1 record/year, 25% audit probability). Prompt: `prompts/plan-prompt/certification-01-organic.md`.
Audit date: 2026-12-28. Audit type: source-only (no runtime probe; no operator
authorization for a dispatcher probe was provided).

## Verdict

**Fully functional (technical support); economically negative in-year by design.**

- Technical support: **present and source-verified.** The catalog row, both
  enrollment tools, the record-evidence gate, the single sale-resolution authority,
  the Night audit/suspension path, the observation slice and the state invariant
  all exist and are wired to live callers. No core-loop harness fault, money-mint
  path or dead advertised tool was found.
- Findings: every open finding (**CER-02, CER-03, CER-07, CER-08, CER-09, CER-10,
  CER-11**) is now implemented and verified by targeted regression tests in
  `tests/unit/entity-readiness/certifications-organic.test.ts` (15 tests, all
  pass). **CER-01, CER-04, CER-05, CER-06** remain resolved. See
  [findings-and-fixes.md](findings-and-fixes.md) "Implementation status".
- Economic result: **not viable in a 365-day run by design.** `organic` has
  `transition_years: 3`, so `certificationStatus` stays `applying` for the whole
  one-year horizon and no sale can receive the 18% premium. On the canonical
  opening (40 acres, fee 3,000¢/acre) enrolment now charges the fee on
  covered-crop acres (120,000¢ for the canonical 40 all-covered acres) with no
  in-year payoff. `certificationUnreachableThisRun` discloses this honestly and
  `apply_certification` refuses without `confirm: true`.
- Stage classification: stages 1, 2, 6, 7 **functional**; stages 3, 4, 5
  **implemented but unreachable in-year for `organic`** (by design); stage 8
  **economically negative in-year, cross-year loop exercised by targeted tests**.

## Post-implementation audit note (2026-12-31)

The 2026-12-28 source-only report had no runtime probe. The implementation pass
added targeted regression tests covering each previously open finding and
re-ran the affected certification suites; results are recorded in
[verification.md](verification.md). No full-year fixed-seed probe was run
(environment-limited compute), so stage-level runtime claims remain based on
unit-level regression tests.

## Audit lens

Recorded for any future fixed-seed probe; no probe was run for this report:

| Knob | Value |
|---|---|
| Seed | `1` (prospective probe seed; no probe executed) |
| Ruleset | Current committed catalog/rules on 2026-12-28 (`SCORING_POLICY_HASH` as shipped) |
| Opening scenario | Canonical `standard` (`CANONICAL_OPENING_ID`): field `F-001`, 40 acres, `baseAcres { corn: 20, soybean: 16, winter_wheat: 4 }` |
| Horizon | 365 days (yearIndex 0, day 1–365); a continuation to yearIndex 3 is required to reach `certified` |
| Evidence classes used | `source-verified` only; `runtime-probed` = not run; `committed-artifact` / `historical` used only for prior context |

## Evidence classes

- **source-verified** — read directly in current `src/` and `lat.md/` on 2026-12-28.
- **committed-artifact** — recorded in a committed file (used only for context).
- **runtime-probed** — not used in this report.
- **historical** — prior reports/probes (used only to preserve finding IDs).

## Report contents

- [verification.md](verification.md) — anchor verification table, method, and limits.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios.
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md)
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md)
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md)
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Headline findings

| Id | Severity | Summary |
|---|---|---|
| CER-02 | Medium | Premium is bounded/prorated by enrolled acres × 200 units/year; `acres` is caller-selected up to total farm acres, not eligible-crop acres |
| CER-03 | Low | `certificationPremiumPct` doc comment still says the premium is paid on the claim, not the records |
| CER-07 | Medium | `certificationExpectedRecords` ignores transition years, disagreeing with `certificationRecordsComplete` for multi-year programs (`organic`: 1 expected vs 4 required) |
| CER-08 | Low | Observation `enablingTool` and `complianceRequirements` row disagree/mislead for an applying `organic` application |
| CER-09 | Low | Enrolled acres, fee paid and the 200-units/acre cap usage are not disclosed in any status/diagnostic view |
| CER-10 | Low | Duplicate `log_certification_record` calls on one corroborated work order fill `annual_record_requirement` |
| CER-11 | Low | Five sale paths resolve definitions from the raw catalog while enrollment uses `certificationsWithTransitional` |

Resolved items (CER-01, CER-04, CER-05, CER-06) were re-checked in current
source and are not re-reported as open.

