# NPC `npc-hansen` (shared market-arena entity) — current-source entity audit

**Overall verdict: Partially functional.** **Audit persona (recorded once, used for every stage).** Seed `audit-028-fixed-seed` (fixed, source-only — no dispatcher or model run was made); ruleset/difficulty `standard` (`src/farmbench/catalog/data/run-modes/modes.json`); opening scenario `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`); horizon 365 days, yearIndex 0. Source-derived arithmetic is labelled **source-verified**; committed reports are labelled **committed-artifact** (dated evidence only); no claim in this folder is labelled **runtime-probed** because no public-dispatcher probe was authorized. No `bun test`, check chain, or live provider was run.

- **Technical support:** Arena creation, tick, redacted read and physical elevator slots are live; scoring linkage and full-occupancy attribution are not as advertised.
- **Economic result:** Not verifiable without runtime: NPC NAV/cash deltas and queue-cost effects are source-derived; no fixed-seed season or profitability claim was made.

## Stage index

- [Stage 1 — Catalog identity](stage-1.md)
- [Stage 2 — Live arena](stage-2.md)
- [Stage 3 — Public view versus real slots](stage-3.md)
- [Stage 4 — Scoring effect](stage-4.md)
- [Stage 5 — Reachability](stage-5.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Current finding count: 4

- **High** `NH-01` — advertised farm-NAV scoring effect is absent
- **Medium** `NH-02` — shared elevator occupancy uses only the first competitor
- **Low** `NH-03` — named `advanceCompetitorArenaState` is a validity wrapper, not the production tick
- **Low** `NH-04` — `get_competitors` is a pure read and does not itself refuse a full queue

## Now-fixed items (mark resolved, do not carry forward)

No recently fixed item was found for this entity: `competitor-arena.ts`, `scoring.ts` and the competitor tool entries are unchanged relative to the dated report, and all four findings remain source-verified against current symbols.

**Evidence labels.** `source-verified` = read from current `src/farmbench` at audit time; `committed-artifact` = prior dated report, not proof of current behavior; `runtime-probed` = executed fixed-seed probe (none in this audit); `historical` = superseded claim. A helper, constant, notice or state field without a live caller is not treated as an implemented loop.
