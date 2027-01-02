# Grape vineyard block — FarmBench individual-entity audit

Audit of the `grape` perennial block (Vineyard, 700 chill hours, 3-year bearing,
2,200,000 ¢/acre establishment, 8,000 lb/acre at 80 ¢/lb) under
`prompts/plan-prompt/perennial-02-vineyard-grape.md`.

Re-derived from current source on 2026-12-29. Every claim below is
`source-verified` unless a row is labelled otherwise. No runtime probe was
executed (no dispatcher, no `bun test`, no full check chain, no model provider).

## Overall verdict

**Partially functional.**

- **Technical support — partially functional.** Every stage-3 mechanic exists in
  source with a live caller: catalog exclusion, establishment, training systems,
  crop load, dormant pruning, the bearing gate, the yield factor, grade
  thresholds, sale, NAV, removal, alerts and observation. The **in-year**
  operational loop cannot complete for `grape`: `harvestBlock` returns
  `NOT_BEARING` for the whole of crop year 0 (`bearingAgeYears = 3`,
  `PERENNIAL_RUN_HORIZON_YEARS = 1`), so a 365-day run ends at establishment +
  prune/thin + NAV + removal, never at a fruit sale. That is deliberate horizon
  honesty, not a bug, and it is disclosed on the block card (`yearsToBearing`,
  `bearsWithinHorizon`, `paybackBeyondHorizon`) and by `get_perennial_status`.
- **Economic result — capital / NAV play only.** A `grape` block cannot monetise
  inside a single 365-day scored run. Bearing-year gross is 640,000 ¢/acre
  (8,000 lb × 80 ¢) against 2,200,000 ¢/acre establishment, so payback is
  `ceil(2,200,000 / 640,000) = 4` bearing years; annual prune + thin care is
  another 54,000 ¢/acre/yr. One seed is not evidence of profitability; this is a
  break-even-in-year-4+ capital asset, never a diversification play.

### What "Partially functional" does and does not mean

- The loop is **exposed**, **reachable** and **executed** for establishment,
  care (prune/thin), NAV and removal, all source-verified from `TOOL_REGISTRY`
  through handler, engine mutation, persisted state, ledger, observation and
  invariants.
- The **effective** bearing-year leg (harvest → lot → grade → sale) exists and is
  source-verified, but is **unreachable inside the 365-day horizon** for any
  three-year-bearing crop; it is only exercisable in a horizon of ≥ 3 crop years
  (`horizonDays` may be up to 3650, `src/farmbench/runner/results.ts:182`).
- No runtime probe was performed in this pass, so no claim of runtime success is
  made anywhere in this report.

## Evidence classes used

| Label | Meaning in this report |
|---|---|
| `source-verified` | Read directly from the current `src/` and `lat.md/` tree on 2026-12-29. |
| `committed-artifact` | A committed test file cited as a dated artefact, not re-run. |
| `runtime-probed` | **None.** No fixed-seed dispatcher probe was authorised. |
| `historical` | Prior-cycle context only, never used to establish current status. |

## Fixed audit frame (recorded, not executed)

| Knob | Recorded value |
|---|---|
| Seed | `scenario-crops-only` (scenario `crops-only-year`) |
| Ruleset | default realism (1 m spatial, zones/grid on), `difficulty: standard`, `perturbation: none` |
| Opening scenario | `crops-only-year` (`src/farmbench/runner/scenario-library.ts:79`), two empty annual fields |
| Horizon | 365 days (`yearIndex` stays 0 for the entire run); multi-year comparison horizon 1095 days (years 0–2) |
| Grape block | established on a free field, `trainingSystem: open_center`, `cropLoadPct` default `targetCropLoadPct = 70` |

## Report contents

