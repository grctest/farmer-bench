# Soil-test → nitrate credit → N recommendation → fertiliser → quality

Audit of the three-entity seam named in
`prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`,
re-derived from current source on 2026-12-29.

## Verdict (post-implementation, 2027-01-02)

**Fully functional for this seam** — every finding in the original audit is
now either implemented and verified (STN-01, STN-03, STN-04, STN-05, STN-10,
plus documentation-only STN-09) or was already resolved in the current tree
and re-verified (STN-02, STN-06, STN-07, STN-08). No finding is left as a
follow-up.

- **Technical support: Fully functional.** One measurement now has one
  accounting authority: `soilTestNitrateCreditForRecommendation` nets the
  settled `appliedKgHa` out of the measured stock, so the Night pool top-up
  plus the recommendation credit never exceed the measurement, and the MRTN
  band, fertiliser order and soil report all consume that same value. The
  freshness rule is the single `soilTestNitrateCreditForDecision` helper.
  Zone-scoped tests size composites from the zone's acres and bound the
  credit to the sampled share; unbound sampling charges owner hours; the
  soil-test ledger posting goes through `applyEffects`; and settlement has
  its own `soilTests` Night pass.
- **Economic result: not re-probed.** No fixed-seed dispatcher run was
  performed, so no NAV, cash, yield or profit claim is made. The seam's
  runtime behavior is verified by the targeted regressions listed in
  `verification.md`.

The original audit verdict and evidence below are preserved for the record;
see the "Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md) for the fixes.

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

### Post-implementation gate summary (2027-01-02)

All stages now clear every gate the seam exercises; the only remaining
"n/a" cells are stages whose gate is not applicable (engine-only settlement
or advisory recommendation).

| Stage | Exposed | Reachable | Executed | Effective | Observable | Settled & durable | Repeatable & economical |
|---|---|---|---|---|---|---|---|
| 1 Measurement authority | yes (STN-06 fixed) | yes | yes | yes | yes | yes | n/a |
| 2 One-shot credit | n/a (engine-only) | yes | yes | yes (STN-01 fixed) | yes (STN-08 surfaced) | yes | yes |
| 3 Recommendation authority | yes | yes | n/a (advisory) | yes (STN-02 fixed) | yes | n/a | n/a |
| 4 Application | yes | yes | yes | yes (STN-02/STN-03 fixed) | yes | yes | yes |
| 5 Quality and grade | yes | yes | yes | yes (via soil pool) | yes | yes | yes |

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
