# Prompt: The flower enterprise budget (FarmBench individual-entity audit)

Source-first audit report for
`prompts/plan-prompt/finance-08-flower-enterprise-budget.md`, entity
`flower_enterprise_budget` (bunch revenue, full cost stack, demand cap,
single posting and NAV). Re-derived from the current tree on **2026-12-29**.
Implementation completed and verified on **2027-01-01**.

## Verdict

**Fully functional** for the audited technical seams (source-verified and
covered by targeted regression tests). Every finding originally flagged
(FBE-07…FBE-16) has been implemented at the root cause and is enforced; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01).

- Technical support: **Fully functional** — the bunch enterprise now publishes a
  complete, year-scoped cost stack (seed, fertility, machinery, cutter
  purchase/lease, per-cut labour, cooler operating cost, grading, packaging,
  cull), per-cut revenue/cost rows and the realised grading premium; the crop-day
  demand cap is enforced at `sell_direct` as well as `settle_florist_demand`;
  `settle_florist_demand` runs the lien, graded-lot and food-safety guards; the
  raw-flower redirect points at the live bunch outlets; and an unpriced market
  refuses without locking the once-key.
- Economic result: **not established** — no fixed-seed 365-day runtime run was
  performed in this pass, so no seed profitability is claimed. The scripted
  bunch/ac gross is not proof of margin.

## Findings at a glance

| Id | Severity | Finding | Post-fix status |
|---|---|---|---|
| FBE-07 | High | Cost stack omitted seed/plug, fertility, cutter hire and grading | Implemented and verified |
| FBE-08 | High | Demand cap bypassed at `sell_direct` / finished goods | Implemented and verified |
| FBE-09 | High | `settleFloristDemand` skipped lien and shared lot-settlement guards | Implemented and verified |
| FBE-10 | Medium | Cull share omitted settled culls; partial settlement valuation | Implemented and verified |
| FBE-11 | Medium | Budget not year-scoped; cooler build capex counted in operating cost | Implemented and verified |
| FBE-12 | Medium | Observation had no per-cut revenue/cost rows | Implemented and verified |
| FBE-13 | Medium | Grading-line costs/premium not attributed to the flower margin | Implemented and verified |
| FBE-14 | Low | Raw flower redirect pointed at `sell_spot`, which rejects bunches | Implemented and verified |
| FBE-15 | Low | Zero-price `settleFloristDemand` returned OK and wrote the once-key | Implemented and verified |
| FBE-16 | Low | `SALE_REQUIRES_LIEN_RELEASE` was not a named export | Implemented and verified |

Resolved and not re-opened: FBE-03 (margin publication through
`flowerEnterpriseObservation`/`buildObservation`), FBE-05 (cooler counted once in
`computeNav`), FBE-06 (demand cap live at the florist outlet).

## Stage verdicts

| Stage | Verdict |
|---|---|
| 1. Identity and discovery | Fully functional (source-verified) |
| 2. Bunch revenue by grade | Fully functional (source-verified) |
| 3. Seed/plug and fertility costs | Fully functional (FBE-07 fixed) |
| 4. Per-cut labour and cutter hire | Fully functional (FBE-07 fixed) |
| 5. Cooler, grading, packaging and cull | Fully functional (FBE-10, FBE-13 fixed) |
| 6. Demand capacity and unsold | Fully functional (FBE-08, FBE-10 fixed) |
| 7. Single posting of cash and receivables | Fully functional (FBE-09, FBE-16 fixed) |
| 8. NAV and asset treatment | Fully functional (FBE-11 fixed) |
| 9. Observation and auditability | Fully functional (FBE-12, FBE-10 fixed) |
| 10. Failure modes and recovery | Fully functional (FBE-08, FBE-09, FBE-15 fixed) |
| 11. Profit, invariants and repeatability | Technical loop enforced; economic result still not runtime-probed (no fixed-seed 365-day run) |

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
- `src/`, tests, catalogs, config and `lat.md/` were not modified during the
  original source-only audit pass; the 2027-01-01 implementation phase updated
  the shared engine/tool/test files and `lat.md/flowers.md` +
  `lat.md/marketing-channels.md` as listed in
  [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2027-01-01).