- [stage-01-identity-catalog-exclusion-discovery.md](stage-01-identity-catalog-exclusion-discovery.md)
- [stage-02-establishment-block-creation.md](stage-02-establishment-block-creation.md)
- [stage-03-training-system-crop-load.md](stage-03-training-system-crop-load.md)
- [stage-04-dormant-pruning-annual-work.md](stage-04-dormant-pruning-annual-work.md)
- [stage-05-multi-year-maturation-bearing-gate.md](stage-05-multi-year-maturation-bearing-gate.md)
- [stage-06-yield-factor-mechanics.md](stage-06-yield-factor-mechanics.md)
- [stage-07-harvest-and-grade.md](stage-07-harvest-and-grade.md)
- [stage-08-sale-and-outlet-gates.md](stage-08-sale-and-outlet-gates.md)
- [stage-09-nav-value-removal.md](stage-09-nav-value-removal.md)
- [stage-10-alerts-and-observation.md](stage-10-alerts-and-observation.md)
- [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Gate summary (all 12 stages)

| # | Stage | Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|---|---|
| 1 | Identity / catalog exclusion | pass | pass | pass | pass | pass | n/a | pass |
| 2 | Establishment | pass | pass | pass | pass | pass | pass | pass |
| 3 | Training / crop load | pass | pass | pass | pass | pass | pass | pass |
| 4 | Dormant pruning | pass | pass | pass | pass | pass | pass | pass |
| 5 | Bearing gate | pass | **fail (in-year)** | pass | pass | pass | n/a | pass (multi-year) |
| 6 | Yield factor | pass | pass | pass | pass | pass | pass | pass |
| 7 | Harvest & grade | pass | **fail (in-year)** | pass | pass | pass | pass | pass (multi-year) |
| 8 | Sale & outlet gates | partial | **fail (in-year)** | pass | pass | pass | pass | pass (multi-year) |
| 9 | NAV, value, removal | pass | pass | pass | pass | pass | pass | pass |
| 10 | Alerts & observation | pass | pass | pass | pass | pass | n/a | pass |
| 11 | Failure modes | pass | pass | pass | pass | pass | n/a | pass |
| 12 | Profit / invariants | pass | n/a | pass | **economic only beyond horizon** | pass | pass | pass (multi-year) |

`fail (in-year)` is the documented design outcome for a three-year-bearing crop,
not a defect: the run horizon is one crop year and the block is honest about it.

## Post-implementation verdict (2027-01-02)

**Entity-ready; all seven findings implemented and verified.**

The audit's "partially functional" label described the in-year reachability of
the bearing-year leg (a 3-year-bearing grape block cannot harvest or sell inside
a 365-day run). That remains true by design: the block card and
`get_perennial_status` disclose `yearsToBearing`, `bearsWithinHorizon` and
`paybackBeyondHorizon`, and the horizon-less multi-year harness can exercise the
bearing leg. It is not a defect and no code change was made to the horizon.

Every finding raised in `findings-and-fixes.md` is now **Implemented and
verified** with runtime tests:

- F-1 `sell_perennial_fruit` closed schema + required `lotId` (boundary
  `VALIDATION_ERROR` on `{}`).
- F-2 `assertStateInvariants` pins the block ↔ `PERENNIAL-<fieldId>` structure
  pairing in both directions.
- F-3 `lat.md/crops.md` enumerates all block tools.
- F-4 `perennialBlockView` return type declares the three fields it returns.
- F-5 lien and quality refusals carry an actionable `enablingTool` through the
  tool boundary.
- F-6 `get_perennial_status` uses `blockStructureId` instead of a literal.
- F-7 `tests/unit/asset-fixes-perennial-grape.test.ts` covers the `grape`
  profile end to end (11 tests, 37 assertions).

The grape vineyard is a **capital / NAV asset**: 2,200,000 ¢/acre establishment
against 640,000 ¢/acre bearing gross (8,000 lb × 80 ¢) and 54,000 ¢/acre/yr
prune + thin care, so payback is a multi-year break-even, disclosed on the
block card. That is the intended economic profile, not a gap.
