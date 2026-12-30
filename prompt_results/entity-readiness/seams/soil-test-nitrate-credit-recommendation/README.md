# Soil-test → nitrate credit → N recommendation → fertiliser → quality

Audit of the three-entity seam named in
`prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`,
re-derived from current source on 2026-12-29.

## Audit settings

| Setting | Value |
|---|---|
| Seed | 1 (default reference seed) |
| Ruleset | standard (engine defaults, `src/farmbench/engine/run-config.ts`) |
| Opening scenario | `buildStartingState(catalog)` default opening (field `F-001`, soil nitrate 55 kg/ha) |
| Horizon | 365 days × 4 phases/day (1,460 ticks) |

## Verdict

**Partially functional** — source-verified only.

- **Technical support: Partially functional.** The state-derived
  measurement (`createSoilTestRecord`), the freshness-weighted credit
  (`soilTestNitrateCredit`) and the one-shot Night settlement
  (`settleSoilTestNitrateCredits`) exist and are wired, but the same
  measured nitrate is credited twice (the settlement tops the soil pool up
  toward the measured stock *and* the recommendation subtracts the same
  measurement) and the freshness factor is computed by two different rules
  in the advice/settlement path and the fertiliser order path.
- **Economic result: not re-probed.** No fixed-seed dispatcher run was
  performed, so no NAV, cash, yield or profit claim is made. A
  source-derived arithmetic illustration of the double count is in the
  stage-2 and stage-3 documents.

## Evidence classes

- `source-verified` — read from the current `src/` and `lat.md/` tree on
  2026-12-29.
- `committed-artifact` — committed file read (not executed), e.g. the
  committed unit-test source or a prior audit report.
- `runtime-probed` — **none** in this pass.
- `historical` — carried from a prior audit; used only for context, never
  to establish current status.

A source-only audit can establish a defect or an impossibility; it cannot
establish that a dispatcher path succeeds at runtime.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-1-measurement-authority.md](stage-1-measurement-authority.md)
- [stage-2-one-shot-credit.md](stage-2-one-shot-credit.md)
- [stage-3-recommendation-authority.md](stage-3-recommendation-authority.md)
- [stage-4-application.md](stage-4-application.md)
- [stage-5-quality-and-grade.md](stage-5-quality-and-grade.md)

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled & durable | Repeatable & economical |
|---|---|---|---|---|---|---|---|
| 1 Measurement authority | partial (read field filter dropped, STN-06) | yes | yes | yes | yes | yes | n/a |
| 2 One-shot credit | n/a (engine-only) | yes | yes | **no** (STN-01) | partial (STN-08) | yes | yes |
| 3 Recommendation authority | yes | yes | n/a (advisory) | **no** (STN-02) | yes | n/a | n/a |
| 4 Application | yes | yes | yes | partial (STN-02/STN-03) | yes | yes | yes |
| 5 Quality and grade | yes | yes | yes | yes (via soil pool) | partial | yes | yes |

## Resolved items (not re-reported as open)

Per the current implementation notes, these were checked and are **not**
open findings in this report:

- `createSoilTestRecord` derives composites from `field.soil` with no
  caller nitrate input, and freshness weighting (`soilTestNitrateCredit`)
  is live — source-verified, `src/farmbench/engine/soil-test.ts:355` and
  `:490`.
- `stripTrialAlerts` publishes the Night-coupled cadence from
  `observe-alerts.ts` — source-verified, declared at
  `src/farmbench/engine/strip-trials.ts:409` and consumed at
  `src/farmbench/engine/observe-alerts.ts:3428`.
- `zoneStandPlanterParity` is defined in `crop-zones.ts` with no caller
  outside its module — source-verified,
  `src/farmbench/engine/crop-zones.ts:625`.

## Method

- Every cited `src/...ts#symbol` was resolved against the current tree;
  identifiers were counted across `src/` and `tests/`.
- `lat.md/precision-agronomy.md`, `lat.md/nutrient-herd-detail.md`,
  `lat.md/crops.md`, `lat.md/validity-evidence.md`,
  `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`,
  `README.md` and `CHANGELOG.md` were read first.
- No source, test, catalog, config or `lat.md/` file was modified.
