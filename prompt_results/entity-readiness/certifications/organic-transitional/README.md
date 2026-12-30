# Transitional organic certification — FarmBench individual-entity audit

Audit of `prompts/plan-prompt/certification-02-organic-transitional.md`, re-derived from the current tree on 2026-12-28. **Source-only pass; no fixed-seed dispatcher probe was run.**

## Overall verdict

**Partially functional** (source-verified)

- The advertised core loop exists and is wired end to end from source: catalog row → `apply_certification` → dated records → `certificationRecordsComplete` → `resolveCertificationSale` 9% premium on the main grain/livestock/direct/forage/specialty outlets → seeded nightly audit, suspension, fraud violation and fine → observation, deadlines, NAV.
- It is not fully functional because three crop sale outlets (`deliver_to_coop`, `trade_with_neighbour`, `settle_negotiated_sale`) bypass `resolveCertificationSale` entirely, and the only in-season recovery path (`reinstate_certification` → `reinstateCertification`) silently drops the persisted dated `records` array.

### Separate results

| Axis | Result | Basis |
|---|---|---|
| Technical support | **Partial** — 22/22 cited source anchors resolve; 3 crop outlets never call the sale resolver; reinstatement discards records | source-verified |
| Economic result | **Not probed** — no fixed-seed 365-day run was executed. Source arithmetic below is a projection, not a result. | source-verified arithmetic only |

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
