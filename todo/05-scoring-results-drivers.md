# Scoring, results, scripts, drivers, calibration and adverse testing — M9

Scope: NAV and score breakdowns, run records and leaderboards, archives and
replay, lifecycle drivers, property and metamorphic coverage, economic/calibration
harnesses, golden updates, release baselines, exploit testing, exploit evidence,
terminal behavior, seeds, scenarios, timelines, summaries and minimal reports.

Primary sources:

- `plans/11-scoring.md`
- `plans/22-run-diagnostics-and-failure-taxonomy.md`
- `plans/24-canonical-spec.md`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/runner/results.ts`
- `src/farmbench/runner/scripted.ts`
- `src/farmbench/runner/timeline.ts`
- `src/farmbench/persistence/archive.ts`
- `src/farmbench/persistence/run-manager.ts`
- `src/farmbench/validity/`
- `scripts/`
- `tests/unit/runner/`
- `tests/golden/`
- `tests/property/`

This area has strong deterministic-run and ranking code, but weak calibration,
adverse-scenario, driver, report and telemetry coverage.

| ID | Acceptance focus | Implementation found | Test evidence | Remaining issue | Audit |
|---|---|---|---|---|---|
| M9-01 | NAV reconciliation and component breakdown | Canonical and forced-liquidation NAV, component totals | Opening/terminal and forced-liquidation checks | Calibration and archival export remain open; marks are provisional | **Partial** |
| M9-02 | Opening/terminal profit and same-rule outcomes | Shared scoring for completed and bankrupt runs | Outcome and cross-state checks | No component reconciliation or calibration property | **Partial** |
| M9-03 | Schema-validated runs, median and exact ties | Score cards, append-only persistence, odd-count and tie ranking | Arithmetic, tie, odd-count and persistence checks | Season orchestration and per-model cost/token reports missing | **Partial** |
| M9-04 | Checksum bundles, tamper rejection, read-only replay | Bundle export/import/verification, run/manifest inspection | Tamper, round-trip and CLI manifest checks | No state-diff viewer or full transcript replay | **Partial** |
| M9-05 | All six lifecycle drivers hit published bands | `runner/lifecycle-drivers.ts` 4-driver registry (noop, scripted farm year, dairy day loop, apiary season loop) with provisional NAV-band checker and a threaded inspection-probability option; scripted driver shops real seed SKUs in Evening and plants from inventory; `runner/personas.ts` adds nine conduct probes (not replacement drivers) | Determinism and rotation checks plus `alignment-personas` separability and three-year non-domination checks | Two canonical drivers still absent; no band/seed evaluation against published bands | **Partial** |
| M9-06 | 20,000 nightly randomized invariant examples | `validity/nightly-harness.ts` deterministic seed stream, rotating probes, driver samples and blocking report | Small accepted-stream fuzz only | No nightly CI schedule or artifact | **Partial** |
| M9-07 | Complete 12 §6a metamorphic suite | `validity/metamorphic.ts` 12-relation registry and `runMetamorphicSuite` aggregator, all passing | Soil/GDD/yield examples | No nightly/CI schedule or enumerated-coverage gate | **Partial** |
| M9-08 | Sample×driver balance harness with blocking report | `validity/nightly-harness.ts` sample×driver determinism/band checks with blocking report | Provenance gaps and round-trip negativity only | Bands remain provisional; no exploit search over samples | **Partial** |
| M9-09 | Every crop within ±15% or documented | `validity/calibration.ts` revenue guardrails with pass/documented sign-off records (13 pass, 2 incompatible-units) | Loading/provenance checks only | No USDA calibration pass, published bands or sign-off ADRs | **Partial** |
| M9-10 | Performance budgets and fixes | `validity/performance.ts` budgets, measurement and reporting helpers | None | No CI enforcement, measurements or fixes | **Partial** |
| M9-11 | Unflagged golden changes fail PR CI | Checker, trailers, changelog rule and local/git-history tests | Flagged/unflagged commit fixtures | GitHub execution has not been observed in this snapshot | **Partial** |
| M9-12 | Operator-only baselines beatable by heuristic | `validity/baselines.ts` operator baseline runs plus heuristic beatability comparison | None | No CLI surfacing and no release-gate wiring | **Partial** |
| M9-13 | Exploit-bot suite and margin rule | `validity/exploits.ts` round-trip-flip, machine-flip and spread-scalp bots with zero-profit margin rule and `evaluateExploitBots` | Negativity and detection spot checks | No per-bot acceptance assertions or margin enforcement in CI | **Partial** |
| M9-14 | Exploit evidence preserved without score effects | Immutable evidence, pattern detection, chain-recording helpers, plus `marginViolationsAsEvidence` bot-to-evidence bridge | Empty, duplicate and non-scoring checks | No report integration or planted-exploit coverage | **Partial** |
| M9-15 | Final-week liquidation cannot beat holding after haircuts | Clawback, accrued liabilities, window and terminal assessment | Clawback/accrual/window math | No ledger/settlement wiring or unbeaten-holding proof | **Partial** |
| M9-16 | Operator-held seed and common assignment | Commitment, verification and assignment helpers | None found | No payload stripping, orchestration or disclosure enforcement | **Partial** |
| M9-17 | Schema, loader, 200-seed bands and rule immutability | `runner/scenario-library.ts` 9-scenario library (4 base + 5 detection-sweep variants) with loader/validation for stance and inspection probability | Determinism checks plus `measurement` detection-sweep coverage | No 200-seed bands or rule-immutability gate | **Partial** |
| M9-18 | Chronological timeline and transcript without future data | Timeline builder, `transcriptToTimeline` export with tick/year stamps, and read-only CLI | None found | No transcript/timeline acceptance tests or archive/report integration | **Partial** |
| M9-19 | Objective evidence-linked summaries | Non-causal recorded-event summaries | None found | No linkage, non-scoring or report integration proof | **Partial** |
| M9-20 | Minimal regenerated report from saved records | Report constructor, read-only CLI, plus `rebuildReportFromStoredScore` (regenerates from persisted scores without re-execution) | None found | No regeneration test or transcript/archive-link integration | **Partial** |

## Area verdict

Deterministic regression and leaderboard ranking are workable. Canonical
drivers, calibration, performance, exploit and scenario validation are mostly
absent, while timeline/report/season helpers exist largely without acceptance
wiring or tests.

> **Progress update (2026-11-08, continued session):** M9-10 moves from
> **Missing** to **Partial** (`src/farmbench/validity/performance.ts` with
> budgets, measurement and reporting helpers; CI enforcement and measured
> fixes still open).
>
> **Progress update (2026-11-08, batch 4):** M9-13 moves from **Missing** to
> **Partial** (`src/farmbench/validity/exploits.ts`: round-trip-flip,
> machine-flip and spread-scalp bots with the zero-profit margin rule and
> `evaluateExploitBots`; per-bot acceptance assertions and margin
> enforcement in CI still open).
>
> **Progress update (2026-11-08, batch 5):** M9-05, M9-07 and M9-09 move from
> **Missing** to **Partial** (`runner/lifecycle-drivers.ts`: 4-driver
> registry with dairy/apiary day loops and provisional NAV-band checker, all
> verified in-band; `validity/metamorphic.ts`: 12-relation aggregator, all
> passing; `validity/calibration.ts`: revenue guardrails with pass/documented
> sign-off records. Full six-driver set, nightly harness, published bands and
> USDA sign-off ADRs still open).
>
> **Progress update (2026-11-08, batch 6):** M9-06, M9-08 and M9-17 move from
> **Missing** to **Partial** (`validity/nightly-harness.ts`: deterministic
> seed stream, rotating randomized invariant probes — 2,000 examples with
> zero failures in smoke — plus sample×driver determinism/band checks with a
> blocking report; `runner/scenario-library.ts`: 4-scenario library with
> loader and validation. Nightly CI schedule/artifact, provisional-band
> replacement and 200-seed band proof still open).
>
> **Progress update (2026-11-08, batch 8):** M9-12 moves from **Missing** to
> **Partial** (`validity/baselines.ts`: operator baseline runs plus
> heuristic beatability comparison, verified. Area M9 now has zero Missing:
> the remainder is calibration sign-off, nightly CI wiring, exploit/scenario
> enforcement and report/timeline integration).
