# NPC-competitor benchmark farmer — agent-readiness v6 audit (re-run)

## Renewal verdict (2026-11-30 current-source trace)

**Current verdict: Partially functional.** **Core gap:** NPC capacity contention now applied live (F109-01 resolved); two DAILY_RETURN_BPS tables can drift (F109-02). **Still open:** F109-02 Medium. **Resolved since prior audit:** F109-01 (newly resolved), live tick, elevator-slot contention, relative rank out of score.

This renewal supersedes the dated verdict and open-issue summary below; the stage index and historical analysis are retained.



## Verdict

**Partially functional.** The live engine opens and ticks a deterministic competitor arena once per day, elevator-slot contention really shrinks the agent's delivery capacity with a documented alternative, and relative rank is kept out of the official score. Two gaps remain: NPC contractor-capacity contention is reported but not consumed by any live hiring/scheduling gate (F109-01), and the live engine and the validity/evidence arena use divergent return tables so published standing can drift from the run state (F109-02). **Technical support:** partial (1 High, 1 Medium). **Economic viability:** **Not verifiable** — no authorized fixed-seed arena run.

## Audit basis (recorded persona parameters)

- Source-only re-derivation on 2026-11-28, HEAD `b170effbbb0f7473ba89e2949e8633039fece41e`.
- Seed `7`; ruleset `standard`; opening `default crop farm with catalog competitor arena`; horizon `365 days (yearIndex 0)`.
- Competitors are scripted actors with no access to live farm state (source-verified: `competitor-arena.ts:1-7`, `runner/competitors.ts:1-9`).

## Evidence classes

**source-verified** = direct current-source reads. **committed-artifact** = dated `lat.md`/CHANGELOG. **runtime-probed** = none. **historical** = earlier audit folders, leads only.

## Stage summary

| Stage | Technical status | Key evidence class | Finding |
|---|---|---|---|
| 1. Opening | Arena seeded once from catalog + shared seed | source-verified | none |
| 2. Tick | `createCompetitorSystem.run` idempotent per day | source-verified | none |
| 3. Contention | Elevator slots shrink agent capacity; contractor pct not consumed | source-verified | F109-01 |
| 4. Choice | `SLOT_FULL` names next available day | source-verified | none |
| 5. Reporting | Rank beside farm, out of official board; two divergent models | source-verified | F109-02 |

## Now-fixed / resolved since prior audit

- `createCompetitorSystem` is wired into the dispatcher and facade (`dispatcher.ts:462`, `facade.ts:290`, source-verified).
- Elevator-slot contention is enforced in delivery gates (`logistics.ts#competitorQueueBuForDay:282`, source-verified).

Full traces: `stage-1-opening.md` … `stage-5-reporting.md`, `findings-and-fixes.md`, `verification.md`.