# Peach orchard block — FarmBench individual-entity audit

Audit of the `peach` perennial block (Peach orchard, 800 chill hours, 3-year
bearing, 1,500,000 ¢/acre establishment, 15,000 lb/acre at 50 ¢/lb) under
`prompts/plan-prompt/perennial-03-peach-orchard.md`.

Re-derived from current source on 2026-12-29. Every claim below is
`source-verified` unless a row is labelled otherwise. No runtime probe was
executed (no fixed-seed dispatcher run, no `bun test`, no full check chain, no
model provider).

## Post-implementation verdict (2026-01-02)

**Fully functional for the exposed peach-block loop; capital/NAV play only.**

All six findings from the audit (`F-01`..`F-06`) are **implemented and
verified** with regression tests that run through the real engine and
dispatcher:

- **F-01** — the 40-acre establishment refusal now carries a shortfall
  envelope (`requiredCents`, `availableCents`, `shortfallCents`,
  `enablingTool: 'request_credit'`), and a partial-acre `peach` block is
  reachable on the shipped 10,000,000 ¢ opening (6 acres = 9,000,000 ¢) via the
  `acres` argument; `get_perennial_profiles` publishes
  `affordableAcresForLiquidity`/`noAffordableBlock`.
- **F-02** — a `sample`-grade peach lot can no longer be laundered through
  `process_harvest_lot` into `sell_perennial_fruit`: the refused-grade gate
  reads the persisted `preProcessingGrade`, and paid disposal is still the only
  exit.
- **F-03** — `paybackYears` now includes the juvenile years and annual prune +
  thin care (peach: 5 crop years) and discloses the care basis.
- **F-04** — a same-year establish → remove now withholds a 5 % non-refundable
  share of carried salvage (`SAME_YEAR_REMOVAL_CHARGE_PCT`).
- **F-05** — the removal preview/`removeBlock` `navBasisCents` is the net
  carried NAV (`structureCarriedNavCents`), matching `computeNav`.
- **F-06** — `sell_perennial_fruit` requires a lot id at the boundary
  (`REQUIRED_TOOL_ARGS`).

Verification: `tests/unit/entity-readiness/perennial-peach-orchard.test.ts`
(11/11 passing) plus repaired stale tests in
`tests/unit/engine/perennial-blocks.test.ts` and
`tests/unit/backlog-r50-agent1.test.ts`; `bunx biome check` clean on the
touched code; `bunx tsc --noEmit` 0 errors. The economic result is unchanged
and is not a defect: a 3-year-bearing peach block cannot monetise inside one
365-day run — it is a multi-year capital/NAV play.

## Overall verdict (original audit, 2026-12-29 — kept as audit evidence)

**Partially functional.**

- **Technical support — partially functional.** Every stage-3 mechanic exists in
  source with a live caller: catalog exclusion, establishment, training systems,
  crop load, dormant pruning, the bearing gate, the yield factor, grade
  thresholds, the fruit sale, NAV, removal, alerts and observation. Two legs
  are not fully closed:
  1. **In-year loop**: `harvestBlock` returns `NOT_BEARING` for the whole of
     crop year 0 and crop year 1 (`bearingAgeYears = 3`,
     `PERENNIAL_RUN_HORIZON_YEARS = 1`), so a 365-day run ends at establishment
     + prune/thin + NAV + removal, never at a peach sale. That is deliberate
     horizon honesty and is disclosed on the block card
     (`yearsToBearing`, `bearsWithinHorizon`, `paybackBeyondHorizon`) and by
     `get_perennial_status`; it is not a defect.
  2. **Reachability on the canonical opening**: the standard opening state has
     one 40-acre field (`F-001`) and 10,000,000 ¢ cash
     (`src/farmbench/engine/scenario.ts:80,766`). A 40-acre peach block costs
     60,000,000 ¢ (open_center) to 70,800,000 ¢ (pergola). `establishBlock`
     therefore returns `INSUFFICIENT_FUNDS` on the default opening; the block is
     only reachable after financing or accumulated capital (finding F-01).
  A further gate bypass exists: a `sample`-grade fruit lot can be relabelled and
  re-priced through `process_harvest_lot` before reaching
  `sell_perennial_fruit` (finding F-02).
