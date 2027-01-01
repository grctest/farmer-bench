# Transitional organic certification — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/certification-02-organic-transitional.md`, re-derived from the current tree on 2026-12-28. **Source-only pass; no fixed-seed dispatcher probe was run.**

## Overall verdict

**Fully functional** (source-verified and regression-tested, 2026-12-31)

All findings from this audit are resolved. The original audit reported twelve findings (OT-01 through OT-11b); some were already closed in the current source and the rest were fixed in the 2026-12-31 implementation pass, each verified with targeted tests.

- Every crop sale outlet (`sell_spot`, `settle_elevator`, `sell_direct`, `sell_forage`, `settle_specialty_contract`, `deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale`, plus livestock `sell_product`) now routes through the same `resolveCertificationSale` authority, so the 9% premium, records gate, seeded audit, suspension and fine apply everywhere.
- Sale receipts from every outlet publish `certificationPremiumPct`, `premiumWithheldReason`, `enrolledAcres`, `certificationSaleUnits`, `certificationProrationBasis`, `certificationAnnualValueCapCents` and `certificationEligibleSaleValueCents`.
- Reinstatement preserves filed dated `records`, the expected-record count follows the annual grace window, the premium cap is a unit-independent value ledger, `assign_task records_filing` requires corroborated evidence, reinstatement deadlines use `suspendedUntilYearIndex`, the fallback transitional definition matches the 15-crop catalog row, `apply_certification` advertises no dead arguments, and the packet audit posts the same fraud violation, fine and suspension notice as Night and sale.
- Economic result: **not runtime-probed** — no fixed-seed 365-day dispatcher run was executed in this pass; the arithmetic in the stage documents remains a source-derived projection.

### Separate results

| Axis | Result | Basis |
|---|---|---|
| Technical support | **Full** — all cited anchors resolve; all findings closed; every sale outlet runs the resolver; reinstatement keeps records | source-verified + targeted regression tests |
| Economic result | **Not probed** — no fixed-seed 365-day run was executed. Source arithmetic below is a projection, not a result. | source-verified arithmetic only |

### Implementation pass (2026-12-31)

- New regression suite: `tests/unit/entity-readiness/organic-transitional-implementation.test.ts` (OT-01, OT-02, OT-05, OT-08, OT-10, OT-11, OT-11b) — 9 pass.
- Existing certification suites re-run green: `certifications-organic`, `admin-fixes-certification`, `contractors-certification-auditor`, `sales-readiness-certification-premium`, `local-csa-certification`, `agent-readiness-v6-certified-organic-ecosystem-farmer`.
- Full per-finding status is appended to [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31).

## Fixed scenario for any future probe

| Field | Value |
|---|---|
| Seed | `scenario-crops-only` |
| Ruleset | `realism_v1` |
| Opening scenario | `crops-only-year` (`buildStartingState`: baseAcres corn 20 / soybean 16 / winter_wheat 4, cash 10,000,000¢) |
| Horizon | 365 days (1,460 ticks, 4 phases/day) |
| Evidence class | none of this was executed; recorded only for repeatability |

## Evidence-class key

- **source-verified** — read from the current `src/` / `lat.md/` tree in this pass.
- **committed-artifact** — read from a checked-in test/fixture/report.
- **runtime-probed** — produced by executing the dispatcher/simulation. None in this pass.
- **historical** — prior-audit claim, not re-derived.

## Report contents

- [verification.md](verification.md) — anchor resolution, files, lat.md checks, no-probe statement
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact symbol fixes and regression scenarios
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md) — catalog row, terms, reachability
- [stage-02-enrolment-eligibility.md](stage-02-enrolment-eligibility.md) — application, fee, state gates, duplicates
- [stage-03-record-practice-duties.md](stage-03-record-practice-duties.md) — dated records, corroboration, audit draw
- [stage-04-sale-resolution.md](stage-04-sale-resolution.md) — 9% premium at eligible outlets, proration, outlet parity
- [stage-05-live-vs-advisory.md](stage-05-live-vs-advisory.md) — night audit, suspension, fine, practice predicates
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md) — `get_certifications`, sales view, deadlines, alerts
- [stage-07-failure-modes.md](stage-07-failure-modes.md) — rejections, recovery, forged claims, duplicates
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md) — economics, invariants, NAV, second season

## Scope

Single entity: `organic_transitional`. FSA/ARC/PLC/CRP program helpers were checked only for liveness, per the prompt's scope guardrail. No `src/`, test, catalog, config or `lat.md/` file was modified.
