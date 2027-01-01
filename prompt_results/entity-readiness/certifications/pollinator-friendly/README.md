# Pollinator Friendly Certification — FarmBench Individual-Entity Audit

Audit of `prompts/plan-prompt/certification-06-pollinator-friendly.md`, re-derived from the current source tree on 2026-12-28.

## Implementation verdict (2026-12-31)

**Fully functional (implemented and verified).** All nine findings (PF-01..PF-09)
are implemented in current source and covered by targeted regression tests in
`tests/unit/entity-readiness/certifications-pollinator.test.ts`:

- **PF-01 (Critical, fixed):** `certificationEvidenceCorroborated` now dates field
  evidence against a completed work order's actual completion tick when no due
  date is set, so a tool-created crop work order corroborates a field record and
  `recordsComplete` can turn true.
- **PF-02 (High, fixed):** `reinstateCertification` preserves `records` (and
  recomputes `lastAuditPassed` from completeness); `assertCertifications` now
  rejects a `recordCount` that disagrees with the `records` array.
- **PF-03 (Medium, fixed):** the self-attested `operationsLog` habitat branch is
  removed; the practice gate now requires a verified `ecosystemMarkets` habitat
  record or a low-drift spray ticket.
- **PF-04/PF-05/PF-09 (Low, fixed):** observation `enablingTool` follows derived
  status (`reinstate_certification` for suspended, `log_certification_record`
  for certified-incomplete), the withheld-premium alert maps to
  `log_certification_record`, and the reinstatement deadline uses
  `suspendedUntilYearIndex`.
- **PF-06/PF-07 (Low, fixed):** the catalog description states the
  practice-gated flat 6% premium (no habitat-area tier), and
  `apply_certification` advertises the exact catalog ids.
- **PF-08 (Low, fixed):** both previously stale tests were updated and pass.

No finding remains open, partially implemented, or deferred. Technical support
is fully verified by targeted tests; the economic result (positive above the
~666.7k c break-even sale value) is source arithmetic, not a live run.

The audit evidence below is preserved as originally recorded on 2026-12-28.

## Overall verdict (audit, 2026-12-28)

**Partially functional.** The `pollinator_friendly` certification is catalogued, enrolable, sale-affecting, observable and audited. The intended field-record path (`log_certification_record` with field evidence) is not corroborable for any tool-created crop work order because tool-created work orders never carry `dueDay`/`dueYearIndex`. On a crops-only farm that blocks `certificationRecordsComplete`, so the 6% premium is never paid and the 15% annual audit can suspend the claim (PF-01).

- **Technical support: Partially functional.** Catalog, enrolment, sale gate, observation, Night audit and suspension/reinstatement are wired. Record corroboration is dead for crop work orders (PF-01, Critical); reinstatement drops stored records (PF-02, High); the habitat practice gate can be self-attested via a free-text operation log (PF-03, Medium).
- **Economic result: not viable as coded (source arithmetic only).** 40 eligible acres at 1,000 c/acre costs 40,000 c; a 6% premium needs more than 666,667 c of eligible sales to break even. With PF-01 the record duty cannot be satisfied through field work, so the premium is withheld and the fee is a loss.

## Evidence basis

- **Fixed probe parameters (recorded, not executed):** seed `pollinator-friendly-audit`; ruleset `realism_v1` (the only `RulesetId`); opening scenario `standard` (canonical `buildStartingState`); horizon 365 days (yearIndex 0, day 1–365); crop mix: one eligible crop (soybean/sunflower) plus corn as an ineligible control.
- **Runtime probe:** not performed (no operator authorization). All claims are `source-verified` from the current tree, unless marked `committed-artifact` (tests) or `historical` (prior reports).
- **Prompt-named helpers and all "post-remediation" claims** were re-checked against current source; see [verification.md](verification.md).
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Stage verdicts

| Stage | Verdict | Primary evidence |
|---|---|---|
| 01 Identity and catalog | Fully functional | Catalog row, `get_certifications`, `certificationUnreachableThisRun` = false for zero-transition |
| 02 Enrolment and eligibility | Fully functional (Medium caveat) | `apply_certification` state/practice/cash gates, fee posting, `ALREADY_ENROLLED` |
| 03 Record and practice duties | **Not functional (crop path)** | `certificationEvidenceCorroborated` requires `order.dueDay`; tool-created work orders have `dueDay: null` (PF-01) |
| 04 Sale or payment resolution | Partially functional | All outlets call `resolveCertificationSale`; premium never pays for crop records while PF-01 stands |
| 05 Live path versus advisory | Fully functional | Night audit + suspension live in `lending-night.ts`; predicates called by `log_certification_record` |
| 06 Observation and alerts | Partially functional | `sales.credentials` present; wrong `enablingTool` for suspended/applying; wrong alert tool mapping (PF-04/PF-05) |
| 07 Failure modes and recovery | Partially functional | Rejections are specific and non-destructive; reinstatement loses recorded evidence (PF-02) |
| 08 Profit, invariants and repeatability | Partially functional | Invariants pass; economics and repeatability blocked by PF-01/PF-02 |

## Findings summary

| Id | Severity | Finding |
|---|---|---|
| PF-01 | Critical | Field evidence can never corroborate a tool-created crop work order (`dueDay`/`dueYearIndex` never set) |
| PF-02 | High | `reinstateCertification` drops stored `records` (and suspension window) on reinstatement |
| PF-03 | Medium | Habitat practice gate accepts a self-attested `file_log_entry` action string |
| PF-04 | Low | `salesView.credentials` points to `log_certification_record` even for suspended/applying claims |
| PF-05 | Low | `CERTIFICATION_PREMIUM_WITHHELD` alert maps to `apply_certification` (agent loop) |
| PF-06 | Low | Catalog premium is a flat 6%, not habitat-scaled as the entity premise suggests |
| PF-07 | Low | `apply_certification` description advertises non-id program names |
| PF-08 | Low | Two committed tests assert behaviours the current source no longer has |
| PF-09 | Low | Reinstatement deadline ignores the stored suspension year |

Full detail, exact fixes and regression scenarios are in [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, symbol and resolved-item verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md)
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md)
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md)
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Evidence classification

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Read current source in this pass | All implementation claims |
| `committed-artifact` | Read committed tests/artifacts | Test-drift and prior-test observations |
| `historical` | Prior audit findings | Context only; not re-used as status |
| `runtime-probed` | Executed fixed-seed dispatcher | None in this pass |
