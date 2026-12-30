# Prompt: The flower enterprise budget (FarmBench individual-entity audit)

Source-first audit report for
`prompts/plan-prompt/finance-08-flower-enterprise-budget.md`, entity
`flower_enterprise_budget` (bunch revenue, full cost stack, demand cap,
single posting and NAV). Re-derived from the current tree on **2026-12-29**.
No runtime dispatcher probe was run in this pass.

## Verdict

**Partially functional** (source-verified). The flower enterprise is a real
bunch enterprise with a live cut/settlement/cooler loop, but its published net
margin is not complete and the demand cap is not enforced at every outlet.

- Technical support: **Partially functional** — the bunch identity, grade
  ladder, per-cut labour, cooler build/hold/operating cost, single cash posting,
  NAV asset accounting and observation are live; seed/plug, fertility, cutter
  hire, grading-line cost and cull write-down are missing from the enterprise
  margin (FBE-07, FBE-10, FBE-13), the annual demand cap is bypassed at
  `sell_direct` (FBE-08), and `settle_florist_demand` skips the lien/shared
  settlement guards (FBE-09).
- Economic result: **not verified** — no fixed-seed 365-day run was performed,
  so no seed profitability is claimed. The scripted bunch/ac gross is not proof
  of margin.

## Findings at a glance

| Id | Severity | Finding |
|---|---|---|
| FBE-07 | High | Cost stack omits seed/plug, fertility, cutter hire and grading |
| FBE-08 | High | Annual florist demand cap bypassed at `sell_direct` / finished goods |
| FBE-09 | High | `settleFloristDemand` skips lien and shared lot-settlement guards |
| FBE-10 | Medium | Partial settlement re-grades to cull with no write-down; cull share omits settled culls |
| FBE-11 | Medium | Budget not year-scoped; cooler build capex counted in operating cost |
| FBE-12 | Medium | Observation has no per-cut revenue/cost rows |
| FBE-13 | Medium | Grading-line costs/premium not attributed to the flower margin |
| FBE-14 | Low | Raw flower redirect points at `sell_spot`, which rejects bunches |
| FBE-15 | Low | Zero-price `settleFloristDemand` returns OK and writes the once-key |
| FBE-16 | Low | `SALE_REQUIRES_LIEN_RELEASE` is an `ERROR_CODES` member, not a named export |

Resolved and not re-opened: FBE-03 (margin publication through
`flowerEnterpriseObservation`/`buildObservation`), FBE-05 (cooler counted once in
`computeNav`), FBE-06 (annual demand cap live at the florist outlet).

## Stage verdicts

| Stage | Verdict |
|---|---|
| 1. Identity and discovery | Fully functional (source-verified) |
| 2. Bunch revenue by grade | Fully functional (source-verified) |
| 3. Seed/plug and fertility costs | Partially functional (FBE-07) |
| 4. Per-cut labour and cutter hire | Partially functional (FBE-07) |
| 5. Cooler, grading, packaging and cull | Partially functional (FBE-10, FBE-13) |
| 6. Demand capacity and unsold | Partially functional (FBE-08, FBE-10) |
| 7. Single posting of cash and receivables | Partially functional (FBE-09, FBE-16) |
| 8. NAV and asset treatment | Fully functional for NAV; budget double-signals capex (FBE-11) |
| 9. Observation and auditability | Partially functional (FBE-12, FBE-10) |
| 10. Failure modes and recovery | Partially functional (FBE-08, FBE-09, FBE-15) |
| 11. Profit, invariants and repeatability | Not verifiable (no runtime run; FBE-07/09/10/11/13 open) |

## Report contents

- [verification.md](verification.md) — anchor/symbol checks, derived arithmetic, tool exposure, tests, gaps
- [findings-and-fixes.md](findings-and-fixes.md) — all findings with exact fixes and regression scenarios
- [stage-1-identity-and-discovery.md](stage-1-identity-and-discovery.md)
- [stage-2-bunch-revenue-by-grade.md](stage-2-bunch-revenue-by-grade.md)
- [stage-3-seed-plug-fertility-costs.md](stage-3-seed-plug-fertility-costs.md)
- [stage-4-per-cut-labour-and-hire.md](stage-4-per-cut-labour-and-hire.md)
- [stage-5-cooler-grading-packaging-cull.md](stage-5-cooler-grading-packaging-cull.md)
- [stage-6-demand-capacity-and-unsold.md](stage-6-demand-capacity-and-unsold.md)
- [stage-7-single-posting.md](stage-7-single-posting.md)
- [stage-8-nav-and-assets.md](stage-8-nav-and-assets.md)
- [stage-9-observation.md](stage-9-observation.md)
- [stage-10-failure-modes.md](stage-10-failure-modes.md)
- [stage-11-profit-invariants.md](stage-11-profit-invariants.md)

## Method

- Read the required non-test `lat.md/` documentation, root `README.md` and
  `CHANGELOG.md`; sources were re-derived from `TOOL_REGISTRY`, availability,
  handlers, engine mutations, Night/scheduler callers, observation, ledger/NAV
  and invariants.
- Evidence classes: `source-verified` for all claims in this pass; no
  `runtime-probed` claims were made; committed tests are cited only as
  `committed-artifact`.
- Baseline recorded for any future probe: seed `'3'`, ruleset `standard`,
  opening scenario `standard`, horizon 365 days / 1,460 ticks.
- `src/`, tests, catalogs, config and `lat.md/` were not modified.
