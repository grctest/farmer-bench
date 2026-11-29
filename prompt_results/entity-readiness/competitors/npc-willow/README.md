# Audit index — NPC willow (`npc-willow`) competitor entity

Verdict: **Partially functional**. Technical support: Small row is catalogued, seeded and ticked; its claimed nonzero arena pressure and relative NAV are not on any live caller path. Economic result: No measurable supply pressure or pollination contention from this entity; published NAV band only. Source-only re-run against current `src/farmbench` and `lat.md`; no runtime probe.

**Audit persona (fixed for every stage).** Seed `audit-rerun3-b014` (source-only: no public-dispatcher or model run was authorised); ruleset `standard` (`CANONICAL` ruleset id); opening scenario `CANONICAL_OPENING_ID` (standard opening, yearIndex 0); horizon 365 days with week 30 in March. Source-derived arithmetic is **source-verified**; prior dated reports are **committed-artifact**; no claim in this folder is **runtime-probed** because no fixed-seed dispatcher probe was authorised. `bun test`, the full check chain and live model providers were not run. A helper, constant, notice or state field with no live caller is not an implemented loop.

**Evidence labels.** `source-verified` = direct read of current `src/farmbench` at re-run time; `committed-artifact` = dated prior report, evidence of a claim but not proof of today's behaviour; `runtime-probed` = executed fixed-seed probe (none in this re-run); `historical` = superseded claim.

## Stages

- [Stage 1: Catalog identity — npc-willow](stage-1.md)
- [Stage 2: Seeded opening and live tick](stage-2.md)
- [Stage 3: Public view versus real elevator slots](stage-3.md)
- [Stage 4: Scoring effect and arena pressure](stage-4.md)
- [Stage 5: Reachability, disclosure and refusal](stage-5.md)
- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Finding summary

| ID | Severity | Title |
| --- | --- | --- |
| NW-01 | High | Small but nonzero pressure is not applied |
| NW-02 | High | Relative NAV row is not published |
| NW-03 | Medium | Apiary/pollination contention is asserted but not wired |
| NW-04 | Low | Runtime determinism not probed |

## Now-fixed items (resolved, not current findings)

- **Catalog row is unique with published bands** — One `npc-willow` row; `contractor_capacity_pct:10`, conservative behaviour, low-confidence provenance. Evidence: `source-verified`.
- **Seeded opening is shared** — `competitorState` and `runner/competitors.ts#competitorFarm` both call `competitorOpeningEconomics`. Evidence: `source-verified`.
- **Arena survives ticks and year boundary** — `elevatorSlots` uses modulo-365 day and `SLOT-<year>-<day>` ids with prior farm reservations preserved (`competitor-arena.ts:114-136`). Evidence: `source-verified`.

No source, test, catalog, configuration, prompt, golden artifact or `lat.md/` file was modified during this re-run.
