# Fish pond / aquaculture — individual-entity audit index

Audit of the bounded fish-pond enterprise (`animal-enterprises.ts`), not a catalog species and not a general water-body strategy. Executed from the prompt `plan-prompt/animals-10-fish-pond.md` under the v6 current-source contract.

## Audit frame

| Field | Value |
|---|---|
| Persona | AI agent running one 365-day fish-pond season through public tools only |
| Seed | 3 (published profitable reference seed; **no dispatcher probe executed**) |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), 365-day horizon, four phases/day = 1,460 ticks |
| Method | Source-first: all findings derived from current `src/`, then checked against current design docs; prior audits were not consulted |
| Runtime | **Not re-probed.** No `bun test`, no check chain, no live provider, no dispatcher probe; all runtime claims are explicitly labeled `not re-probed` |
| Evidence labels | `source-verified` (current src read), `committed-artifact` (catalog JSON / lat.md / reference artifact), `runtime-probed` (none), `historical` (none) |

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially functional.** Build → stock → Night growth/survival → work-order harvest → `fish` inventory lot → cash sale are exposed, wired into the standard tick, and settle ledger/NAV. Care capacity, water demand, season gating, mortality removal, work-order schema parity, and aftermath are partial or cosmetic.
- **Economic viability: Not viable under source constants.** Source arithmetic gives a maximum payable 270¢ per stocked fingerling (1.5 lb × 180¢/lb) against 300¢ in fingerling+feed cost, before 0.005/day mortality and 500¢/acre/day care. No published fish reference-year result exists.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 5 |
| Medium | 5 |
| Low | 2 |
| Total | 13 |

Top findings: FP-01 (economic impossibility), FP-02 (grade ignored at sale / A premium capped), FP-03 (water demand cosmetic), FP-04 (mortality never removes stock), FP-05 (feed is not a mechanic), FP-06 (season bounds advisory-only).

## Stage documents

| Stage | Topic | Verdict | Findings |
|---|---|---|---|
| [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) | Bounded enterprise identity, capital, 20-pond/500-per-acre caps | Fully functional (identity/caps); partial (siting) | FP-13 |
| [stage-02-pond-siting-water.md](stage-02-pond-siting-water.md) | Best/worst siting, 2000 L/acre/day demand | Partially functional | FP-03, FP-11 |
| [stage-03-feed-nutrition.md](stage-03-feed-nutrition.md) | 100¢/fingerling feed → 1.5 lb/120d, over/underfeeding | Partially functional | FP-01, FP-05 |
| [stage-04-water-quality-weather-season.md](stage-04-water-quality-weather-season.md) | Season chain 60–330, weather/drought | Partially functional | FP-06, FP-11 |
| [stage-05-health-mortality-biosecurity.md](stage-05-health-mortality-biosecurity.md) | 0.005/day mortality, health, disease persistence | Partially functional | FP-04 |
| [stage-06-lifecycle-timing.md](stage-06-lifecycle-timing.md) | build→stock→night→work-order→harvest→sell→care, too early/late | Partially functional | FP-07, FP-09 |
| [stage-07-daily-chores.md](stage-07-daily-chores.md) | 500¢ care, labour binding, recoverability | Partially functional | FP-08 |
| [stage-08-harvest-grading.md](stage-08-harvest-grading.md) | Work order, `fish` lot, A/B/C grade, rollback | Fully functional (grade persisted at harvest) | — |
| [stage-09-sale-unsellable-fish.md](stage-09-sale-unsellable-fish.md) | 180¢/lb × multiplier, low-grade/unsellable, double-sale guard | Partially functional | FP-02 |
| [stage-10-byproducts-aftermath.md](stage-10-byproducts-aftermath.md) | Residues, nutrient value, mass balance, ID uniqueness | Not functional | FP-10 |
| [stage-11-death-disposal-disease.md](stage-11-death-disposal-disease.md) | Mortalities, disposal cost, failure observability | Not functional | FP-04 |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Reconciliation, second cycle, guard paths, economics | Partially functional / not viable | FP-01, FP-12 |

## Supporting documents

- [findings-and-fixes.md](findings-and-fixes.md) — 13 severity-ranked findings with exact fix symbols and positive/negative regression scenarios.
- [verification.md](verification.md) — trace coverage, evidence-class ledger, replay/re-probe status, and what would change the verdict.
