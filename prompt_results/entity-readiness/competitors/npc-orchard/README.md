# Audit index — NPC orchard (`npc-orchard`) competitor entity

Verdict: **Partially functional**. Technical support: The row is catalogued, seeded and ticked, but its acres/share never reach the agent's capacity or basis on a live path, and its relative NAV is not published. Economic result: No measurable market-pressure or contractor-capacity effect from this entity; published NAV band only. Source-only re-run against current `src/farmbench` and `lat.md`; no runtime probe.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Catalog identity — npc-orchard](stage-1.md)
- [Stage 2: Seeded opening and live tick](stage-2.md)
- [Stage 3: Public view versus real elevator slots](stage-3.md)
- [Stage 4: Scoring effect and arena pressure](stage-4.md)
- [Stage 5: Reachability, disclosure and refusal](stage-5.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| NO-01 | High | `shareArenaCapacity` is unwired: acres and contractor share do not reduce agent capacity |
| NO-02 | High | `relativeNavRanking` is never called by a player-visible surface |
| NO-03 | Medium | `clearSharedMarket` is advisory-only: local basis is not moved |
| NO-04 | Medium | Zero physical elevator occupancy for this row |
| NO-05 | Low | Seeded opening cannot be forged, but no runtime replay was probed |

## Now-fixed items (resolved, not current findings)

- **Seeded opening is shared between engine and runner** — Both `engine/competitor-arena.ts#competitorState:75-95` and `runner/competitors.ts#competitorFarm:45-65` call the same `competitorOpeningEconomics`. Evidence: `source-verified`.
- **Catalog row is unique and validated** — One `npc-orchard` row in `competitors.json`; `CompetitorCatalog` schema validation at load; no shadow registration. Evidence: `source-verified`.
- **Arena tick de-duplicates per completed clock** — `createCompetitorSystem.run` returns unchanged state when `lastUpdateYearIndex/lastUpdateDay` already match (`competitor-arena.ts:169-174`). Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