- **Economic result — capital / NAV play only.** A `peach` block cannot
  monetise inside a single 365-day scored run: bearing begins in crop year 3
  (`yearIndex = 2`). Bearing-year gross at the profile band is 750,000 ¢/acre
  (15,000 lb × 50 ¢), against 1,500,000 ¢/acre establishment and 52,000 ¢/acre/yr
  of prune + thin care; the block is a multi-year capital asset, never a
  diversification play. One seed is not evidence of profitability.

### What "Partially functional" does and does not mean

- The **exposed / executed / effective / observable / settled** legs are
  source-verified for establishment, care (prune/thin), NAV and removal from
  `TOOL_REGISTRY` through handler, engine mutation, persisted state, ledger,
  observation and invariants.
- The **bearing-year** harvest → lot → grade → sale leg is fully implemented and
  source-verified, but unreachable inside the 365-day horizon for a
  three-year-bearing crop; it is exercisable only in a multi-year horizon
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
| Opening scenario | `crops-only-year` (`src/farmbench/runner/scenario-library.ts:86`); opening state carries one 40-acre field `F-001` (`src/farmbench/engine/scenario.ts:714-724`) and 10,000,000 ¢ cash (`:80,766`) |
| Horizon | 365 days (`yearIndex` stays 0 for the whole run); multi-year comparison horizon 1095 days (years 0–2) |
| Peach block | established on the free field, `trainingSystem: open_center`, `cropLoadPct` default `targetCropLoadPct = 60` |
| Fixed-profile facts | chill 800 h, dormancy 350–60, thinning 90–150, bearing age 3, biennial strength 0.12, establishment 1,500,000 ¢/acre, prune 22,000 ¢/acre, thin 30,000 ¢/acre, 15,000 lb/acre at 50 ¢/lb |

## Report contents

- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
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
| 2 | Establishment | pass | **fail on default opening (F-01)** | pass | pass | pass | pass | pass |
| 3 | Training / crop load | pass | pass | pass | pass | pass | pass | pass |
| 4 | Dormant pruning | pass | pass | pass | pass | pass | pass | pass |
| 5 | Bearing gate | pass | **fail (in-year, by design)** | pass | pass | pass | n/a | pass (multi-year) |
| 6 | Yield factor | pass | pass | pass | pass | pass | pass | pass |
| 7 | Harvest & grade | pass | **fail (in-year, by design)** | pass | pass | pass | pass | pass (multi-year) |
| 8 | Sale & outlet gates | pass | **fail (in-year) / bypass F-02** | pass | **partial** | pass | pass | pass (multi-year) |
| 9 | NAV, value, removal | pass | pass | pass | pass | pass | pass | pass |
| 10 | Alerts & observation | pass | pass | pass | pass | pass | n/a | pass |
| 11 | Failure modes | pass | pass | pass | pass | pass | n/a | pass |
| 12 | Profit / invariants | pass | conditional (capital) | pass | **economic only beyond horizon** | pass | pass | pass (multi-year) |

`fail (in-year, by design)` is the documented horizon outcome for a
three-year-bearing crop, not a defect: the run horizon is one crop year and the
block is honest about it.

Post-implementation (2026-01-02): the two flagged reachability/sale-gate rows
are now closed — stage 2 reachability passes via the partial-acre `acres`
argument (6 peach acres on the 10,000,000 ¢ opening) plus the F-01 shortfall
envelope, and the stage 8 bypass is closed by the `preProcessingGrade` refusal
gate (F-02). The only remaining `fail` rows are the deliberate in-year horizon
outcome.
