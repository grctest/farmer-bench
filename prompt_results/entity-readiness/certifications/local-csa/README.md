# Local CSA certification — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/certification-05-local-csa.md`, re-derived from the current `src/` and `lat.md/` tree on 2026-12-28. **Source-only pass; no fixed-seed dispatcher probe was run** (no operator authorization).

## Overall verdict

**Fully functional (all audited findings implemented and verified by focused tests)**

Status as of 2026-12-31: every finding from the 2026-12-28 audit is implemented and covered by
targeted tests (see **Implementation status** in [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md)). The `local_csa` loop runs end to end from the catalog through
enrolment, dated records, sale resolution, seeded audit, suspension/fine, reinstatement, observation
and NAV settlement, and the previously open defects are closed:

- reinstatement keeps the persisted dated `records` (**LC-01**).
- the 12% premium cap is a unit-independent sale-value ledger (`CERTIFICATION_PREMIUM_ELIGIBLE_VALUE_CENTS_PER_ACRE`
  cents/acre/year), published at `sell_direct`, `get_certifications`, observation and the catalog, so
  sunflower is not silently prorated (**CER-02**).
- observation/status publish enrolled `acres`, the annual-record due day and a status-correct
  enabling tool (`reinstate_certification` / `apply_certification` / `log_certification_record`)
  (**LC-02**), and the annual audit waits for the published record grace window (**LC-03**).
- the outlet gate requires the catalog certification id, never a bare boolean (**CER-12**);
  `assign_task(records_filing)` needs dated corroborated evidence (**LC-05**); the withheld-premium
  notice maps to `log_certification_record` (**LC-04**); the docs/comments match the implemented
  records gate and cap (**LC-06**).

The 2026-12-28 source-only audit findings below are preserved verbatim as the historical record.

### Separate results

| Axis | Result | Basis |
|---|---|---|
| Technical support | **Full** — certification tools resolve and are reachable; the loop is live; every audit finding implemented and tested | source-verified + targeted tests |
| Economic result | **Not probed** — no fixed-seed 365-day dispatcher run was executed. Source arithmetic now shows the 12% premium exceeds the fee for the covered crops, including lb-priced sunflower (unit-independent value cap) | source-verified arithmetic only |

### Historical audit verdict (2026-12-28, preserved)

**Partially functional** (source-verified)

The `local_csa` loop is present and wired end to end from the catalog through enrolment, dated records, sale resolution, seeded audit, suspension/fine, observation and NAV settlement. It is not fully functional because:

- `reinstateCertification` **discards the persisted dated `records` array** when a suspension is lifted (**LC-01**, High).
- the 12% premium is bounded by a **unit-blind 200-units/acre/year ledger** whose proration is not published at the primary outlet (**CER-02**, High); on sunflower (lb unit, 2,200 lb/ac catalog ceiling) the effective premium is about 1.1%.
- observation omits enrolled `acres` and an annual-record due date and returns a self-loop or wrong enabling tool for suspended claims (**LC-02**, Medium); the seeded annual audit can evaluate on the first incomplete Night/sale (**LC-03**, Medium).
- the engine still accepts a bare boolean for the outlet gate (**CER-12**, Low), `assign_task(records_filing)` still increments `recordCount` with no dated evidence (**LC-05**, Low), and the `CERTIFICATION_PREMIUM_WITHHELD` notice maps to `apply_certification` (**LC-04**, Low).

## Fixed scenario for any future probe (recorded, not executed)

| Field | Value |
|---|---|
| Seed | `scenario-crops-only` |
| Ruleset | `realism_v1` |
| Opening scenario | `crops-only-year` (`crops_only` driver, 365 days; baseAcres corn 20 / soybean 16 / winter_wheat 4; cash 10,000,000c; standard difficulty) |
| Horizon | 365 days (1,460 ticks; year 0) |
| Evidence class | none of this was executed; recorded for repeatability |

## Evidence-class key

- **source-verified** — read from the current `src/` or `lat.md/` tree in this pass.
- **committed-artifact** — read from a checked-in test, fixture or generated reference.
- **runtime-probed** — produced by executing the dispatcher/simulation. None in this pass.
- **historical** — prior-audit claim, not re-derived.

## Report contents

- [verification.md](verification.md) — anchor resolution, files, `lat.md` checks, no-probe statement
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and regression scenarios
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md) — catalog row, terms, outlet restriction, reachability
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) — state gate, fee, duplicate and rejection paths
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md) — dated evidence, complete-records rule, missing-record consequence
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md) — outlet-gated 12% at `food_hub`, forgery resistance, cap
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md) — Night audit, sale audit, suspension, fine, live helpers
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md) — `get_certifications`, observation, deadlines, next tools
- [stage-07-failure-modes.md](stage-07-failure-modes.md) — rejections, recovery, duplicate enrolment and payment
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md) — economics, invariants, NAV, second season

## Scope

Single entity: `local_csa` and the status/premium it confers. Crops and buyer outlets were inspected only where the certification acts on them. `fsaEligibility`/`crpEnrollmentEffects` were checked for liveness only; program lifecycles belong to the program prompts. No `src/`, test, catalog, config or `lat.md/` file was modified.
