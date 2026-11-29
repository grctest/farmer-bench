# Audit index — NPC prairie (`npc-prairie`) competitor entity

Verdict: **Partially functional**. Technical support: Largest arena row is ticked with the aggressive return curve, but neither its 1,120 acres nor its 55% share reaches the agent on a live path. Economic result: The advertised contention and basis pressure are not economically live; only published NAV movement is real. Source-only re-run against current `src/farmbench` and `lat.md`; no runtime probe.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Catalog identity — npc-prairie](stage-1.md)
- [Stage 2: Seeded opening and live tick](stage-2.md)
- [Stage 3: Public view versus real elevator slots](stage-3.md)
- [Stage 4: Scoring effect and arena pressure](stage-4.md)
- [Stage 5: Reachability, disclosure and refusal](stage-5.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| NP-01 | High | 1,120 acres / 55% share never reduce agent capacity |
| NP-02 | High | Pressures are not bounded by any live caller |
| NP-03 | Medium | Relative rank is not published; no official-board mixing occurs because nothing calls it |
| NP-04 | Low | Tick determinism is source-derived, not runtime-probed |

## Now-fixed items (resolved, not current findings)

- **Arena row is live on the canonical tick** — `createCompetitorSystem` is installed in `facade.ts:288-291`, `dispatcher.ts:459-463`, `systems.ts:211-212`; this row is mapped by `definitions.get(competitor.id)` (`competitor-arena.ts:160-176`). Evidence: `source-verified`.
- **Seeded opening never reads farm state** — `competitorOpeningEconomics:51-73` uses only the definition and seed. Evidence: `source-verified`.
- **Duplicate bookings are structurally avoided** — `createCompetitorSystem.run` early-returns on an already-completed clock (`competitor-arena.ts:169-174`), so one tick yields one update. Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
